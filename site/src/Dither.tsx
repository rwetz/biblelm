// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A plate in one-bit dots at exactly its drawn size, with the app's own engine
// (src/art/dither.ts). It resolves dot by dot in Bayer order the first time it
// scrolls into view, and redraws in the theme's ink.

import { useEffect, useRef, useState } from "react";
import { BAYER8, dither, fadeEdges, inkColor, loadImage, paint, toneGrid, type DitherAlgo, type Edges } from "@/art/dither";

/**
 * A picture in its own colours through the 8 by 8 Bayer screen: each channel
 * ordered-dithered to a few levels, so a painting reads as coloured dots the
 * way an engraving reads as ink ones. Cropped like toneGrid (cover, at focus).
 */
function colourDots(img: HTMLImageElement, w: number, h: number, focusX: number, focusY: number, levels = 4): Uint8ClampedArray {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale, sh = h / scale;
  const sx = (img.naturalWidth - sw) * (focusX / 100), sy = (img.naturalHeight - sh) * (focusY / 100);
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const k = levels - 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const th = (BAYER8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
      for (let c = 0; c < 3; c++) {
        const v = (px[o + c] / 255) * k;
        const lo = Math.floor(v);
        px[o + c] = (Math.min(k, lo + (v - lo > th ? 1 : 0)) / k) * 255;
      }
    }
  return px;
}

/** Shows the colour dots whose screen value is under t, so they arrive in the Bayer order. */
function paintColour(ctx: CanvasRenderingContext2D, out: ImageData, dots: Uint8ClampedArray, w: number, h: number, t = 1) {
  const d = out.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      d[o] = dots[o];
      d[o + 1] = dots[o + 1];
      d[o + 2] = dots[o + 2];
      d[o + 3] = BAYER8[(y & 7) * 8 + (x & 7)] / 64 < t ? 255 : 0;
    }
  ctx.putImageData(out, 0, 0);
}
import { useStill, useTheme } from "./theme";

export function Dither({
  src,
  algo = "atkinson",
  dot = 2,
  focusX = 50,
  focusY = 40,
  edges,
  lit,
  colour = false,
  label,
  className = "",
}: {
  src: string;
  algo?: DitherAlgo;
  /** CSS pixels per dot, rounded to whole device pixels so dots stay square. */
  dot?: number;
  focusX?: number;
  focusY?: number;
  /** Sides that thin out into the page, as a fraction of the size. */
  edges?: Edges;
  /**
   * Draw the light dots (on a dark surface) instead of the dark ones, so light
   * stays light. Follows the theme unless the surface says otherwise.
   */
  lit?: boolean;
  /** A painting: dots in its own colours instead of the ink. */
  colour?: boolean;
  label?: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const still = useStill();
  const light = lit ?? theme === "dark";
  const [size, setSize] = useState<[number, number] | null>(null);
  const [seen, setSeen] = useState(false);
  const shown = useRef(false);
  const edgeKey = JSON.stringify(edges ?? null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let timer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => setSize([el.clientWidth, el.clientHeight]), shown.current ? 140 : 0);
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    if (!seen || !size || !cv || size[0] < 2 || size[1] < 2) return;
    let cancelled = false;
    let raf = 0;
    loadImage(src)
      .then((img) => {
        if (cancelled) return;
        const dpr = window.devicePixelRatio || 1;
        const cssDot = Math.max(1, Math.round(dot * dpr)) / dpr;
        const w = Math.ceil(size[0] / cssDot), h = Math.ceil(size[1] / cssDot);
        cv.width = w;
        cv.height = h;
        cv.style.width = `${w * cssDot}px`;
        cv.style.height = `${h * cssDot}px`;
        const ctx = cv.getContext("2d")!;
        const out = ctx.createImageData(w, h);
        if (colour) {
          const dots = colourDots(img, w, h, focusX, focusY);
          if (still || shown.current) return paintColour(ctx, out, dots, w, h);
          shown.current = true;
          const t0 = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, (now - t0) / 1400);
            paintColour(ctx, out, dots, w, h, 1 - (1 - t) ** 3);
            if (t < 1 && !cancelled) raf = requestAnimationFrame(step);
          };
          raf = requestAnimationFrame(step);
          return;
        }
        const tone = toneGrid(img, w, h, focusX, focusY);
        if (edges) fadeEdges(tone, w, h, edges, light ? 0 : 255);
        const bits = dither(tone, w, h, algo);
        const rgb = inkColor(cv);
        if (still || shown.current) return paint(ctx, out, bits, w, h, rgb, light);
        shown.current = true;
        const t0 = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / 1400);
          paint(ctx, out, bits, w, h, rgb, light, 1 - (1 - t) ** 3);
          if (t < 1 && !cancelled) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
    // edgeKey stands for edges.
  }, [seen, size, src, algo, dot, focusX, focusY, edgeKey, light, theme, still, colour]);

  return (
    // Positioned by the caller (absolute fills a section), else relative.
    <div ref={box} className={`overflow-hidden ${/\b(absolute|fixed)\b/.test(className) ? "" : "relative"} ${className}`}>
      <canvas
        ref={canvas}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        className="absolute left-0 top-0"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
}
