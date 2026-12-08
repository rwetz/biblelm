// The one door to the Rust backend. Everything that needs the desktop app
// (the Lab's Python workers, durable notes on disk) goes through here, and
// each call has a browser fallback so `pnpm dev` runs the whole study app
// without Tauri: notes live in localStorage, Lab calls explain themselves.
//
// Changing a Rust command's argument or return shape means changing its type
// here and its mock in the same commit (AGENTS.md).

import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import { listen as tauriListen, type EventCallback, type UnlistenFn } from "@tauri-apps/api/event";
import { platform } from "@tauri-apps/plugin-os";
import { IN_TAURI } from "@nexis/design";

export const LAB_NEEDS_DESKTOP = "The Lab trains and runs the model on this computer, through Python or Axon, so it needs the desktop app.";

// ── notes ────────────────────────────────────────────────────────────────

/** The notebook file: opaque JSON to Rust, which only stores it safely. */
export type NotesFile = { version: number; [k: string]: unknown };

const NOTES_KEY = "biblelm:notes";

async function notesLoad(): Promise<NotesFile | null> {
  if (IN_TAURI) {
    const raw = await tauriInvoke<string | null>("notes_load");
    return raw ? (JSON.parse(raw) as NotesFile) : null;
  }
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    return raw ? (JSON.parse(raw) as NotesFile) : null;
  } catch {
    return null;
  }
}

async function notesSave(file: NotesFile): Promise<void> {
  const json = JSON.stringify(file);
  if (IN_TAURI) return tauriInvoke("notes_save", { json });
  localStorage.setItem(NOTES_KEY, json);
}

/** Write a notebook export (a folder of Markdown files). Desktop only. */
async function exportMarkdown(files: { path: string; body: string }[]): Promise<string | null> {
  if (!IN_TAURI) return null;
  return tauriInvoke<string>("notes_export_markdown", { files });
}

async function dataDir(): Promise<string | null> {
  return IN_TAURI ? tauriInvoke<string>("app_data_dir") : null;
}

/** Jev (TypeSafe) bounded judgments: made by Rust with the user's own key. */
async function jev(req: { task: string; input: unknown }): Promise<unknown> {
  if (!IN_TAURI && LAB_DEMO) return demoJev(req);
  if (!IN_TAURI) throw new Error("Jev runs from the desktop app with your TypeSafe key.");
  return tauriInvoke("jev", req);
}

async function jevAvailable(): Promise<boolean> {
  return IN_TAURI ? tauriInvoke<boolean>("jev_available") : LAB_DEMO;
}

/** Where Rust finds the Jev key: the system keychain, the environment, or nowhere. Never the key itself. */
export type JevKeySource = "keychain" | "environment" | null;
async function jevKeySource(): Promise<JevKeySource> {
  return IN_TAURI ? tauriInvoke<JevKeySource>("jev_key_source") : null;
}

/** Hand a key typed in Settings to Rust, which saves it in the system keychain. Write only. */
async function jevKeySave(key: string): Promise<void> {
  if (!IN_TAURI) throw new Error("The key can be saved from the desktop app.");
  await tauriInvoke("jev_key_save", { key });
}

async function jevKeyClear(): Promise<void> {
  if (IN_TAURI) await tauriInvoke("jev_key_clear");
}

/**
 * Running on battery (or in Low Power Mode). The desktop app asks the system
 * (pmset on macOS, /sys on Linux); where it cannot (null, as on Windows), and
 * in a browser, the Battery Status API answers if the webview has it.
 */
async function onBattery(): Promise<boolean | null> {
  if (IN_TAURI) {
    const native = await tauriInvoke<boolean | null>("power_state");
    if (native !== null) return native;
  }
  const nav = navigator as Navigator & { getBattery?: () => Promise<{ charging: boolean }> };
  return nav.getBattery ? !(await nav.getBattery()).charging : null;
}

export const backend = {
  onBattery,
  printStudySheet: async (paper: "letter" | "a4") => {
    if (IN_TAURI && platform() === "macos") await tauriInvoke("print_study_sheet", { paper });
    else await window.print();
  },
  notesLoad,
  notesSave,
  exportMarkdown,
  dataDir,
  jev,
  jevAvailable,
  jevKeySource,
  jevKeySave,
  jevKeyClear,
};

// ── the Lab (Python workers) ─────────────────────────────────────────────

/**
 * `invoke` for the Lab's commands. In a browser the corpus can still be read
 * (from the study texts, below); every other Lab command rejects with a clear
 * reason, which the Lab views already surface as their error states.
 */
export function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (IN_TAURI) return tauriInvoke<T>(cmd, args);
  if (LAB_DEMO && cmd in labDemo) return labDemo[cmd](args) as Promise<T>;
  if (cmd in bundledCorpus) return bundledCorpus[cmd](args) as Promise<T>;
  return Promise.reject(new Error(LAB_NEEDS_DESKTOP));
}

// In a browser the Lab's Corpus reads the study app's own texts: the same
// translations, as the plain run of verses the model would train on. Only
// reading: downloading and training still need the desktop app.
export async function corpusText(id: string, opts: { grouped?: boolean } = {}): Promise<{ name: string; text: string; valSplit?: number; heldBooks?: string[] }> {
  if (id === GOETIA_CORPUS) {
    // The same cut python/biblelm/corpus.py makes: the 72 spirits, a paragraph each.
    const { loadLibraryText } = await import("./library");
    const g = await loadLibraryText("goetia");
    return { name: "The Goetia: the 72 spirits", text: g.sections.filter((s) => /^\d+\. /.test(s.title)).map((s) => s.paras.join(" ")).join("\n\n") };
  }
  const { loadTranslation } = await import("./bible");
  const t = await loadTranslation(id);
  if (opts.grouped) {
    // Whole books held out at the end (AXON-ML-PLAN.md, A5); null for a text without them.
    const { groupedCorpus } = await import("./holdout");
    const g = groupedCorpus(t.ownVerses);
    if (g) return { name: t.meta.name, text: g.text, valSplit: g.valSplit, heldBooks: g.heldBooks };
  }
  return { name: t.meta.name, text: t.ownVerses.map((v) => v.text).join("\n") };
}

/** Sub Rosa's corpus (docs/SUBROSA.md): the Goetia's catalogue of spirits, for a model that invents new ones. */
export const GOETIA_CORPUS = "goetia";

export interface CorpusStats { sizeBytes: number; charCount: number; wordCount: number; tokenCount: number; vocabSize: number }

// Measuring a text walks all four million letters of it a few times (about
// 90 ms for a Bible), and the bundled texts never change, so each is
// measured once. Settings, About, The KJV model asks for the KJV alone.
const statsCache = new Map<string, Promise<CorpusStats>>();
export function corpusStats(id: string): Promise<CorpusStats> {
  let p = statsCache.get(id);
  if (!p) {
    p = corpusText(id).then(({ text }) => ({
      sizeBytes: new TextEncoder().encode(text).length, charCount: text.length, wordCount: text.split(/\s+/).length,
      tokenCount: text.length, vocabSize: new Set(text).size,
    }));
    p.catch(() => statsCache.delete(id));
    statsCache.set(id, p);
  }
  return p;
}

export const bundledCorpus: Record<string, (args?: Record<string, unknown>) => Promise<unknown>> = {
  async corpus_list() {
    const { listTranslations } = await import("./bible");
    const goetia = { id: GOETIA_CORPUS, name: "The Goetia: the 72 spirits", language: "English", licence: "Public domain" };
    const sources = [...(await listTranslations()), goetia];
    return Promise.all(
      sources.map(async (m) => {
        const stats = await corpusStats(m.id).catch(() => null);
        if (!stats) return null;
        return { id: m.id, name: m.name, language: m.language, license: m.licence, verified: true, hasUrl: false, downloaded: true, ...stats };
      }),
    ).then((list) => list.filter(Boolean));
  },
  async corpus_status(args) {
    return { downloaded: true, ...(await corpusStats(String(args?.version ?? "kjv"))) };
  },
  async corpus_preview(args) {
    return (await corpusText(String(args?.version ?? "kjv"))).text.slice(0, 1600);
  },
  async corpus_alphabet(args) {
    const counts = new Map<string, number>();
    for (const c of (await corpusText(String(args?.version ?? "kjv"))).text) counts.set(c, (counts.get(c) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  },
};

// `pnpm dev` with ?demo in the URL: canned Lab answers, so its screens can be
// designed and checked in a browser. Never in a build.
const LAB_DEMO = import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).has("demo");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DEMO_KJV = { id: "kjv", name: "King James Version", language: "English", license: "Public domain", verified: true, hasUrl: true, downloaded: true, sizeBytes: 4_332_584, charCount: 4_332_584, wordCount: 821_496, tokenCount: 4_332_584, vocabSize: 74 };
/** Canned readings for ?demo, rough enough to watch the sigils move. */
async function demoJev(req: { task: string; input: unknown }): Promise<unknown> {
  await wait(110);
  const choice = (probabilities: Record<string, number>) => {
    const top = Object.entries(probabilities).sort((a, b) => b[1] - a[1])[0][0];
    return { choice: top, confidence: probabilities[top], probabilities };
  };
  if (req.task === "route") {
    const q = String((req.input as { query?: string }).query ?? "").toLowerCase();
    const p = { words: 0.4, theme: 0.25, story: 0.2, question: 0.15 };
    if (/^(who|what|why|how|is|does|can)\b|\?$/.test(q)) Object.assign(p, { words: 0.04, theme: 0.08, story: 0.04, question: 0.84 });
    else if (/\b(david|goliath|moses|prodigal|noah|jonah|ruth|esther|daniel)\b/.test(q)) Object.assign(p, { words: 0.05, theme: 0.04, story: 0.88, question: 0.03 });
    else if (/\b(about|feel|when|love|fear|anxious|grace|hope)\b/.test(q)) Object.assign(p, { words: 0.06, theme: 0.82, story: 0.02, question: 0.1 });
    return { answers: { intent: choice(p) } };
  }
  if (req.task === "verse") return { answers: { kind: choice({ teaching: 0.86, narrative: 0.06, prayer: 0.08 }) } };
  throw new Error("The demo only reads queries and verses.");
}

const labDemo: Record<string, (args?: Record<string, unknown>) => Promise<unknown>> = {
  corpus_list: async () => [DEMO_KJV, { id: "web", name: "World English Bible", language: "English", license: "Public domain", verified: true, hasUrl: true, downloaded: false }],
  corpus_status: async () => DEMO_KJV,
  lab_engines: async () => ({ axon: null, axonText: false }),
  corpus_alphabet: async () =>
    [..." etaohnsirdl\nufm,wycgb:pv1.k2AI3;L4ODTR56JG789S0B?HMEjWFz'NPCxqZYK!U()V-Q*"].map((c, i) => [c, Math.round(746_784 * 0.86 ** i)]),
  corpus_preview: async () => "The Old Testament of the King James Version of the Bible\nThe First Book of Moses: Called Genesis\n\n1:1 In the beginning God created the heaven and the earth.",
  lab_inspect: async (a) => {
    await wait(a?.mode === "surprise" ? 4000 : 600);
    if (a?.mode !== "surprise") throw new Error("The demo only scores verses.");
    const v = (ref: string, text: string, loss: number) => ({ ref, text, loss });
    const word = "And the word of the LORD came unto me, saying,";
    return {
      mean: 1.405,
      count: 31102,
      predictable: [...["Ezekiel 12:21", "Ezekiel 13:1", "Ezekiel 14:2", "Ezekiel 15:1"].map((r) => v(r, word, 0.33)), v("Exodus 13:1", "And the LORD spake unto Moses, saying,", 0.333), v("Exodus 14:1", "And the LORD spake unto Moses, saying,", 0.333)],
      surprising: [v("Revelation 21:20", "The fifth, sardonyx; the sixth, sardius; the seventh, chrysolyte; the eighth, beryl; the ninth, a topaz; the tenth, a chrysoprasus; the eleventh, a jacinth; the twelfth, an amethyst.", 3.168), v("Nehemiah 10:17", "Ater, Hizkijah, Azzur,", 2.809), v("1 Chronicles 1:25", "Eber, Peleg, Reu,", 2.742), v("Philemon 1:24", "Marcus, Aristarchus, Demas, Lucas, my fellowlabourers.", 2.732)],
    };
  },
};

export type LabRunRef = { selectedRun: string; checkpoint: string };
export type LabRun = {
  id: string;
  engine: "axon" | "python";
  ready?: boolean;
  corpus?: string | null;
  architecture?: { d_model: number; n_layers: number; n_heads: number; context_len: number };
  vocabulary?: number;
  epochs?: number[];
  split?: number | null;
  corpusHash?: string | null;
};
export type LabLens = {
  chars: string[];
  attention: number[][][][];
  lens: [string, number][][][];
  loss: (number | null)[];
  layers: number;
  heads: number;
  truncated?: boolean;
  omitted?: number;
};
export const lab = {
  engines: () => invoke<{ axon: string | null; axonText: boolean; axonInspect: boolean; axonGpu: boolean }>("lab_engines"),
  runs: () => invoke<LabRun[]>("lab_runs"),
  inspect: (ref: LabRunRef, text: string) => invoke<LabLens>("lab_inspect", { ...ref, mode: "lens", text }),
  exportCheckpoint: (ref: LabRunRef) => invoke<string>("lab_axon_export", { run: ref.selectedRun, checkpoint: ref.checkpoint }),
  importCheckpoint: (path: string) => invoke<string>("lab_axon_import", { path }),
  progress: (run?: string) => invoke<{ status: string; loss: number[]; run?: string }>("lab_axon_progress", { run }),
};

export function listen<T>(event: string, cb: EventCallback<T>): Promise<UnlistenFn> {
  if (IN_TAURI) return tauriListen<T>(event, cb);
  return Promise.resolve(() => {});
}

export type DropEvent = { type: "over" | "drop" | "leave" | "enter"; paths?: string[] };

/** Files dragged onto the window (Model import). No-op in a browser. */
export async function onFileDrop(cb: (e: DropEvent) => void): Promise<UnlistenFn> {
  if (!IN_TAURI) return () => {};
  const { getCurrentWebview } = await import("@tauri-apps/api/webview");
  return getCurrentWebview().onDragDropEvent((event) => {
    const p = event.payload as { type: DropEvent["type"]; paths?: string[] };
    cb({ type: p.type, paths: p.paths });
  });
}

// ── the macOS window chrome ──────────────────────────────────────────────

/**
 * Place the native traffic lights: `x` is the close button's left edge, `y`
 * the buttons' vertical centre, in points (src-tauri/src/traffic_lights.rs).
 * Tauri's `trafficLightPosition` is not used: it strands the buttons in
 * native fullscreen. No-op in a browser.
 */
export function placeTrafficLights(x: number, y: number): Promise<void> {
  if (!IN_TAURI) return Promise.resolve();
  return tauriInvoke("window_traffic_lights", { x, y });
}

/** Whether the window is in native fullscreen, and a way to hear it change (both resize it). */
export async function watchFullscreen(cb: (fullscreen: boolean) => void): Promise<UnlistenFn> {
  if (!IN_TAURI) return () => {};
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  const w = getCurrentWindow();
  const update = () => void w.isFullscreen().then(cb, () => {});
  update();
  return w.onResized(update);
}

/** Leave native fullscreen, if the window is in it. */
export async function leaveFullscreen(): Promise<void> {
  if (!IN_TAURI) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  const w = getCurrentWindow();
  if (await w.isFullscreen()) await w.setFullscreen(false);
}
