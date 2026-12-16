// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The app's mark made solid: one flat ribbon drawn round the {7/2} star, as
// the woven heptagram is. Each stretch rises then dips between its points, so
// it goes over the first band it crosses and under the next. The ribbon has
// bright edges and a dotted middle, and a black margin either side that the
// post pass leaves empty: where one band passes over another it cuts the gap
// the drawn mark has. three.js draws it a few dozen dots across into a render target and a
// shader prints that through an 8 by 8 Bayer screen in the accent, so it is
// the same ordered dot as the rest of the page. It turns slowly and turns
// further as the page scrolls. Stopped off screen; one still frame when motion
// is reduced. three.js loads only when the star is first near the view.

import { useEffect, useRef } from "react";
import { useStill, useTheme } from "./theme";

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tScene;
uniform vec3 uInk;
varying vec2 vUv;
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
void main() {
  vec4 c = texture2D(tScene, vUv);
  if (c.a < 0.5) discard;
  float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  // The black margin round each band: the gap where one band crosses another.
  if (lum < 0.006) discard;
  // Edges are tagged half-green: printed near solid, as the drawn mark's are.
  if (c.g < c.r * 0.75) {
    if (0.86 + 0.14 * smoothstep(0.0, 0.5, c.r) < bayer8(gl_FragCoord.xy)) discard;
    gl_FragColor = vec4(uInk, 1.0);
    return;
  }
  // Never quite empty inside the shape, so the shadowed side still reads.
  lum = 0.1 + 0.9 * smoothstep(0.0, 1.1, lum);
  if (lum < bayer8(gl_FragCoord.xy)) discard;
  gl_FragColor = vec4(uInk, 1.0);
}
`;

type Three = typeof import("three");

/**
 * The woven ribbon as one mesh. Across its width: margin, edge, middle, edge,
 * margin, each a flat-coloured strip. Edge and middle are a closed slab with
 * walls; the margins are thin sheets at the slab's centre, black, seen from
 * either side.
 */
function ribbon(THREE: Three) {
  const R = 1, W = 0.22, EDGE = 0.036, GAP = 0.045, T = 0.045, RISE = 0.1, N = 40;
  const vx = Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
    return [R * Math.cos(a), R * Math.sin(a)] as const;
  });
  // The path visits every second point: 0, 2, 4, 6, 1, 3, 5.
  const pts: { x: number; y: number; z: number; mx: number; my: number }[] = [];
  for (let e = 0; e < 7; e++) {
    const [ax, ay] = vx[(e * 2) % 7], [bx, by] = vx[(e * 2 + 2) % 7];
    for (let s = 0; s < N; s++) {
      const t = s / N;
      // Over at the first crossing (t near .3), under at the second (near .7).
      pts.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: RISE * Math.sin(2 * Math.PI * t), mx: 0, my: 0 });
    }
  }
  // Offset direction at each point, mitred at the star's points.
  const L = pts.length;
  const normal = (a: (typeof pts)[0], b: (typeof pts)[0]) => {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    return [-dy / d, dx / d];
  };
  for (let i = 0; i < L; i++) {
    const [n1x, n1y] = normal(pts[(i - 1 + L) % L], pts[i]);
    const [n2x, n2y] = normal(pts[i], pts[(i + 1) % L]);
    let mx = n1x + n2x, my = n1y + n2y;
    const m = Math.hypot(mx, my);
    mx /= m;
    my /= m;
    const k = 1 / (mx * n1x + my * n1y);
    pts[i].mx = mx * k;
    pts[i].my = my * k;
  }

  const pos: number[] = [], col: number[] = [];
  const at = (i: number, off: number, dz: number) => {
    const p = pts[i % L];
    return [p.x + p.mx * off, p.y + p.my * off, p.z + dz];
  };
  // A face's colour: grey for the middle and walls, black for the margin,
  // and for an edge white with the green halved, which the post pass reads as
  // "print solid" whatever the light.
  const quad = (a: number[], b: number[], c: number[], d: number[], v: number) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let k = 0; k < 6; k++) col.push(v < 0 ? 1 : v, v < 0 ? 0.5 : v, v < 0 ? 1 : v);
  };
  const h = W / 2;
  const faces: [number, number, number][] = [
    [-h, -h + EDGE, -1],
    [-h + EDGE, h - EDGE, 0.6],
    [h - EDGE, h, -1],
  ];
  for (let i = 0; i < L; i++) {
    const j = i + 1;
    for (const [o0, o1, v] of faces) {
      quad(at(i, o0, T / 2), at(i, o1, T / 2), at(j, o1, T / 2), at(j, o0, T / 2), v);
      quad(at(i, o1, -T / 2), at(i, o0, -T / 2), at(j, o0, -T / 2), at(j, o1, -T / 2), v);
    }
    for (const o of [-h, h]) quad(at(i, o, -T / 2), at(i, o, T / 2), at(j, o, T / 2), at(j, o, -T / 2), -1);
    quad(at(i, -h - GAP, 0), at(i, -h, 0), at(j, -h, 0), at(j, -h - GAP, 0), 0);
    quad(at(i, h, 0), at(i, h + GAP, 0), at(j, h + GAP, 0), at(j, h, 0), 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function WovenStar({ className = "", dot = 2 }: { className?: string; dot?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useStill();
  const { theme } = useTheme();
  const ink = useRef<((hex: string) => void) | null>(null);

  // The accent follows the theme without rebuilding the scene.
  useEffect(() => {
    const cv = ref.current;
    if (cv && ink.current) ink.current(getComputedStyle(cv).getPropertyValue("--accent").trim());
  }, [theme]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let cleanup = () => {};

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        void build();
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(canvas);

    async function build() {
      const THREE = await import("three");
      if (!alive || !canvas) return;
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(1);

      const scene = new THREE.Scene();
      const geo = ribbon(THREE);
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
      const star = new THREE.Mesh(geo, mat);
      scene.add(star);
      scene.add(new THREE.AmbientLight(0xffffff, 0.22));
      const key = new THREE.DirectionalLight(0xffffff, 1.7);
      key.position.set(-3, 2.5, 2);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 0.7);
      rim.position.set(3, -2, -2);
      scene.add(rim);

      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
      camera.position.set(0, 0, 4.6);

      const target = new THREE.WebGLRenderTarget(8, 8, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      // The accent as raw sRGB: the post pass writes it straight to the canvas.
      const uInk = { value: new THREE.Vector3(0.79, 0.64, 0.29) };
      const post = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tScene: { value: target.texture }, uInk }, transparent: true });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
      const postScene = new THREE.Scene();
      postScene.add(quad);
      const postCam = new THREE.Camera();

      const setInk = (hex: string) => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        const c2 = cv.getContext("2d")!;
        c2.fillStyle = hex || "#c9a24a";
        c2.fillRect(0, 0, 1, 1);
        const [r, g, b] = c2.getImageData(0, 0, 1, 1).data;
        uInk.value.set(r / 255, g / 255, b / 255);
        if (still) draw(performance.now());
      };

      let w = 0, h = 0;
      const resize = () => {
        const px = (window.devicePixelRatio || 1) / dot;
        w = Math.max(16, Math.round(canvas.clientWidth * px));
        h = Math.max(16, Math.round(canvas.clientHeight * px));
        renderer.setSize(w, h, false);
        target.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };

      const t0 = performance.now();
      const draw = (now: number) => {
        const t = still ? 0 : (now - t0) / 1000;
        const s = still ? 0 : window.scrollY;
        star.rotation.y = 0.5 + t * 0.12 + s * 0.0022;
        star.rotation.x = -0.35 + Math.sin(t * 0.3 + s * 0.001) * 0.18;
        star.rotation.z = t * 0.05 + s * 0.0006;
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        renderer.clear();
        renderer.render(postScene, postCam);
      };

      resize();
      setInk(getComputedStyle(canvas).getPropertyValue("--accent").trim());
      ink.current = setInk;
      const ro = new ResizeObserver(() => {
        resize();
        if (still) draw(performance.now());
      });
      ro.observe(canvas);

      let frame = 0, visible = true, last = 0;
      const loop = (now: number) => {
        frame = 0;
        if (!alive || !visible) return;
        // About 30 frames a second is plenty for dots.
        if (now - last > 32) {
          last = now;
          draw(now);
        }
        frame = requestAnimationFrame(loop);
      };
      const seen = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !still && !frame) frame = requestAnimationFrame(loop);
      });
      seen.observe(canvas);
      if (still) draw(performance.now());

      cleanup = () => {
        cancelAnimationFrame(frame);
        seen.disconnect();
        ro.disconnect();
        ink.current = null;
        geo.dispose();
        mat.dispose();
        post.dispose();
        quad.geometry.dispose();
        target.dispose();
        renderer.dispose();
      };
    }

    return () => {
      alive = false;
      io.disconnect();
      cleanup();
    };
  }, [still, dot]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`block aspect-square w-full ${className}`}
      style={{ imageRendering: "pixelated" }}
    />
  );
}
