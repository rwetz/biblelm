// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Render timing, printed in the terminal that runs `pnpm dev` (and so
// `pnpm tauri dev`): one line a second while it is on. Dev builds only; turn
// it on from the palette ("Print render timing in the terminal") or with
// localStorage["biblelm:perf"] = "1". The Vite plugin `perfLog` in
// vite.config.ts receives the lines.
//
// What a line holds:
// - frames: rate and the slow ones, timed only for a second after you scroll,
//   click or type, so measuring does not itself keep the page redrawing
//   (an idle page draws nothing, and glass costs nothing then);
// - slow frames (over 50 ms, the browser's own record): how long they took
//   and how much of that was script, and style and layout;
// - React: commits and the time spent rendering;
// - glass: bending surfaces and their area in device pixels, and any
//   animation that never ends (it keeps the page, and every bend, redrawing).

import type { ProfilerOnRenderCallback } from "react";
import { useStudy } from "@/store/study";

const KEY = "biblelm:perf";
const ENDPOINT = "/__perf";

type Sample = {
  frames: number[];
  slow: { duration: number; script: number; layout: number }[];
  /** Script time behind slow frames, by who ran it. */
  culprits: Map<string, number>;
  commits: number;
  renderMs: number;
  renderMax: number;
  /** The page's own slowest render, inside the app's. */
  pageMax: number;
  page: string;
};

const fresh = (): Sample => ({ frames: [], slow: [], culprits: new Map(), commits: 0, renderMs: 0, renderMax: 0, pageMax: 0, page: "" });

let on = false;
let sample = fresh();
let stop: (() => void) | null = null;

export const perfAvailable = import.meta.env.DEV;
export const perfOn = () => on;

/**
 * React's Profiler callback. The whole app is one Profiler ("app", in
 * main.tsx), which gives the totals; the page inside it is another (its
 * page's name, in App.tsx), which says whether the page or the shell
 * rendered slowest.
 */
export const perfRender: ProfilerOnRenderCallback = (id, _phase, actual) => {
  if (!on) return;
  if (id === "app") {
    sample.commits++;
    sample.renderMs += actual;
    sample.renderMax = Math.max(sample.renderMax, actual);
  } else if (actual > sample.pageMax) {
    sample.pageMax = actual;
    sample.page = id;
  }
};

function start() {
  const cleanups: (() => void)[] = [];

  // Frames, only while something is happening.
  let until = 0;
  let raf = 0;
  let last = 0;
  const tick = (t: number) => {
    if (last) sample.frames.push(t - last);
    last = t;
    raf = performance.now() < until ? requestAnimationFrame(tick) : ((last = 0), 0);
  };
  const active = () => {
    until = performance.now() + 1000;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  for (const type of ["wheel", "scroll", "pointermove", "pointerdown", "keydown"] as const) {
    window.addEventListener(type, active, { capture: true, passive: true });
    cleanups.push(() => window.removeEventListener(type, active, { capture: true }));
  }
  cleanups.push(() => cancelAnimationFrame(raf));

  // Slow frames (over 50 ms), from the browser's own record: script, and
  // style and layout. It cannot see the GPU drawing glass; that shows only as
  // a low frame rate with no slow frames to explain it.
  type Script = { duration: number; invoker?: string; sourceFunctionName?: string; sourceURL?: string; sourceCharPosition?: number };
  type Loaf = PerformanceEntry & { styleAndLayoutStart: number; scripts: Script[] };
  // "Dither.tsx:paint (ResizeObserver)": the file, the function, and what called it.
  const nameOf = (s: Script) => {
    const file = (s.sourceURL ?? "").split("?")[0]!.split("/").pop() || "?";
    return `${file}:${s.sourceFunctionName || "anonymous"} (${s.invoker ?? "?"})`;
  };
  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const e = entry as Loaf;
        const end = e.startTime + e.duration;
        for (const script of e.scripts) {
          const name = nameOf(script);
          sample.culprits.set(name, (sample.culprits.get(name) ?? 0) + script.duration);
        }
        sample.slow.push({
          duration: e.duration,
          script: e.scripts.reduce((sum, s) => sum + s.duration, 0),
          layout: e.styleAndLayoutStart ? end - e.styleAndLayoutStart : 0,
        });
      }
    });
    observer.observe({ type: "long-animation-frame", buffered: false });
    cleanups.push(() => observer.disconnect());
  } catch {
    // An engine without long-animation-frame: frames and React still print.
  }

  const timer = window.setInterval(() => {
    const s = sample;
    sample = fresh();
    const frames = [...s.frames].sort((a, b) => a - b);
    const glass = [...document.querySelectorAll<HTMLElement>("[data-liquid=bend]")];
    const dpr = window.devicePixelRatio || 1;
    const area = glass.reduce((sum, el) => sum + el.offsetWidth * el.offsetHeight * dpr * dpr, 0);
    const endless = document
      .getAnimations()
      .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity)
      .map((a) => {
        const target = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
        return (a as CSSAnimation).animationName || target?.dataset.slot || target?.className.toString().split(" ")[0] || "?";
      });
    const line = {
      page: useStudy.getState().page,
      dpr,
      frames: frames.length,
      fps: frames.length ? Math.round(1000 / (frames.reduce((a, b) => a + b, 0) / frames.length)) : null,
      p95: frames.length ? +frames[Math.floor(frames.length * 0.95)]!.toFixed(1) : null,
      worst: frames.length ? +frames.at(-1)!.toFixed(1) : null,
      slow: s.slow.length,
      slowMs: Math.round(s.slow.reduce((a, f) => a + f.duration, 0)),
      slowScript: Math.round(s.slow.reduce((a, f) => a + f.script, 0)),
      slowLayout: Math.round(s.slow.reduce((a, f) => a + f.layout, 0)),
      commits: s.commits,
      renderMs: +s.renderMs.toFixed(1),
      renderMax: +s.renderMax.toFixed(1),
      // Most of the slowest render in the page: the page; otherwise the shell round it.
      slowest: s.renderMax && s.pageMax >= s.renderMax * 0.5 ? s.page : "shell",
      bends: glass.length,
      bendKpx: Math.round(area / 1000),
      endless: [...new Set(endless)],
      // The three scripts that took longest in slow frames this second.
      culprits: [...s.culprits].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, ms]) => `${Math.round(ms)}ms ${name}`),
    };
    // Nothing happened: nothing to print.
    if (!line.frames && !line.slow && !line.commits) return;
    void fetch(ENDPOINT, { method: "POST", body: JSON.stringify(line), keepalive: true }).catch(() => {});
  }, 1000);
  cleanups.push(() => clearInterval(timer));

  stop = () => cleanups.forEach((c) => c());
}

/** Turns the timing on or off, and remembers it across reloads. */
export function setPerf(next: boolean) {
  if (!perfAvailable || next === on) return;
  on = next;
  localStorage.setItem(KEY, next ? "1" : "0");
  sample = fresh();
  if (next) start();
  else {
    stop?.();
    stop = null;
  }
  void fetch(ENDPOINT, { method: "POST", body: JSON.stringify({ note: next ? "render timing on" : "render timing off" }) }).catch(() => {});
}

if (perfAvailable && typeof localStorage !== "undefined") {
  if (localStorage.getItem(KEY) === "1") setPerf(true);
  // The dev server can turn it on too (a flag file beside it), so a running
  // app can be timed without touching it. Only ever turns it on.
  window.setInterval(() => {
    if (on) return;
    fetch(ENDPOINT)
      .then((r) => (r.ok ? r.json() : null))
      .then((state: { on?: boolean } | null) => state?.on && setPerf(true))
      .catch(() => {});
  }, 3000);
}
