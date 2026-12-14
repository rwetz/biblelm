// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A three.js scene drawn as the app's art is: rendered a few hundred dots
// wide, every frame put through blue-noise dither in the page's ink, as the
// turning seal is (src/art/TurningSeal.tsx). Over it a second canvas, crisp,
// for what the reader picked (the accent, for marks, never for the art).
// Drag turns it, the wheel brings it nearer; it turns slowly by itself unless
// the system asks for less motion; it stops off screen. three.js is loaded
// only when one is shown. Shared by the Lab's rooms, Home and Settings.

import { useEffect, useRef, useState } from "react";
import type * as THREE_NS from "three";
import { cn, useTheme } from "@nexis/design";
import { blueNoise, inkColor, paint } from "@/art/dither";

export type Three = typeof THREE_NS;

export interface GLWorld {
  scene: THREE_NS.Scene;
  camera: THREE_NS.PerspectiveCamera;
  /** What dragging turns. */
  root: THREE_NS.Object3D;
  tick?: (t: number) => void;
  dispose?: () => void;
}

/** Where a point of the scene falls on the drawn canvas, in CSS pixels, or null behind the camera. */
export type ToScreen = (x: number, y: number, z: number) => [number, number] | null;

const BLUE = 32;

export function DitherGL({
  build,
  overlay,
  onHover,
  onClick,
  label,
  className,
  dot = 2,
  spin = 0.04,
  gain = 1.6,
  lift = 0,
  fps = 24,
  deps = [],
}: {
  build: (T: Three) => GLWorld;
  /** Drawn every frame over the dots, crisp: marks for what is picked. */
  overlay?: (ctx: CanvasRenderingContext2D, toScreen: ToScreen, w: number, h: number, accent: string, ink: string) => void;
  onHover?: (x: number, y: number, toScreen: ToScreen) => void;
  onClick?: (x: number, y: number, toScreen: ToScreen) => void;
  label: string;
  className?: string;
  /** CSS pixels per dot. */
  dot?: number;
  /** Turns a second, in radians, when left alone. */
  spin?: number;
  /** Tone: how bright a lit pixel counts (higher, more ink). */
  gain?: number;
  /** Subtracted before the gain, so faint haze stays paper. */
  lift?: number;
  fps?: number;
  deps?: unknown[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const out = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const dark = useTheme().resolvedMode === "dark";
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const toScreen = useRef<ToScreen>(() => null);
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize([Math.floor(e.contentRect.width), Math.floor(e.contentRect.height)]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = out.current;
    const oc = over.current;
    const [W, H] = size;
    if (!canvas || !oc || W < 16 || H < 16) return;
    let gone = false;
    let cleanup = () => {};
    import("three").then((T) => {
      if (gone) return;
      const w = Math.max(32, Math.floor(W / dot));
      const h = Math.max(32, Math.floor(H / dot));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      const image = ctx.createImageData(w, h);
      const rgb = inkColor(canvas);
      const noise = blueNoise();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      oc.width = W * dpr;
      oc.height = H * dpr;
      const octx = oc.getContext("2d")!;
      octx.scale(dpr, dpr);
      const accent = getComputedStyle(oc).getPropertyValue("--brand").trim() || getComputedStyle(oc).color;
      const ink = getComputedStyle(oc).color;

      let renderer: THREE_NS.WebGLRenderer;
      try {
        renderer = new T.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      renderer.setClearColor(0x000000, 1);
      const read = document.createElement("canvas");
      read.width = w;
      read.height = h;
      const rc = read.getContext("2d", { willReadFrequently: true })!;

      const world = build(T);
      world.camera.aspect = w / h;
      world.camera.updateProjectionMatrix();
      const v = new T.Vector3();
      toScreen.current = (x, y, z) => {
        v.set(x, y, z).applyMatrix4(world.root.matrixWorld).project(world.camera);
        if (v.z > 1) return null;
        return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
      };

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let yaw = 0;
      let pitch = 0.25;
      let zoom = 1;
      const baseZ = world.camera.position.z;
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let idleSince = 0;

      const draw = (t: number) => {
        world.root.rotation.set(pitch, yaw, 0);
        world.camera.position.z = baseZ / zoom;
        world.root.updateMatrixWorld();
        world.tick?.(t);
        renderer.render(world.scene, world.camera);
        rc.drawImage(renderer.domElement, 0, 0);
        const px = rc.getImageData(0, 0, w, h).data;
        const bits = new Uint8Array(w * h);
        for (let i = 0, y = 0; y < h; y++)
          for (let x = 0; x < w; x++, i++) {
            const lum = Math.min(255, Math.max(0, (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2] - lift) * gain));
            const lit = lum > noise[(y % BLUE) * BLUE + (x % BLUE)] * 255;
            bits[i] = lit === dark ? 0 : 1;
          }
        paint(ctx, image, bits, w, h, rgb, dark);
        octx.clearRect(0, 0, W, H);
        overlayRef.current?.(octx, toScreen.current, W, H, accent, ink);
      };

      let shown = true;
      let raf = 0;
      let last = 0;
      const t0 = performance.now();
      const loop = (now: number) => {
        raf = 0;
        if (gone || !shown || document.hidden) return;
        if (now - last >= 1000 / fps) {
          const dt = last ? (now - last) / 1000 : 0;
          last = now;
          if (!still && !dragging && now - idleSince > 1200) yaw += spin * dt;
          draw(now - t0);
        }
        raf = requestAnimationFrame(loop);
      };
      const wake = () => {
        if (!raf && shown && !document.hidden) raf = requestAnimationFrame(loop);
      };
      const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => {
        shown = e.isIntersecting;
        wake();
      });
      io?.observe(canvas);
      document.addEventListener("visibilitychange", wake);

      const local = (e: PointerEvent | MouseEvent) => {
        const r = oc.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top] as const;
      };
      let moved = 0;
      const down = (e: PointerEvent) => {
        dragging = true;
        moved = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        oc.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (dragging) {
          moved += Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY);
          yaw += (e.clientX - lastX) * 0.008;
          pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - lastY) * 0.008));
          lastX = e.clientX;
          lastY = e.clientY;
          idleSince = performance.now();
          wake();
        } else onHover?.(...local(e), toScreen.current);
      };
      const up = (e: PointerEvent) => {
        dragging = false;
        idleSince = performance.now();
        if (moved < 4) onClick?.(...local(e), toScreen.current);
      };
      const wheel = (e: WheelEvent) => {
        e.preventDefault();
        zoom = Math.max(0.6, Math.min(6, zoom * Math.exp(-e.deltaY * 0.0012)));
        idleSince = performance.now();
        wake();
      };
      oc.addEventListener("pointerdown", down);
      oc.addEventListener("pointermove", move);
      oc.addEventListener("pointerup", up);
      oc.addEventListener("wheel", wheel, { passive: false });
      draw(0);
      wake();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io?.disconnect();
        document.removeEventListener("visibilitychange", wake);
        oc.removeEventListener("pointerdown", down);
        oc.removeEventListener("pointermove", move);
        oc.removeEventListener("pointerup", up);
        oc.removeEventListener("wheel", wheel);
        world.dispose?.();
        world.scene.traverse((o) => {
          const m = o as THREE_NS.Mesh;
          m.geometry?.dispose();
          const mat = m.material as THREE_NS.Material | THREE_NS.Material[] | undefined;
          (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
        });
        renderer.dispose();
        renderer.forceContextLoss();
      };
    });
    return () => {
      gone = true;
      cleanup();
    };
    // `build` is rebuilt by its owner on every render; `deps` says when the scene really changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, dot, dark, gain, lift, spin, fps, ...deps]);

  return (
    <div ref={box} className={cn("relative", className)}>
      {failed ? (
        <p className="grid size-full place-items-center font-garamond italic text-muted-foreground">This computer cannot draw it.</p>
      ) : (
        <>
          <canvas ref={out} role="img" aria-label={label} className="absolute inset-0 size-full text-foreground [image-rendering:pixelated]" />
          <canvas ref={over} aria-hidden className="absolute inset-0 size-full cursor-grab touch-none text-foreground active:cursor-grabbing" />
        </>
      )}
    </div>
  );
}
