mod study;
mod traffic_lights;
#[cfg(target_os = "macos")]
mod print_sheet;

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::{Arc, Mutex, OnceLock};
use tauri::{Emitter, Manager, State, Window};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

// ── shared types ────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct CorpusStatus {
    pub downloaded: bool,
    pub size_bytes: u64,
    pub word_count: u64,
    pub char_count: u64,
    pub token_count: u64,
    pub vocab_size: u64,
}

impl CorpusStatus {
    fn empty() -> Self {
        Self {
            downloaded: false,
            size_bytes: 0,
            word_count: 0,
            char_count: 0,
            token_count: 0,
            vocab_size: 0,
        }
    }
}

#[derive(Debug, Deserialize, Clone)]
pub struct TrainConfig {
    pub d_model: usize,
    pub n_layers: usize,
    pub n_heads: usize,
    pub context_len: usize,
    pub batch_size: usize,
    pub learning_rate: f64,
    pub epochs: usize,
    pub eval_interval: usize,
    pub tokenizer_type: String,
    /// Which engine trains the model.
    #[serde(default)]
    pub engine: Option<String>,
    #[serde(default)]
    pub axon_device: Option<String>,
    /// Axon's held-out share; the Lab sets it so the cut falls between whole books.
    #[serde(default)]
    pub val_split: Option<f64>,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct GpuInfo {
    pub available: bool,
    pub name: String,
    pub total_mb: u64,
    pub free_mb: u64,
    pub allocated_mb: u64,
    pub reserved_mb: u64,
    pub device_count: u32,
    /// Apple silicon: the GPU shares the computer's memory with everything else.
    pub unified: bool,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    pub path: String,
    pub size_bytes: u64,
}

#[derive(Default)]
pub struct TrainingState {
    pub running: bool,
    pub pid: Option<u32>,
    pub stopping: bool,
    pub axon: bool,
    pub axon_stdin: Option<Arc<tokio::sync::Mutex<tokio::process::ChildStdin>>>,
    pub paused: bool,
    pub pause_reached: bool,
    pub axon_run: Option<String>,
}

pub struct AppState {
    pub training: Arc<Mutex<TrainingState>>,
}

// ── path / interpreter resolution ───────────────────────────────────────

/// Where the Lab works and where its Python lives.
///
/// - `work`: data/, runs/ and the .venv the Lab trains with.
/// - `scripts`: the folder holding python/biblelm.
///
/// In `tauri dev` both are the repo. A release build used to fall back to the
/// compile-time CARGO_MANIFEST_DIR, which only existed on the machine that
/// built it; now the scripts come from the bundle's resources and the work
/// folder is the per-user app data folder. `BIBLELM_ROOT` overrides both.
struct Roots {
    work: PathBuf,
    scripts: PathBuf,
}

static ROOTS: OnceLock<Roots> = OnceLock::new();

fn repo_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .map(Path::to_path_buf)
        .unwrap_or_else(|| PathBuf::from("."))
}

fn init_roots(app: &tauri::AppHandle) {
    let roots = if let Ok(r) = std::env::var("BIBLELM_ROOT") {
        Roots { work: PathBuf::from(&r), scripts: PathBuf::from(r) }
    } else if cfg!(debug_assertions) {
        Roots { work: repo_root(), scripts: repo_root() }
    } else {
        let work = app.path().app_data_dir().unwrap_or_else(|_| repo_root());
        let _ = std::fs::create_dir_all(&work);
        let scripts = app.path().resource_dir().unwrap_or_else(|_| repo_root());
        Roots { work, scripts }
    };
    let _ = ROOTS.set(roots);
}

/// The Lab's work folder (data/, runs/, .venv).
fn project_root() -> PathBuf {
    ROOTS.get().map(|r| r.work.clone()).unwrap_or_else(repo_root)
}

fn scripts_root() -> PathBuf {
    ROOTS.get().map(|r| r.scripts.clone()).unwrap_or_else(repo_root)
}

/// The Python interpreter to spawn. Prefers the project `.venv`, then a
/// `BIBLELM_PYTHON` override, then a system Python. macOS ships no `python`,
/// only `python3`, and an app opened from Finder gets a bare PATH without
/// Homebrew's, so there the usual install locations are tried by path.
fn python_exe(root: &Path) -> PathBuf {
    if let Ok(p) = std::env::var("BIBLELM_PYTHON") {
        return PathBuf::from(p);
    }
    let venv = if cfg!(windows) {
        root.join(".venv").join("Scripts").join("python.exe")
    } else {
        root.join(".venv").join("bin").join("python")
    };
    if venv.exists() {
        return venv;
    }
    if cfg!(windows) {
        return PathBuf::from("python");
    }
    [
        "/opt/homebrew/bin/python3",
        "/usr/local/bin/python3",
        "/Library/Frameworks/Python.framework/Versions/Current/bin/python3",
        "/usr/bin/python3",
    ]
    .iter()
    .map(PathBuf::from)
    .find(|p| p.exists())
    .unwrap_or_else(|| PathBuf::from("python3"))
}

fn data_dir(root: &Path) -> PathBuf {
    root.join("data")
}

fn run_dir(root: &Path) -> PathBuf {
    root.join("runs").join("current")
}

/// Build a `Command` that runs `python -m <module> <args...>` with the package
/// on PYTHONPATH and stdout piped for line streaming.
fn py_command(root: &Path, module: &str, args: &[String]) -> Command {
    let mut cmd = Command::new(python_exe(root));
    cmd.arg("-u") // unbuffered stdout — events arrive immediately
        .arg("-m")
        .arg(module)
        .args(args)
        .current_dir(root)
        .env("PYTHONPATH", scripts_root().join("python"))
        .env("PYTHONIOENCODING", "utf-8")
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit());
    #[cfg(windows)]
    {
        // Put the child in its own process group so a stray Ctrl+C / Ctrl+Break
        // in the `tauri dev` console can't deliver SIGINT to the training
        // process (which would trip its graceful-stop path and end the run
        // after one step). CREATE_NO_WINDOW also avoids a console flash in the
        // windowed release build. `train_stop` still kills it via `taskkill`.
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW);
    }
    cmd
}

fn event_type(v: &serde_json::Value) -> Option<&str> {
    v.get("type").and_then(|t| t.as_str())
}

// ── Axon (the Rust engine, nexis-ml-rs) ─────────────────────────────────
//
// Axon 0.11 trains the same character-level GPT as python/biblelm/model.py
// (`[data] path` a .txt file) and streams protocol v1 NDJSON ("ev": ...).
// The Lab drives it when it is installed, with no PyTorch: train.toml is
// written from the Lab's settings, Axon's events are mapped onto the Lab's
// own, and `axon serve` streams generated characters.

/// The `axon` binary: `BIBLELM_AXON`, else `axon` on PATH.
fn axon_exe() -> Option<PathBuf> {
    if let Ok(p) = std::env::var("BIBLELM_AXON") {
        let p = PathBuf::from(p);
        return p.is_file().then_some(p);
    }
    let name = if cfg!(windows) { "axon.exe" } else { "axon" };
    std::env::var_os("PATH")
        .and_then(|paths| std::env::split_paths(&paths).map(|d| d.join(name)).find(|p| p.is_file()))
        .or_else(|| {
            ["/opt/homebrew/bin", "/usr/local/bin"]
                .into_iter()
                .filter(|_| cfg!(unix))
                .map(|dir| Path::new(dir).join(name))
                .find(|p| p.is_file())
        })
}

fn axon_dir(root: &Path) -> PathBuf {
    root.join("runs").join("axon")
}

fn axon_command(exe: &Path, args: &[&str]) -> Command {
    let mut cmd = Command::new(exe);
    cmd.args(args).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::inherit());
    #[cfg(windows)]
    {
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW);
    }
    cmd
}

/// A TOML basic string: forward slashes and escaped quotes, so Windows paths survive.
fn toml_str(s: &str) -> String {
    format!("\"{}\"", s.replace('\\', "/").replace('"', "\\\""))
}

/// train.toml for the Lab's settings. One Axon "epoch" is `eval_interval`
/// optimizer steps followed by a validation pass, the Lab's eval rhythm.
fn axon_toml(config: &TrainConfig, corpus: &Path) -> String {
    format!(
        "# Written by BibleLM's Lab; edited here it is overwritten next run.\n\
         [train]\nepochs = {}\nbatch_size = {}\nlr = {}\nval_split = {}\nseed = 42\ndevice = \"{}\"\n\n\
         [data]\npath = {}\n\n\
         [gpt]\nd_model = {}\nn_layers = {}\nn_heads = {}\ncontext_len = {}\nsteps_per_epoch = {}\neval_batches = 8\nsample_chars = 0\nsample_prompt = \"And God said\"\n",
        config.epochs,
        config.batch_size,
        config.learning_rate,
        config.val_split.filter(|v| v.is_finite()).map_or(0.1, |v| v.clamp(0.01, 0.5)),
        if config.axon_device.as_deref() == Some("gpu") { "gpu" } else { "cpu" },
        toml_str(&corpus.to_string_lossy()),
        config.d_model,
        config.n_layers,
        config.n_heads,
        config.context_len,
        config.eval_interval.max(1),
    )
}

/// Read capabilities rather than assuming that every version supports inspection.
#[tauri::command]
async fn lab_engines() -> Result<serde_json::Value, String> {
    let Some(exe) = axon_exe() else {
        return Ok(serde_json::json!({ "axon": null, "axonText": false, "axonInspect": false }));
    };
    let output = tokio::time::timeout(
        std::time::Duration::from_secs(10),
        axon_command(&exe, &["env"]).kill_on_drop(true).output(),
    ).await.map_err(|_| "Axon did not respond.")?.map_err(|e| e.to_string())?;
    let env: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap_or_default();
    Ok(serde_json::json!({
        "axon": env["nexisMl"],
        "axonText": output.status.success() && env["text"] == true && env["textCapabilities"]["checkpoints"] == 1,
        "axonInspect": env["textCapabilities"]["inspect"] == 1,
        "axonGpu": env["backend"] == "wgpu",
    }))
}

fn axon_run_dir(root: &Path, run: &str) -> Result<PathBuf, String> {
    if run.is_empty() || !run.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-' || c == b'_') {
        return Err("Invalid Axon run.".into());
    }
    Ok(axon_dir(root).join(".nexis-ml").join("runs").join(run))
}

fn read_run_json(path: PathBuf) -> serde_json::Value {
    use std::io::Read;
    let Ok(file) = std::fs::File::open(path) else { return serde_json::Value::Null };
    serde_json::from_reader(file.take(1_048_576)).unwrap_or_default()
}

#[tauri::command]
fn lab_runs() -> Vec<serde_json::Value> {
    let root = project_root();
    let mut runs = Vec::new();
    if let Ok(entries) = std::fs::read_dir(axon_dir(&root).join(".nexis-ml").join("runs")) {
        for entry in entries.flatten() {
            let Ok(id) = entry.file_name().into_string() else { continue };
            let Ok(dir) = axon_run_dir(&root, &id) else { continue };
            let checkpoints = dir.join("checkpoints");
            if !checkpoints.join("best-gpt.bin").is_file() {
                continue;
            }
            let meta = read_run_json(checkpoints.join("best.json"));
            if meta["kind"] != "gpt" { continue; }
            let mut epochs: Vec<u32> = std::fs::read_dir(&checkpoints).into_iter().flatten().flatten()
                .filter(|item| item.path().join("best-gpt.bin").is_file() && item.path().join("best.json").is_file())
                .filter_map(|item| item.file_name().to_str()?.strip_prefix("epoch-")?.parse().ok())
                .collect();
            epochs.sort_unstable();
            let config = read_run_json(dir.join("config.json"));
            runs.push(serde_json::json!({
                "id": id, "corpus": config["corpus"], "architecture": meta["gpt"],
                "vocabulary": meta["vocab"].as_array().map(Vec::len), "epochs": epochs,
                "split": config["split"]["train_characters"], "corpusHash": config["corpus_sha256"],
                "engine": "axon",
            }));
        }
    }
    runs.sort_by(|a, b| b["id"].as_str().cmp(&a["id"].as_str()));
    runs.push(serde_json::json!({ "id": "legacy", "engine": "python", "ready": run_dir(&root).join("ckpt.pt").is_file() }));
    runs
}

fn axon_checkpoint_dir(root: &Path, run: &str, checkpoint: &str) -> Result<PathBuf, String> {
    let path = axon_run_dir(root, run)?.join("checkpoints");
    if checkpoint == "best" { return Ok(path); }
    if checkpoint.strip_prefix("epoch-").and_then(|epoch| epoch.parse::<u32>().ok()).is_none() {
        return Err("Invalid Axon checkpoint.".into());
    }
    Ok(path.join(checkpoint))
}

fn copy_axon_weights(from: &Path, to: &Path) -> Result<(), String> {
    for (name, limit) in [("best.json", 1024 * 1024), ("best-gpt.bin", 256 * 1024 * 1024)] {
        let file = from.join(name);
        let meta = std::fs::symlink_metadata(&file).map_err(|e| e.to_string())?;
        if !meta.is_file() || meta.len() == 0 || meta.len() > limit {
            return Err(format!("Invalid checkpoint file: {name}"));
        }
        std::fs::copy(&file, to.join(name)).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn lab_axon_export(run: String, checkpoint: String, state: State<'_, AppState>) -> Result<String, String> {
    if state.training.lock().map_err(|e| e.to_string())?.running {
        return Err("Wait until training ends before exporting a checkpoint.".into());
    }
    let root = project_root();
    let source = axon_checkpoint_dir(&root, &run, &checkpoint)?;
    let exports = axon_dir(&root).join("exports");
    std::fs::create_dir_all(&exports).map_err(|e| e.to_string())?;
    let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e| e.to_string())?.as_millis();
    let dest = exports.join(format!("{run}-{checkpoint}-{stamp}"));
    std::fs::create_dir(&dest).map_err(|e| format!("Could not create a new export folder: {e}"))?;
    let result = (|| {
        copy_axon_weights(&source, &dest)?;
        let config = read_run_json(axon_run_dir(&root, &run)?.join("config.json"));
        let manifest = serde_json::json!({ "format": "axon-gpt-f32", "version": 1, "run": run, "checkpoint": checkpoint, "config": config });
        std::fs::write(dest.join("axon-checkpoint.json"), manifest.to_string()).map_err(|e| e.to_string())?;
        Ok(dest.to_string_lossy().into_owned())
    })();
    if result.is_err() { let _ = std::fs::remove_dir_all(&dest); }
    result
}

#[tauri::command]
async fn lab_axon_import(path: String) -> Result<String, String> {
    let source = PathBuf::from(path);
    let manifest = read_run_json(source.join("axon-checkpoint.json"));
    if manifest["format"] != "axon-gpt-f32" || manifest["version"] != 1 {
        return Err("Drop a native Axon checkpoint export folder.".into());
    }
    let root = project_root();
    let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e| e.to_string())?.as_nanos();
    let id = format!("import-{stamp}");
    let dest = axon_run_dir(&root, &id)?;
    let parent = dest.parent().ok_or("Axon run directory is unavailable.")?;
    std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    let staged = parent.join(format!(".{id}"));
    std::fs::create_dir(&staged).map_err(|e| e.to_string())?;
    let checkpoints = staged.join("checkpoints");
    let result = async {
        std::fs::create_dir(&checkpoints).map_err(|e| e.to_string())?;
        copy_axon_weights(&source, &checkpoints)?;
        let exe = axon_exe().ok_or("Install Axon to validate this checkpoint.")?;
        let output = tokio::time::timeout(std::time::Duration::from_secs(30),
            axon_command(&exe, &["verify-text-checkpoint", &checkpoints.to_string_lossy()])
                .kill_on_drop(true).output()
        ).await.map_err(|_| "Axon checkpoint validation timed out.")?.map_err(|e| e.to_string())?;
        if !output.status.success() { return Err("Axon could not validate this checkpoint.".into()); }
        std::fs::write(staged.join("config.json"), manifest["config"].to_string()).map_err(|e| e.to_string())?;
        std::fs::write(staged.join("import.json"), manifest.to_string()).map_err(|e| e.to_string())?;
        std::fs::rename(&staged, &dest).map_err(|e| e.to_string())?;
        Ok(id)
    }.await;
    if result.is_err() { let _ = std::fs::remove_dir_all(&staged); }
    result
}

#[tauri::command]
fn lab_axon_progress(run: Option<String>, state: State<'_, AppState>) -> serde_json::Value {
    use std::io::{BufRead, Seek, SeekFrom};
    use std::collections::BTreeMap;
    let root = project_root();
    let (running, active_run, paused, pause_reached, stopping) = state.training.lock()
        .map(|s| (s.running && s.axon, s.axon_run.clone(), s.paused, s.pause_reached, s.stopping)).unwrap_or_default();
    let Some(run) = (if running { active_run } else { run }) else {
        return serde_json::json!({ "status": if running { "Starting" } else { "Idle" }, "loss": [] });
    };
    let Ok(dir) = axon_run_dir(&root, &run) else { return serde_json::Value::Null };
    let summary = read_run_json(dir.join("summary.json"));
    let mut points = BTreeMap::new();
    if let Ok(mut file) = std::fs::File::open(dir.join("metrics.jsonl")) {
        let len = file.metadata().map(|m| m.len()).unwrap_or(0);
        if file.seek(SeekFrom::Start(len.saturating_sub(131_072))).is_ok() {
            for line in std::io::BufReader::new(file).lines().map_while(Result::ok) {
                let Ok(metric) = serde_json::from_str::<serde_json::Value>(&line) else { continue };
                if metric["name"] == "loss/val" {
                    if let (Some(epoch), Some(value)) = (metric["epoch"].as_u64(), metric["value"].as_f64()) {
                        points.insert(epoch, value);
                    }
                }
            }
        }
    }
    serde_json::json!({
        "run": run,
        "status": if running {
            if stopping { "Stopping" } else if pause_reached { "Paused" } else if paused { "Pause requested" } else { "Training" }
        } else { match summary["status"].as_str() {
            Some("ok") => "Completed", Some("cancelled") => "Stopped", Some("error") => "Failed", _ => "Inactive",
        }},
        "loss": points.into_values().collect::<Vec<_>>(),
    })
}

async fn axon_train(config: TrainConfig, corpus: PathBuf, training: Arc<Mutex<TrainingState>>, window: Window) -> Result<(), String> {
    let exe = axon_exe().ok_or("Axon is not installed: put axon on PATH or set BIBLELM_AXON.")?;
    let root = project_root();
    let dir = axon_dir(&root);
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    std::fs::write(dir.join("train.toml"), axon_toml(&config, &corpus)).map_err(|e| e.to_string())?;
    let dir_s = dir.to_string_lossy().into_owned();
    let mut child = axon_command(&exe, &["--nexis-protocol", "train", &dir_s])
        .spawn()
        .map_err(|e| format!("failed to start axon: {e}"))?;
    {
        let mut t = training.lock().map_err(|e| e.to_string())?;
        t.running = true;
        t.axon = true;
        t.axon_run = None;
        t.axon_stdin = child.stdin.take().map(|stdin| Arc::new(tokio::sync::Mutex::new(stdin)));
        t.paused = false;
        t.pause_reached = false;
        t.pid = child.id();
    }
    let stdout = child.stdout.take().ok_or("no stdout")?;
    let steps = config.eval_interval.max(1);
    tokio::spawn(async move {
        let mut lines = BufReader::new(stdout).lines();
        let mut errored = false;
        // Axon reports each metric on its own line; the Lab wants one row per epoch.
        let (mut train, mut val, mut tps) = (None::<f64>, None::<f64>, None::<f64>);
        while let Ok(Some(line)) = lines.next_line().await {
            let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) else { continue };
            match v.get("ev").and_then(|e| e.as_str()) {
                Some("run.started") => {
                    if let Some(id) = v["run"].as_str() {
                        if let Ok(mut t) = training.lock() { t.axon_run = Some(id.to_owned()); }
                    }
                    let _ = window.emit("train:status", serde_json::json!({ "phase": "start", "device": v["device"], "engine": "axon" }));
                }
                Some("metric") => {
                    let x = v["value"].as_f64();
                    match v["name"].as_str() {
                        Some("loss/train") => train = x,
                        Some("loss/val") => val = x,
                        Some("tokens/sec") => tps = x,
                        _ => {}
                    }
                }
                Some("epoch") => {
                    if let Ok(mut t) = training.lock() { t.pause_reached = t.paused; }
                    let epoch = v["epoch"].as_u64().unwrap_or(0);
                    let _ = window.emit(
                        "train:metric",
                        serde_json::json!({ "step": epoch as usize * steps, "epoch": epoch, "trainLoss": train, "valLoss": val, "tokensPerSec": tps }),
                    );
                    (train, val, tps) = (None, None, None);
                }
                Some("error") => {
                    errored = true;
                    let msg = v.get("message").or_else(|| v.get("msg")).cloned().unwrap_or_else(|| "Axon failed".into());
                    let _ = window.emit("train:error", serde_json::json!({ "message": msg }));
                }
                Some("run.finished") if v["status"].as_str() == Some("error") => {
                    errored = true;
                    let _ = window.emit("train:error", serde_json::json!({ "message": "Axon stopped with an error; see its run folder." }));
                }
                _ => {}
            }
        }
        let status = child.wait().await;
        if !errored && status.map(|s| !s.success()).unwrap_or(true) {
            errored = true;
            let _ = window.emit("train:error", serde_json::json!({ "message": "Axon exited with an error (is it 0.11 or newer?)." }));
        }
        let was_stopped = if let Ok(mut t) = training.lock() {
            t.running = false;
            t.pid = None;
            t.axon_stdin = None;
            t.paused = false;
            std::mem::take(&mut t.stopping)
        } else {
            false
        };
        if was_stopped {
            let _ = window.emit("train:stopped", ());
        } else if !errored {
            let _ = window.emit("train:complete", serde_json::json!({ "ended": true, "engine": "axon" }));
        }
    });
    Ok(())
}

/// Generate from the selected Axon run through `axon serve`, streaming characters.
async fn axon_generate(run: String, checkpoint: &str, prompt: String, temperature: f64, max_tokens: usize, top_k: usize, window: &Window) -> Result<(), String> {
    use tokio::io::AsyncWriteExt;
    let exe = axon_exe().ok_or("Axon is not installed: put axon on PATH or set BIBLELM_AXON.")?;
    axon_run_dir(&project_root(), &run)?;
    let dir = axon_dir(&project_root()).to_string_lossy().into_owned();
    let mut child = axon_command(&exe, &["serve", "--run", &run, "--checkpoint", checkpoint, &dir]).kill_on_drop(true).spawn().map_err(|e| format!("failed to start axon: {e}"))?;
    let mut stdin = child.stdin.take().ok_or("no stdin")?;
    let stdout = child.stdout.take().ok_or("no stdout")?;
    let req = serde_json::json!({ "prompt": prompt, "max_tokens": max_tokens, "temperature": temperature, "top_k": top_k });
    stdin.write_all(format!("{req}\n").as_bytes()).await.map_err(|e| e.to_string())?;
    stdin.flush().await.map_err(|e| e.to_string())?;
    let mut lines = BufReader::new(stdout).lines();
    let mut err = Some("Axon stopped before completing generation.".to_owned());
    while let Some(line) = lines.next_line().await.map_err(|e| e.to_string())? {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) else { continue };
        match v.get("ev").and_then(|e| e.as_str()) {
            Some("token") => {
                let _ = window.emit("inference:token", serde_json::json!({ "token": v["text"] }));
            }
            Some("generation") => { err = None; break; },
            Some("error") => {
                err = v.get("message").or_else(|| v.get("msg")).and_then(|m| m.as_str()).map(str::to_string);
                break;
            }
            _ => {}
        }
    }
    // Closing stdin ends the serve loop.
    drop(stdin);
    let _ = child.kill().await;
    let _ = window.emit("inference:complete", serde_json::json!({}));
    err.map_or(Ok(()), Err)
}

// ── commands ────────────────────────────────────────────────────────────

#[tauri::command]
async fn corpus_status(version: Option<String>) -> Result<CorpusStatus, String> {
    let root = project_root();
    let version = version.unwrap_or_else(|| "kjv".into());
    let meta = data_dir(&root).join(format!("{version}.meta.json"));
    if !meta.exists() {
        return Ok(CorpusStatus::empty());
    }
    let text = std::fs::read_to_string(&meta).map_err(|e| e.to_string())?;
    let v: serde_json::Value = serde_json::from_str(&text).map_err(|e| e.to_string())?;
    let num = |k: &str| v.get(k).and_then(serde_json::Value::as_u64).unwrap_or(0);
    Ok(CorpusStatus {
        downloaded: v
            .get("downloaded")
            .and_then(serde_json::Value::as_bool)
            .unwrap_or(true),
        size_bytes: num("size_bytes"),
        word_count: num("word_count"),
        char_count: num("char_count"),
        token_count: num("token_count"),
        vocab_size: num("vocab_size"),
    })
}

#[tauri::command]
async fn corpus_list() -> Result<serde_json::Value, String> {
    let root = project_root();
    let args = vec![
        "list".into(),
        "--data-dir".into(),
        data_dir(&root).to_string_lossy().into_owned(),
    ];
    let mut child = py_command(&root, "biblelm.corpus", &args)
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?;
    let stdout = child.stdout.take().ok_or("no stdout")?;
    let mut lines = BufReader::new(stdout).lines();
    let mut sources = serde_json::Value::Array(vec![]);
    while let Some(line) = lines.next_line().await.map_err(|e| e.to_string())? {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) {
            if event_type(&v) == Some("sources") {
                sources = v["sources"].clone();
            }
        }
    }
    let _ = child.wait().await;
    Ok(sources)
}

#[tauri::command]
async fn corpus_add(
    id: String,
    name: String,
    language: String,
    url: String,
) -> Result<(), String> {
    let root = project_root();
    let args = vec![
        "add".into(),
        "--data-dir".into(),
        data_dir(&root).to_string_lossy().into_owned(),
        "--id".into(),
        id,
        "--name".into(),
        name,
        "--language".into(),
        language,
        "--url".into(),
        url,
    ];
    let status = py_command(&root, "biblelm.corpus", &args)
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?
        .wait()
        .await
        .map_err(|e| e.to_string())?;
    if !status.success() {
        return Err("failed to add translation".into());
    }
    Ok(())
}

#[tauri::command]
async fn corpus_download(window: Window, version: Option<String>) -> Result<(), String> {
    let root = project_root();
    let version = version.unwrap_or_else(|| "kjv".into());
    let args = vec![
        "download".into(),
        "--version".into(),
        version,
        "--data-dir".into(),
        data_dir(&root).to_string_lossy().into_owned(),
    ];
    let mut child = py_command(&root, "biblelm.corpus", &args)
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?;

    let stdout = child.stdout.take().ok_or("no stdout")?;
    let mut lines = BufReader::new(stdout).lines();
    let mut err: Option<String> = None;
    while let Some(line) = lines.next_line().await.map_err(|e| e.to_string())? {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) {
            match event_type(&v) {
                Some("progress") => {
                    let _ = window.emit(
                        "corpus:progress",
                        serde_json::json!({ "bytes": v["bytes"], "total": v["total"] }),
                    );
                }
                Some("error") => err = v["message"].as_str().map(str::to_string),
                _ => {}
            }
        }
    }
    let status = child.wait().await.map_err(|e| e.to_string())?;
    if let Some(msg) = err {
        return Err(msg);
    }
    if !status.success() {
        return Err("corpus download failed".into());
    }
    Ok(())
}

/// Run a python module that prints one JSON event of type `want` and return it.
/// An `error` event on the stream becomes an `Err`, so Python-side failures
/// arrive in the UI as their real message rather than a generic exit code.
async fn py_json(
    root: &Path,
    module: &str,
    args: &[String],
    want: &str,
) -> Result<serde_json::Value, String> {
    let mut child = py_command(root, module, args)
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?;
    let stdout = child.stdout.take().ok_or("no stdout")?;
    let mut lines = BufReader::new(stdout).lines();
    let mut found: Option<serde_json::Value> = None;
    let mut err: Option<String> = None;
    while let Some(line) = lines.next_line().await.map_err(|e| e.to_string())? {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(line.trim()) else {
            continue;
        };
        match event_type(&v) {
            Some(t) if t == want => found = Some(v),
            Some("error") => err = v["message"].as_str().map(str::to_string),
            _ => {}
        }
    }
    let status = child.wait().await.map_err(|e| e.to_string())?;
    if let Some(msg) = err {
        return Err(msg);
    }
    found.ok_or_else(|| {
        if status.success() {
            format!("{module} returned no {want} event")
        } else {
            format!("{module} failed")
        }
    })
}

#[tauri::command]
async fn corpus_remove(id: String) -> Result<(), String> {
    let root = project_root();
    let args = vec![
        "remove".into(),
        "--data-dir".into(),
        data_dir(&root).to_string_lossy().into_owned(),
        "--id".into(),
        id,
    ];
    py_json(&root, "biblelm.corpus", &args, "done").await.map(|_| ())
}

#[tauri::command]
async fn corpus_preview(version: String, chars: Option<u32>) -> Result<String, String> {
    let root = project_root();
    let args = vec![
        "preview".into(),
        "--data-dir".into(),
        data_dir(&root).to_string_lossy().into_owned(),
        "--version".into(),
        version,
        "--chars".into(),
        chars.unwrap_or(600).to_string(),
    ];
    let v = py_json(&root, "biblelm.corpus", &args, "preview").await?;
    Ok(v["text"].as_str().unwrap_or_default().to_string())
}

/// Every character in a downloaded corpus with its count, commonest first:
/// the model's whole vocabulary.
#[tauri::command]
async fn corpus_alphabet(version: String) -> Result<serde_json::Value, String> {
    let root = project_root();
    let args = vec![
        "alphabet".into(),
        "--data-dir".into(),
        data_dir(&root).to_string_lossy().into_owned(),
        "--version".into(),
        version,
    ];
    let v = py_json(&root, "biblelm.corpus", &args, "alphabet").await?;
    Ok(v["symbols"].clone())
}

#[tauri::command]
async fn model_status() -> Result<serde_json::Value, String> {
    let root = project_root();
    let args = vec![
        "inspect".into(),
        "--run-dir".into(),
        run_dir(&root).to_string_lossy().into_owned(),
    ];
    py_json(&root, "biblelm.model_io", &args, "model").await
}

/// Install model files the user dropped on the window (or picked by path) into
/// the current run directory. Each file is validated by `model_io` *before* it
/// replaces anything, so a wrong file can't break a working model.
#[tauri::command]
async fn model_import(paths: Vec<String>) -> Result<serde_json::Value, String> {
    if paths.is_empty() {
        return Err("No files to import".into());
    }
    let root = project_root();
    let mut args = vec![
        "import".into(),
        "--run-dir".into(),
        run_dir(&root).to_string_lossy().into_owned(),
    ];
    for p in paths {
        args.push("--file".into());
        args.push(p);
    }
    py_json(&root, "biblelm.model_io", &args, "imported").await
}

#[tauri::command]
async fn train_start(
    config: TrainConfig,
    version: Option<String>,
    corpus_text: Option<String>,
    state: State<'_, AppState>,
    window: Window,
) -> Result<(), String> {
    if config.n_heads == 0 || config.d_model % config.n_heads != 0 {
        return Err(format!(
            "d_model ({}) must be divisible by n_heads ({})",
            config.d_model, config.n_heads
        ));
    }
    let training = state.training.clone();
    {
        let t = training.lock().map_err(|e| e.to_string())?;
        if t.running {
            return Err("Training is already running".into());
        }
    }

    let root = project_root();
    let version = version.unwrap_or_else(|| "kjv".into());
    if version.is_empty() || !version.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-' || c == b'_') {
        return Err("Invalid corpus identifier.".into());
    }
    let corpus = if let Some(text) = corpus_text.filter(|_| config.engine.as_deref() == Some("axon")) {
        if text.is_empty() || text.len() > 25 * 1024 * 1024 {
            return Err("The bundled corpus is empty or too large.".into());
        }
        let folder = axon_dir(&root).join("corpora");
        std::fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
        let path = folder.join(format!("{version}.txt"));
        std::fs::write(&path, text).map_err(|e| e.to_string())?;
        path
    } else {
        data_dir(&root).join(format!("{version}.txt"))
    };
    if !corpus.exists() {
        return Err("Selected corpus isn't downloaded — download it on the Corpus tab first.".into());
    }
    if config.engine.as_deref() == Some("axon") {
        return axon_train(config, corpus, training, window).await;
    }
    let run = run_dir(&root);
    let args = vec![
        "--corpus".into(),
        corpus.to_string_lossy().into_owned(),
        "--run-dir".into(),
        run.to_string_lossy().into_owned(),
        "--tokenizer".into(),
        config.tokenizer_type.clone(),
        "--d-model".into(),
        config.d_model.to_string(),
        "--n-layers".into(),
        config.n_layers.to_string(),
        "--n-heads".into(),
        config.n_heads.to_string(),
        "--context-len".into(),
        config.context_len.to_string(),
        "--batch-size".into(),
        config.batch_size.to_string(),
        "--lr".into(),
        format!("{}", config.learning_rate),
        "--epochs".into(),
        config.epochs.to_string(),
        "--eval-interval".into(),
        config.eval_interval.to_string(),
    ];

    let mut child = py_command(&root, "biblelm.train", &args)
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?;
    let pid = child.id();
    {
        let mut t = training.lock().map_err(|e| e.to_string())?;
        t.running = true;
        t.axon = false;
        t.pid = pid;
    }

    let stdout = child.stdout.take().ok_or("no stdout")?;
    let win = window.clone();
    // Stream in the background so this command returns immediately; the UI is
    // driven entirely by events. `train_stop` kills the process by pid.
    tokio::spawn(async move {
        let mut lines = BufReader::new(stdout).lines();
        let mut errored = false;
        while let Ok(Some(line)) = lines.next_line().await {
            let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) else {
                continue;
            };
            match event_type(&v) {
                Some("metric") => {
                    let _ = win.emit(
                        "train:metric",
                        serde_json::json!({
                            "step": v["step"],
                            "epoch": v["epoch"],
                            "trainLoss": v["train_loss"],
                            "valLoss": v["val_loss"],
                            "tokensPerSec": v["tokens_per_sec"],
                        }),
                    );
                }
                Some("status") => {
                    let _ = win.emit("train:status", v.clone());
                }
                Some("error") => {
                    errored = true;
                    let _ = win.emit(
                        "train:error",
                        serde_json::json!({ "message": v["message"] }),
                    );
                }
                _ => {}
            }
        }
        let _ = child.wait().await;
        let was_stopped = if let Ok(mut t) = training.lock() {
            t.running = false;
            t.pid = None;
            let s = t.stopping;
            t.stopping = false;
            s
        } else {
            false
        };
        // A user-initiated stop already reset the UI; don't flip it to "completed".
        if !errored && !was_stopped {
            let _ = win.emit("train:complete", serde_json::json!({ "ended": true }));
        }
    });

    Ok(())
}

#[tauri::command]
async fn train_stop(state: State<'_, AppState>) -> Result<(), String> {
    use tokio::io::AsyncWriteExt;
    let (pid, axon_stdin) = {
        let mut t = state.training.lock().map_err(|e| e.to_string())?;
        if !t.running || t.stopping { return Ok(()); }
        t.stopping = true;
        (t.pid, t.axon_stdin.take())
    };
    if let Some(stdin) = axon_stdin {
        if stdin.lock().await.write_all(b"{\"cmd\":\"cancel\"}\n").await.is_ok() {
            return Ok(());
        }
    }
    if let Some(pid) = pid {
        kill_pid(pid);
    }
    Ok(())
}

#[tauri::command]
async fn train_axon_pause(paused: bool, state: State<'_, AppState>, window: Window) -> Result<(), String> {
    use tokio::io::AsyncWriteExt;
    let stdin = {
        let training = state.training.lock().map_err(|e| e.to_string())?;
        training.axon_stdin.clone().filter(|_| training.running && !training.stopping)
            .ok_or("No active Axon training run.")?
    };
    let mut pipe = stdin.lock().await;
    let cmd: &[u8] = if paused { b"{\"cmd\":\"pause\"}\n" } else { b"{\"cmd\":\"resume\"}\n" };
    pipe.write_all(cmd).await.map_err(|e| e.to_string())?;
    let mut training = state.training.lock().map_err(|e| e.to_string())?;
    if training.axon_stdin.as_ref().is_some_and(|active| Arc::ptr_eq(active, &stdin)) {
        training.paused = paused;
        training.pause_reached = false;
        let _ = window.emit("train:status", serde_json::json!({ "phase": if paused { "paused" } else { "resumed" } }));
    }
    Ok(())
}

#[tauri::command]
async fn inference_generate(
    selected_run: Option<String>,
    checkpoint: Option<String>,
    prompt: String,
    temperature: f64,
    max_tokens: usize,
    top_k: usize,
    window: Window,
) -> Result<(), String> {
    let root = project_root();
    let run = run_dir(&root);
    if let Some(id) = selected_run.filter(|id| id != "legacy") {
        return axon_generate(id, checkpoint.as_deref().unwrap_or("best"), prompt, temperature, max_tokens, top_k, &window).await;
    }
    if !run.join("ckpt.pt").is_file() {
        return Err("Select a trained run first.".into());
    }
    let args = vec![
        "--run-dir".into(),
        run.to_string_lossy().into_owned(),
        "--prompt".into(),
        prompt,
        "--temperature".into(),
        format!("{temperature}"),
        "--max-tokens".into(),
        max_tokens.to_string(),
        "--top-k".into(),
        top_k.to_string(),
    ];
    let mut child = py_command(&root, "biblelm.generate", &args)
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?;

    let stdout = child.stdout.take().ok_or("no stdout")?;
    let mut lines = BufReader::new(stdout).lines();
    let mut err: Option<String> = None;
    while let Some(line) = lines.next_line().await.map_err(|e| e.to_string())? {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) {
            match event_type(&v) {
                Some("token") => {
                    let _ = window
                        .emit("inference:token", serde_json::json!({ "token": v["token"] }));
                }
                Some("error") => err = v["message"].as_str().map(str::to_string),
                _ => {}
            }
        }
    }
    let _ = child.wait().await;
    let _ = window.emit("inference:complete", serde_json::json!({}));
    if let Some(msg) = err {
        return Err(msg);
    }
    Ok(())
}

#[tauri::command]
async fn export_onnx(window: Window) -> Result<ExportResult, String> {
    let root = project_root();
    let run = run_dir(&root);
    if !run.join("ckpt.pt").exists() {
        return Err("No trained model to export — train a model first.".into());
    }
    let out = run.join("model.onnx");
    let args = vec![
        "--run-dir".into(),
        run.to_string_lossy().into_owned(),
        "--out".into(),
        out.to_string_lossy().into_owned(),
    ];
    let mut child = py_command(&root, "biblelm.export_onnx", &args)
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?;

    let stdout = child.stdout.take().ok_or("no stdout")?;
    let mut lines = BufReader::new(stdout).lines();
    let mut result: Option<ExportResult> = None;
    let mut err: Option<String> = None;
    while let Some(line) = lines.next_line().await.map_err(|e| e.to_string())? {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) {
            match event_type(&v) {
                Some("status") => {
                    let _ = window.emit("export:status", v.clone());
                }
                Some("done") => {
                    result = Some(ExportResult {
                        path: v["path"].as_str().unwrap_or_default().to_string(),
                        size_bytes: v["size_bytes"].as_u64().unwrap_or(0),
                    });
                }
                Some("error") => err = v["message"].as_str().map(str::to_string),
                _ => {}
            }
        }
    }
    let _ = child.wait().await;
    if let Some(msg) = err {
        return Err(msg);
    }
    result.ok_or_else(|| "export produced no output".into())
}

#[tauri::command]
async fn gpu_info() -> Result<GpuInfo, String> {
    let root = project_root();
    let mut child = py_command(&root, "biblelm.gpu_info", &[])
        .spawn()
        .map_err(|e| format!("failed to start python: {e}"))?;
    let stdout = child.stdout.take().ok_or("no stdout")?;
    let mut lines = BufReader::new(stdout).lines();
    let mut result: Option<GpuInfo> = None;
    while let Some(line) = lines.next_line().await.map_err(|e| e.to_string())? {
        let line = line.trim().to_string();
        if line.is_empty() {
            continue;
        }
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) {
            result = Some(GpuInfo {
                available: v["available"].as_bool().unwrap_or(false),
                name: v["name"].as_str().unwrap_or("Unknown").to_string(),
                total_mb: v["total_mb"].as_u64().unwrap_or(0),
                free_mb: v["free_mb"].as_u64().unwrap_or(0),
                allocated_mb: v["allocated_mb"].as_u64().unwrap_or(0),
                reserved_mb: v["reserved_mb"].as_u64().unwrap_or(0),
                device_count: v["device_count"].as_u64().unwrap_or(0) as u32,
                unified: v["unified"].as_bool().unwrap_or(false),
            });
            break;
        }
    }
    let _ = child.wait().await;
    result.ok_or_else(|| "gpu_info returned no output".into())
}

/// Look inside the trained model (python/biblelm/inspect_model.py).
#[tauri::command]
async fn lab_inspect(
    mode: String, text: Option<String>, selected_run: Option<String>, checkpoint: Option<String>,
) -> Result<serde_json::Value, String> {
    if let Some(run) = selected_run.filter(|id| id != "legacy") {
        if mode != "lens" { return Err("Choose a phrase to inspect with this Axon run.".into()); }
        return axon_inspect(&run, checkpoint.as_deref().unwrap_or("best"), text.unwrap_or_default()).await;
    }
    let root = project_root();
    let mut args = vec![
        mode.clone(),
        "--run-dir".into(),
        run_dir(&root).to_string_lossy().into_owned(),
    ];
    match mode.as_str() {
        "lens" => {
            args.push("--text".into());
            args.push(text.unwrap_or_default());
        }
        "surprise" => {
            args.push("--corpus".into());
            args.push(data_dir(&root).join("kjv.txt").to_string_lossy().into_owned());
        }
        _ => return Err(format!("unknown inspect mode {mode}")),
    }
    py_json(&root, "biblelm.inspect_model", &args, "inspect").await
}

async fn axon_inspect(run: &str, checkpoint: &str, prompt: String) -> Result<serde_json::Value, String> {
    use tokio::io::AsyncWriteExt;
    let root = project_root();
    axon_run_dir(&root, run)?;
    if prompt.len() > 4096 { return Err("Inspection text is too long.".into()); }
    let exe = axon_exe().ok_or("Axon is unavailable. Install it or set BIBLELM_AXON.")?;
    let project = axon_dir(&root);
    let mut child = axon_command(&exe, &["serve", "--run", run, "--checkpoint", checkpoint, &project.to_string_lossy()])
        .kill_on_drop(true).spawn().map_err(|e| e.to_string())?;
    let mut stdin = child.stdin.take().ok_or("Could not open Axon input.")?;
    let stdout = child.stdout.take().ok_or("Could not open Axon output.")?;
    let req = serde_json::json!({ "op": "inspect", "prompt": prompt });
    tokio::time::timeout(std::time::Duration::from_secs(30), async move {
        stdin.write_all(format!("{req}\n").as_bytes()).await.map_err(|e| e.to_string())?;
        drop(stdin);
        let mut input = BufReader::new(stdout);
        let mut line = Vec::new();
        loop {
            use tokio::io::AsyncReadExt;
            line.clear();
            let n = (&mut input).take(12 * 1024 * 1024).read_until(b'\n', &mut line).await.map_err(|e| e.to_string())?;
            if n == 0 { break; }
            let value: serde_json::Value = serde_json::from_slice(&line).map_err(|_| "Axon returned an invalid response.")?;
            match value["ev"].as_str() {
                Some("inspection") if value["run"] == run && value["checkpoint"] == checkpoint => {
                    let _ = child.wait().await;
                    return Ok(value["data"].clone());
                }
                Some("error") => return Err(value["message"].as_str().or_else(|| value["msg"].as_str()).unwrap_or("Axon inspection failed.").into()),
                _ => {}
            }
        }
        Err("This Axon build does not support inspection, or returned no result.".into())
    }).await.map_err(|_| "Axon inspection timed out.")?
}

// ── helpers ─────────────────────────────────────────────────────────────

fn kill_pid(pid: u32) {
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("taskkill")
            .args(["/PID", &pid.to_string(), "/T", "/F"])
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status();
    }
    #[cfg(not(windows))]
    {
        let _ = std::process::Command::new("kill")
            .args(["-TERM", &pid.to_string()])
            .status();
    }
}

/// Open at most of the screen it is on, whatever that screen is: 90% of the
/// work area (menu bar, Dock and taskbar taken out), no larger than 1440x960
/// so a big monitor does not get a sprawling window, and no smaller than the
/// window's minimum unless the screen itself is. Centred in the work area.
/// Sizes are logical, so a 1920x1080 panel at 150% is treated as the
/// 1280x720 it really is.
fn fit_to_screen(win: &tauri::WebviewWindow) {
    let monitor = match win.current_monitor() {
        Ok(Some(m)) => m,
        _ => match win.primary_monitor() {
            Ok(Some(m)) => m,
            _ => return,
        },
    };
    let scale = monitor.scale_factor();
    let area = monitor.work_area();
    let (aw, ah) = (area.size.width as f64 / scale, area.size.height as f64 / scale);
    let w = (aw * 0.9).min(1440.0).max(900.0_f64.min(aw - 16.0));
    let h = (ah * 0.92).min(960.0).max(600.0_f64.min(ah - 16.0));
    // set_size takes the inner size; keep whatever frame the platform adds.
    let frame = match (win.outer_size(), win.inner_size()) {
        (Ok(o), Ok(i)) => (
            o.width.saturating_sub(i.width) as f64 / scale,
            o.height.saturating_sub(i.height) as f64 / scale,
        ),
        _ => (0.0, 0.0),
    };
    let _ = win.set_size(tauri::LogicalSize::new(w - frame.0, h - frame.1));
    let size = win
        .outer_size()
        .unwrap_or(tauri::PhysicalSize::new((w * scale) as u32, (h * scale) as u32));
    let _ = win.set_position(tauri::PhysicalPosition::new(
        area.position.x + (area.size.width.saturating_sub(size.width) / 2) as i32,
        area.position.y + (area.size.height.saturating_sub(size.height) / 2) as i32,
    ));
}

/// Where the window was when the app last closed, in logical size and
/// physical position (app data folder, window.json).
#[derive(Serialize, Deserialize)]
struct WindowPlace {
    x: i32,
    y: i32,
    width: f64,
    height: f64,
}

fn place_file<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Option<PathBuf> {
    app.path().app_data_dir().ok().map(|d| d.join("window.json"))
}

fn save_place<R: tauri::Runtime>(win: &tauri::Window<R>) {
    if win.is_minimized().unwrap_or(false) || win.is_fullscreen().unwrap_or(false) {
        return;
    }
    let (Ok(pos), Ok(size), Ok(scale)) = (win.outer_position(), win.inner_size(), win.scale_factor()) else {
        return;
    };
    let place = WindowPlace {
        x: pos.x,
        y: pos.y,
        width: size.width as f64 / scale,
        height: size.height as f64 / scale,
    };
    if let (Some(file), Ok(json)) = (place_file(win.app_handle()), serde_json::to_vec(&place)) {
        if let Some(dir) = file.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(file, json);
    }
}

/// Put the window back where it was, if that place is still on a screen (a
/// monitor unplugged since would leave it off screen). False: fit it instead.
fn restore_place(win: &tauri::WebviewWindow) -> bool {
    let Some(raw) = place_file(win.app_handle()).and_then(|f| std::fs::read(f).ok()) else {
        return false;
    };
    let Ok(p) = serde_json::from_slice::<WindowPlace>(&raw) else {
        return false;
    };
    let Ok(monitors) = win.available_monitors() else {
        return false;
    };
    let slack = 8;
    let on_screen = monitors.iter().any(|m| {
        let a = m.work_area();
        let s = m.scale_factor();
        let (w, h) = ((p.width * s) as i32, (p.height * s) as i32);
        p.x >= a.position.x - slack
            && p.y >= a.position.y - slack
            && p.x + w <= a.position.x + a.size.width as i32 + slack
            && p.y + h <= a.position.y + a.size.height as i32 + slack
    });
    if !on_screen || p.width < 600.0 || p.height < 400.0 {
        return false;
    }
    let _ = win.set_size(tauri::LogicalSize::new(p.width, p.height));
    let _ = win.set_position(tauri::PhysicalPosition::new(p.x, p.y));
    true
}

/// On battery power or in Low Power Mode. None where the system cannot be
/// asked here (Windows); the webview's Battery Status API answers there.
#[tauri::command]
#[allow(unreachable_code)]
async fn power_state() -> Option<bool> {
    #[cfg(target_os = "macos")]
    {
        let read = |args: &[&str]| {
            std::process::Command::new("pmset")
                .args(args)
                .output()
                .ok()
                .map(|o| String::from_utf8_lossy(&o.stdout).into_owned())
        };
        let on_battery = read(&["-g", "batt"])?.contains("'Battery Power'");
        let low_power = read(&["-g"]).is_some_and(|out| {
            out.lines().any(|l| {
                let mut w = l.split_whitespace();
                w.next() == Some("lowpowermode") && w.next() == Some("1")
            })
        });
        return Some(on_battery || low_power);
    }
    #[cfg(target_os = "linux")]
    {
        for entry in std::fs::read_dir("/sys/class/power_supply").ok()?.flatten() {
            let p = entry.path();
            let mains = std::fs::read_to_string(p.join("type")).is_ok_and(|t| t.trim() == "Mains");
            if mains {
                return std::fs::read_to_string(p.join("online")).ok().map(|s| s.trim() == "0");
            }
        }
        return None;
    }
    None
}

/// The macOS menu bar: the standard menus, and a Go menu with the app's own
/// shortcuts. A choice is sent to the page as a "menu" event (App.tsx).
#[cfg(target_os = "macos")]
fn mac_menu<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> tauri::Result<tauri::menu::Menu<R>> {
    use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
    let menu = Menu::default(app)?;
    let go = Submenu::new(app, "Go", true)?;
    let groups: [&[(&str, &str, &str)]; 3] = [
        &[("back", "Back", "CmdOrCtrl+BracketLeft"), ("forward", "Forward", "CmdOrCtrl+BracketRight")],
        &[
            ("go-home", "Home", "CmdOrCtrl+1"),
            ("go-read", "Read", "CmdOrCtrl+2"),
            ("go-search", "Search", "CmdOrCtrl+3"),
            ("go-topics", "Topics", "CmdOrCtrl+4"),
            ("go-atlas", "Atlas", "CmdOrCtrl+5"),
            ("go-gallery", "Gallery", "CmdOrCtrl+6"),
            ("go-daily", "Daily", "CmdOrCtrl+7"),
            ("go-notebooks", "Notebooks", "CmdOrCtrl+8"),
        ],
        &[
            ("find", "Find", "CmdOrCtrl+F"),
            ("palette", "Command Palette", "CmdOrCtrl+Shift+P"),
            ("sidebar", "Fold the Sidebar", "CmdOrCtrl+Backslash"),
            ("settings", "Settings", "CmdOrCtrl+Comma"),
        ],
    ];
    for (i, group) in groups.iter().enumerate() {
        if i > 0 {
            go.append(&PredefinedMenuItem::separator(app)?)?;
        }
        for (id, text, key) in group.iter() {
            go.append(&MenuItem::with_id(app, *id, *text, true, Some(*key))?)?;
        }
    }
    menu.append(&go)?;
    Ok(menu)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState {
            training: Arc::new(Mutex::new(TrainingState::default())),
        })
        .manage(traffic_lights::TrafficLights::default())
        .plugin(tauri_plugin_os::init())
        .setup(|app| {
            if let Some(win) = app.get_webview_window("main") {
                if !restore_place(&win) {
                    fit_to_screen(&win);
                }
            }
            #[cfg(target_os = "macos")]
            {
                app.set_menu(mac_menu(app.handle())?)?;
                app.on_menu_event(|app, event| {
                    let _ = app.emit("menu", event.id().0.clone());
                });
            }
            init_roots(app.handle());
            study::init(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            corpus_status,
            corpus_list,
            corpus_add,
            corpus_download,
            corpus_remove,
            corpus_preview,
            corpus_alphabet,
            train_start,
            train_stop,
            train_axon_pause,
            lab_engines,
            lab_runs,
            lab_axon_progress,
            lab_axon_export,
            lab_axon_import,
            inference_generate,
            export_onnx,
            lab_inspect,
            #[cfg(target_os = "macos")]
            print_sheet::print_study_sheet,
            study::notes_load,
            study::notes_save,
            study::notes_export_markdown,
            study::app_data_dir,
            study::jev_available,
            study::jev_key_source,
            study::jev_key_save,
            study::jev_key_clear,
            study::jev,
            gpu_info,
            model_status,
            model_import,
            power_state,
            traffic_lights::window_traffic_lights,
        ])
        .on_window_event(|win, event| {
            traffic_lights::on_window_event(win, event);
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                save_place(win);
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building BibleLM")
        .run(|app, event| {
            // Quitting (Cmd+Q) does not ask the window to close first.
            if let tauri::RunEvent::ExitRequested { .. } = event {
                if let Some(win) = app.get_webview_window("main") {
                    save_place(&win.as_ref().window());
                }
            }
        });
}
