// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// How a search box answers typing, drawn in 1-bit dots like the app's plates
// (the ordered Bayer matrix of src/art/dither.ts). One canvas laid inside a
// search box, under its text, in the scheme's accent (rubric red on Vellum,
// gilt on Nocturne). It draws only while something moves and is still
// otherwise. Haze is every search box's; ripple the small ones'.
//
//   bayer   a strip under the box that fills in, denser with each letter,
//           dissolving toward the right the way a plate's edge does
//   haze    a faint dithered tide behind the text that advances as you type
//   sparks  each letter throws a few dots off the caret that fall and dissolve
//   ripple  each letter sends a dotted ring out from the caret, thinning as it goes

import { useEffect, useRef } from "react";
import { cn } from "@nexis/design";
import { BAYER8 } from "@/art/dither";

export type SeekKind = "bayer" | "haze" | "sparks" | "ripple";

// The dots and the tide follow the box: a tall box (Home's, the palette's)
// takes coarser dots, a wide one more letters before its tide is full.
const cellFor = (h: number) => (h >= 44 ? 3 : 2); // CSS px per dot
const fullFor = (w: number) => Math.max(16, Math.min(48, Math.round(w / 14))); // letters to a full line
const threshold = (x: number, y: number) => (BAYER8[(y & 7) * 8 + (x & 7)]! + 0.5) / 64;

type Spark = { x: number; y: number; vx: number; vy: number; born: number };
type Ring = { x: number; y: number; born: number };

/** `over`: laid over a box whose own ground would hide it (a kit GlassField), kept faint. */
export function Seek({ kind, over = false }: { kind: SeekKind; over?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const input = host?.querySelector("input");
    if (!canvas || !host || !input) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return; // no canvas here (tests, or a locked-down webview): the box just takes text
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = document.createElement("canvas").getContext("2d");
    let w = 0, h = 0, cols = 0, rows = 0, ink = "currentColor";
    let CELL = 2, FULL = 28;
    let focused = document.activeElement === input;
    let shown = 0; // the line or tide as drawn, easing toward its target
    let sparks: Spark[] = [];
    let rings: Ring[] = [];
    let frame = 0;

    const size = () => {
      const dpr = window.devicePixelRatio || 1;
      w = host.clientWidth;
      h = host.clientHeight;
      CELL = cellFor(h);
      FULL = fullFor(w);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
      ink = getComputedStyle(canvas).color;
      kick();
    };
    const target = () => (input.value ? Math.max(0.08, Math.min(1, input.value.length / FULL)) : focused ? 0.06 : 0);
    const caret = () => {
      const style = getComputedStyle(input);
      const upTo = input.value.slice(0, input.selectionStart ?? input.value.length);
      let width = upTo.length * 7;
      if (measure) {
        measure.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        width = measure.measureText(upTo).width;
      }
      return { x: Math.min(w - 4, input.offsetLeft + width - input.scrollLeft), y: h / 2 };
    };

    const draw = (now: number) => {
      frame = 0;
      const goal = target();
      shown += still ? goal - shown : (goal - shown) * 0.18;
      if (Math.abs(goal - shown) < 0.002) shown = goal;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ink;
      let moving = shown !== goal;

      if (kind === "bayer" && shown > 0) {
        // Three rows of dots along the foot, dense at the left and breaking up toward the right.
        const left = Math.floor(12 / CELL), span = cols - left * 2;
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < span; i++) {
            const tone = shown * 1.35 - (i / span) * 0.9 - j * 0.12;
            if (threshold(i, j) < tone) ctx.fillRect((left + i) * CELL, h - 5 - (2 - j) * CELL, CELL - 0.5, CELL - 0.5);
          }
      }

      if (kind === "haze" && shown > 0) {
        // A tide from the left, kept faint: words sit on it (8% at most under text).
        ctx.globalAlpha = 0.3;
        // It gathers on the line of text and thins toward the box's top and foot,
        // more so the taller the box.
        const spread = Math.min(0.85, Math.max(0.35, (h - 24) / 40));
        for (let j = 0; j < rows; j++) {
          const off = Math.abs((j + 0.5) * CELL - h / 2) / (h / 2);
          // Taken away, not scaled: the matrix's lowest thresholds would pass any tone left.
          const thin = spread * off * off * 0.16;
          for (let i = 0; i < cols; i++) {
            const tone = (shown * 1.2 - i / cols) * 0.35 - thin;
            if (tone > 0 && threshold(i, j) < tone) ctx.fillRect(i * CELL, j * CELL, CELL - 0.5, CELL - 0.5);
          }
        }
        ctx.globalAlpha = 1;
      }

      if (kind === "sparks") {
        sparks = sparks.filter((s) => now - s.born < 650);
        for (const s of sparks) {
          const t = (now - s.born) / 1000;
          const life = 1 - (now - s.born) / 650;
          const x = s.x + s.vx * t, y = s.y + s.vy * t + 260 * t * t;
          const gx = Math.round(x / CELL), gy = Math.round(y / CELL);
          // Dissolves as a plate's edge does: a dot shows while its threshold is under its life.
          if (threshold(gx, gy) < life) ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
        }
        moving ||= sparks.length > 0;
      }

      if (kind === "ripple") {
        rings = rings.filter((r) => now - r.born < 700);
        for (const r of rings) {
          const t = (now - r.born) / 700;
          const radius = 4 + t * 90;
          for (let j = 0; j < rows; j++)
            for (let i = 0; i < cols; i++) {
              const d = Math.hypot(i * CELL - r.x, (j * CELL - r.y) * 1.6);
              const band = 1 - Math.abs(d - radius) / 5;
              if (band > 0 && threshold(i, j) < band * (1 - t)) ctx.fillRect(i * CELL, j * CELL, CELL - 0.5, CELL - 0.5);
            }
        }
        moving ||= rings.length > 0;
      }

      if (moving) kick();
    };
    function kick() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    const typed = () => {
      if (!still) {
        const now = performance.now();
        const at = caret();
        if (kind === "sparks")
          for (let k = 0; k < 7; k++) sparks.push({ ...at, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 110, born: now });
        if (kind === "ripple") rings.push({ ...at, born: now });
      }
      kick();
    };
    const focus = () => {
      focused = true;
      kick();
    };
    const blur = () => {
      focused = false;
      kick();
    };

    size();
    const observer = new ResizeObserver(size);
    observer.observe(host);
    input.addEventListener("input", typed);
    input.addEventListener("focus", focus);
    input.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      input.removeEventListener("input", typed);
      input.removeEventListener("focus", focus);
      input.removeEventListener("blur", blur);
    };
  }, [kind]);

  return <canvas ref={ref} aria-hidden data-seek={kind} className={cn("pointer-events-none absolute inset-0 size-full rounded-[inherit] text-brand", over ? "z-10 opacity-60" : "-z-10")} />;
}
