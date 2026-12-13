// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// A Goetia seal as a brass disc turning slowly in raking light, drawn as an
// engraving: three.js renders it a few dozen dots wide, and every frame goes
// through the same blue-noise dither as the rest of the art, in the page's
// ink (never the accent). The one moving 3D thing in the app, so it is kept
// cheap: about 20 frames a second, stopped when off screen, when the window
// is hidden, and when the system asks for less motion (one still frame).
// Loaded only with the cabinet's front room, so three.js is its own chunk.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { cn, useTheme } from "@nexis/design";
import { blueNoise, inkColor, loadImage, paint } from "./dither";
import { sealUrl, type Seal } from "@/lib/bestiary";

const FPS = 20;
const BLUE = 32; // blueNoise() is a 32 by 32 tile

/** The seal's lines cut into a brass face: a grey disc, the lines dark, a double rim. */
async function faceTexture(url: string): Promise<THREE.CanvasTexture> {
  const img = await loadImage(url);
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#ececec";
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
  ctx.fill();
  // The lines alone, from the seal's alpha.
  const ink = document.createElement("canvas");
  ink.width = img.naturalWidth;
  ink.height = img.naturalHeight;
  const ic = ink.getContext("2d")!;
  ic.drawImage(img, 0, 0);
  ic.globalCompositeOperation = "source-in";
  ic.fillStyle = "#000000";
  ic.fillRect(0, 0, ink.width, ink.height);
  const fit = (S * 0.78) / Math.max(ink.width, ink.height);
  const w = ink.width * fit, h = ink.height * fit;
  ctx.drawImage(ink, (S - w) / 2, (S - h) / 2, w, h);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = S * 0.012;
  for (const r of [0.47, 0.44]) {
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function TurningSeal({ seal, label, dot = 1.5, className, onFail }: { seal: Seal; label: string; dot?: number; className?: string; onFail?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const out = useRef<HTMLCanvasElement>(null);
  const dark = useTheme().resolvedMode === "dark";
  const [size, setSize] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize(Math.floor(Math.min(e.contentRect.width, e.contentRect.height))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = out.current;
    if (!canvas || size < 16) return;
    const n = Math.max(32, Math.floor(size / dot));
    canvas.width = canvas.height = n;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(n, n);
    const rgb = inkColor(canvas);
    const noise = blueNoise();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    } catch {
      onFail?.();
      return;
    }
    renderer.setPixelRatio(1);
    renderer.setSize(n, n, false);
    renderer.setClearColor(0x000000, 1);
    const read = document.createElement("canvas");
    read.width = read.height = n;
    const rc = read.getContext("2d", { willReadFrequently: true })!;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.set(0, 0, 4.6);
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(-2.5, 2.2, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 0.8);
    rim.position.set(3, -1, -2);
    scene.add(rim);

    const geo = new THREE.CylinderGeometry(1, 1, 0.12, 96, 1);
    geo.rotateX(Math.PI / 2);
    const edge = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.2, roughness: 0.5 });
    // Pale and only a little metallic: with no room to reflect, metal renders dark and the cuts are lost.
    const front = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.15, roughness: 0.55, bumpScale: 1.5 });
    const back = front.clone();
    const coin = new THREE.Mesh(geo, [edge, front, back]);
    scene.add(coin);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = true;
    let raf = 0;
    let last = 0;
    let gone = false;
    const t0 = performance.now();

    const draw = (t: number) => {
      // A full turn every 18 seconds, with a slow nod so the light moves over the cuts.
      coin.rotation.y = still ? 0.45 : (t / 18000) * Math.PI * 2;
      coin.rotation.x = still ? -0.2 : Math.sin(t / 5200) * 0.28;
      renderer.render(scene, camera);
      rc.drawImage(renderer.domElement, 0, 0);
      const px = rc.getImageData(0, 0, n, n).data;
      // Bright metal is dots of ink on paper by day, dots of light on black by night.
      const bits = new Uint8Array(n * n);
      for (let i = 0, y = 0; y < n; y++)
        for (let x = 0; x < n; x++, i++) {
          // A steep tone curve: the face reads as paper, the cuts as ink, little grey between.
          const lum = Math.min(255, Math.max(0, (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2] - 60) * 1.6));
          const lit = lum > noise[(y % BLUE) * BLUE + (x % BLUE)] * 255;
          bits[i] = lit === dark ? 0 : 1;
        }
      paint(ctx, image, bits, n, n, rgb, dark);
    };
    const loop = (now: number) => {
      raf = 0;
      if (gone || !shown || document.hidden) return;
      if (now - last >= 1000 / FPS) {
        last = now;
        draw(now - t0);
      }
      raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!still && !raf && shown && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      wake();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", wake);

    let faces: THREE.Texture[] = [];
    faceTexture(sealUrl(seal)).then(
      (tex) => {
        if (gone) return tex.dispose();
        // The back is the same seal seen through the metal, mirrored.
        const mirrored = tex.clone();
        mirrored.wrapS = THREE.RepeatWrapping;
        mirrored.repeat.x = -1;
        mirrored.needsUpdate = true;
        front.map = front.bumpMap = tex;
        back.map = back.bumpMap = mirrored;
        front.needsUpdate = back.needsUpdate = true;
        faces = [tex, mirrored];
        draw(still ? 0 : performance.now() - t0);
        wake();
      },
      () => onFail?.(),
    );

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      faces.forEach((t) => t.dispose());
      geo.dispose();
      edge.dispose();
      front.dispose();
      back.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
    // onFail is a callback for the parent's fallback, not a reason to rebuild the scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seal, size, dot, dark]);

  return (
    <div ref={box} className={cn("relative aspect-square", className)}>
      <canvas ref={out} role="img" aria-label={label} className="absolute inset-0 m-auto size-full text-foreground [image-rendering:pixelated]" style={{ maxWidth: size, maxHeight: size }} />
    </div>
  );
}
