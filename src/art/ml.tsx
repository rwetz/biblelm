// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Small pieces the machine's drawings share: a grid of ink amounts dithered into
// the page's dots (a chart drawn as the art is), a verse's 384 numbers as an
// engraved barcode, the cloud of verses as a three.js scene, and a verse as
// a card. Charts are ink on paper in both themes: dark mode draws the dots in
// light ink, it does not invert what they mean.

import { useEffect, useRef } from "react";
import { cn } from "@nexis/design";
import { dither, inkColor, paint, type DitherAlgo } from "@/art/dither";
import type { GLWorld, Three } from "./DitherGL";

/** Draw `ink(w, h)` (0 paper .. 1 ink, row by row) as dots, `dot` CSS pixels each, at the box's size. */
export function InkCanvas({ ink, dot = 2, algo = "atkinson", className, label, deps = [] }: { ink: (w: number, h: number) => Float32Array | null; dot?: number; algo?: DitherAlgo; className?: string; label?: string; deps?: unknown[] }) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef(ink);
  inkRef.current = ink;
  useEffect(() => {
    const el = box.current;
    const c = cv.current;
    if (!el || !c) return;
    const draw = () => {
      const w = Math.max(8, Math.floor(el.clientWidth / dot));
      const h = Math.max(8, Math.floor(el.clientHeight / dot));
      const a = inkRef.current(w, h);
      if (!a) return;
      c.width = w;
      c.height = h;
      const g = new Float32Array(w * h);
      for (let i = 0; i < g.length; i++) g[i] = 255 * (1 - Math.max(0, Math.min(1, a[i])));
      const ctx = c.getContext("2d")!;
      paint(ctx, ctx.createImageData(w, h), dither(g, w, h, algo), w, h, inkColor(c), false);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dot, algo, ...deps]);
  return (
    <div ref={box} className={cn("relative", className)}>
      <canvas ref={cv} role={label ? "img" : undefined} aria-label={label} aria-hidden={!label} className="absolute inset-0 size-full text-foreground [image-rendering:pixelated]" />
    </div>
  );
}

/**
 * A vector's 384 numbers as an engraved band: 32 across, 12 down, each a
 * square as dark as its number is high. The numbers themselves are never
 * printed; their pattern is the point.
 */
export function Barcode({ vector, className, label, cols = 32 }: { vector: Float32Array | null; className?: string; label?: string; cols?: number }) {
  const n = vector?.length ?? 384;
  const rows = Math.ceil(n / cols);
  let max = 0;
  if (vector) for (const x of vector) max = Math.max(max, Math.abs(x));
  return (
    <svg viewBox={`0 0 ${cols * 10} ${rows * 10}`} preserveAspectRatio="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label} className={cn("block", className)}>
      {Array.from({ length: n }, (_, i) => {
        const v = vector ? vector[i] / (max || 1) : 0;
        return <rect key={i} x={(i % cols) * 10 + 1} y={Math.floor(i / cols) * 10 + 1} width={8} height={8} rx={1} className="fill-foreground" opacity={vector ? 0.06 + 0.9 * ((v + 1) / 2) ** 2 : 0.05} />;
      })}
    </svg>
  );
}

/** A verse: its reference in small capitals, its words in the reading face. */
export function VerseCard({ label, text, className, children }: { label: string; text: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("space-y-1", className)}>
      <p className="font-garamond text-xs uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="font-garamond text-base leading-snug">{text}</p>
      {children}
    </div>
  );
}

/** How clearly the n-th of a ranked list is set: the first full ink, the last a third. Rank as clarity, never a number. */
/** How clear the n-th nearest of `n` is drawn: the farthest still easy to read. */
export const clarity = (i: number, n: number) => 1 - (0.4 * i) / Math.max(1, n - 1);

/**
 * The verses as a cloud of points, white on black (the dither makes them
 * ink), each at its place in the space of meaning. `mask` leaves verses out.
 */
export function cloudWorld(T: Three, proj: Float32Array, dims: number, mask?: Uint8Array, { size = 0.014, opacity = 0.5, z = 3.1 } = {}): GLWorld & { points: number[] } {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 50);
  camera.position.set(0, 0, z);
  const root = new T.Group();
  scene.add(root);
  const points: number[] = [];
  const pos: number[] = [];
  const n = proj.length / dims;
  for (let i = 0; i < n; i++) {
    if (mask && !mask[i]) continue;
    points.push(i);
    pos.push(proj[i * dims], proj[i * dims + 1], dims > 2 ? proj[i * dims + 2] : 0);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const mat = new T.PointsMaterial({ color: 0xffffff, size, sizeAttenuation: true, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false });
  root.add(new T.Points(geo, mat));
  return { scene, camera, root, points };
}

/** The point nearest the pointer, within `r` CSS pixels, among `ids` placed by `at`. */
export function pick(ids: readonly number[], at: (i: number) => [number, number, number], toScreen: (x: number, y: number, z: number) => [number, number] | null, px: number, py: number, r = 8): number | null {
  let best: number | null = null;
  let bd = r * r;
  for (const i of ids) {
    const p = at(i);
    const s = toScreen(p[0], p[1], p[2]);
    if (!s) continue;
    const d = (s[0] - px) ** 2 + (s[1] - py) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/** A small ring and a reference beside it, for marks over a drawing. */
export function mark(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string, r = 3.5, text?: string, ink?: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  if (text) {
    ctx.font = "italic 13px 'EB Garamond Variable', 'EB Garamond', serif";
    ctx.fillStyle = ink ?? colour;
    ctx.fillText(text, x + r + 4, y + 4);
  }
}
