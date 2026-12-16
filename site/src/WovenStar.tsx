// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The app's mark made solid: seven flat bands woven into a {7/2} star, each
// rising a little from one end to the other so every crossing goes over then
// under. three.js draws it a few dozen dots across into a render target and a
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
  // Never quite empty inside the shape, so the shadowed side still reads.
  lum = 0.1 + 0.9 * smoothstep(0.0, 1.1, lum);
  if (lum < bayer8(gl_FragCoord.xy)) discard;
  gl_FragColor = vec4(uInk, 1.0);
}
`;

export function WovenStar({ className = "", dot = 3 }: { className?: string; dot?: number }) {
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

      // Seven bands, vertex i to vertex i + 2 of a heptagon.
      const scene = new THREE.Scene();
      const R = 1;
      const pts = Array.from({ length: 7 }, (_, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
        return new THREE.Vector3(R * Math.cos(a), R * Math.sin(a), 0);
      });
      const W = 0.17, T = 0.07;
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.15, flatShading: true });
      const star = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const a = pts[i], b = pts[(i + 2) % 7];
        const len = a.distanceTo(b) + W * 1.1;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(len, W, T), mat);
        bar.position.copy(a).add(b).multiplyScalar(0.5);
        bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
        // Rise along the band: one end over, the other under.
        bar.rotateY(-Math.atan2(T * 2.4, len));
        star.add(bar);
      }
      scene.add(star);
      scene.add(new THREE.AmbientLight(0xffffff, 0.12));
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
        star.children.forEach((c) => (c as import("three").Mesh).geometry.dispose());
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
