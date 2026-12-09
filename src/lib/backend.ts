// The one door to the Rust backend. Everything that needs the desktop app
// (durable notes on disk, Jev) goes through here, and each call has a
// browser fallback so `pnpm dev` runs the whole study app without Tauri:
// notes live in localStorage.
//
// Changing a Rust command's argument or return shape means changing its type
// here and its mock in the same commit (AGENTS.md).

import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import { listen as tauriListen, type EventCallback, type UnlistenFn } from "@tauri-apps/api/event";
import { platform } from "@tauri-apps/plugin-os";
import { IN_TAURI } from "@nexis/design";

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
  if (!IN_TAURI && DEMO) return demoJev(req);
  if (!IN_TAURI) throw new Error("Jev runs from the desktop app with your TypeSafe key.");
  return tauriInvoke("jev", req);
}

async function jevAvailable(): Promise<boolean> {
  return IN_TAURI ? tauriInvoke<boolean>("jev_available") : DEMO;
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

// `pnpm dev` with ?demo in the URL: canned Jev readings, so its sigils can be
// designed and checked in a browser. Never in a build.
const DEMO = import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).has("demo");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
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

export function listen<T>(event: string, cb: EventCallback<T>): Promise<UnlistenFn> {
  if (IN_TAURI) return tauriListen<T>(event, cb);
  return Promise.resolve(() => {});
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
