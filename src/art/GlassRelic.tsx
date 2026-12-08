// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A cross of glass with a ring of glass round its crossing, ray-marched in a
// fragment shader: light bends through it (each colour by a slightly
// different amount, so its edges split like a prism) and a rose window
// behind it, in gilt and rubric, is what it bends. It sways slowly and leans
// toward the pointer. One frame and no loop under reduced motion or the
// power saver; nothing runs while it is off screen or the window is hidden.
// Without WebGL 2 it is a flat drawn cross. Made for the Axon page.

import { useEffect, useRef, useState } from "react";
import { cn } from "@nexis/design";

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uLean;
uniform vec3 uGilt;
uniform vec3 uRubric;
out vec4 outColor;

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float sdBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec3 pose(vec3 p) {
  // It sways rather than spins, so its face and its ring stay turned to you.
  p.xz *= rot(0.62 * sin(uTime * 0.38) + 0.18 * sin(uTime * 0.17) + uLean.x * 0.6);
  p.yz *= rot(0.12 * sin(uTime * 0.41) + uLean.y * 0.35);
  return p;
}

float scene(vec3 p) {
  p = pose(p);
  p.y += 0.12 * sin(uTime * 0.7);
  float upright = sdBox(p - vec3(0.0, -0.1, 0.0), vec3(0.2, 1.22, 0.15), 0.07);
  float beam = sdBox(p - vec3(0.0, 0.42, 0.0), vec3(0.74, 0.2, 0.15), 0.07);
  float cross = smin(upright, beam, 0.08);
  vec3 h = p - vec3(0.0, 0.42, 0.0);
  float halo = length(vec2(length(h.xy) - 0.56, h.z)) - 0.055;
  return smin(cross, halo, 0.05);
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0012, 0.0);
  return normalize(vec3(
    scene(p + e.xyy) - scene(p - e.xyy),
    scene(p + e.yxy) - scene(p - e.yxy),
    scene(p + e.yyx) - scene(p - e.yyx)));
}

// What the glass sees: a dark chapel, two soft windows of light, and behind
// it a rose window of twelve petals.
vec3 env(vec3 d) {
  vec3 c = mix(vec3(0.012, 0.010, 0.009), vec3(0.05, 0.04, 0.032), d.y * 0.5 + 0.5);
  c += uGilt * 3.0 * pow(max(dot(d, normalize(vec3(0.75, 0.35, 0.55))), 0.0), 48.0);
  c += uRubric * 1.6 * pow(max(dot(d, normalize(vec3(-0.85, -0.25, 0.45))), 0.0), 14.0);
  c += vec3(1.0, 0.95, 0.86) * 5.0 * smoothstep(0.988, 1.0, dot(d, normalize(vec3(0.25, 0.92, 0.3))));
  if (d.z < 0.0) {
    vec2 uv = d.xy / -d.z;
    float r = length(uv), a = atan(uv.y, uv.x);
    float petals = 0.5 + 0.5 * cos(a * 12.0);
    float ring = smoothstep(0.03, 0.0, abs(r - 0.62)) + smoothstep(0.02, 0.0, abs(r - 0.95));
    float glassPane = smoothstep(1.1, 0.2, r) * smoothstep(0.35, 0.9, petals + 0.25 * sin(r * 18.0));
    vec3 pane = mix(uRubric, uGilt, smoothstep(0.25, 0.75, r)) * 1.7;
    c += pane * glassPane * 0.9 + uGilt * ring * 1.2;
    c += uGilt * 0.5 * smoothstep(0.3, 0.0, r);
  }
  return c;
}

// Out of the glass at one index; wholly reflected inside when it cannot leave.
vec3 leave(vec3 r, vec3 n, float ior) {
  vec3 o = refract(r, n, ior);
  return dot(o, o) < 0.001 ? reflect(r, n) : o;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 ro = vec3(0.0, -0.08, 5.4);
  vec3 rd = normalize(vec3(uv * 0.95, -1.6));

  float t = 0.0;
  bool hit = false;
  for (int i = 0; i < 96; i++) {
    float d = scene(ro + rd * t);
    if (d < 0.0008) { hit = true; break; }
    t += d;
    if (t > 9.0) break;
  }
  if (!hit) {
    // A halo of light round the relic, so it sits in its own glow.
    float glow = exp(-6.0 * length(uv - vec2(0.0, 0.1)));
    outColor = vec4(uGilt * glow * 0.22, glow * 0.22);
    return;
  }

  vec3 p = ro + rd * t;
  vec3 n = normalAt(p);
  float fres = 0.04 + 0.96 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
  vec3 refl = env(reflect(rd, n));

  // Into the glass, through it (one march, at the middle index), and out:
  // each colour leaves at its own index, which is the dispersion.
  vec3 rIn = refract(rd, n, 1.0 / 1.5);
  vec3 q = p - n * 0.004;
  float thick = 0.0;
  for (int i = 0; i < 56; i++) {
    float d = -scene(q);
    if (d < 0.0008) break;
    q += rIn * max(d, 0.004);
    thick += max(d, 0.004);
  }
  vec3 nOut = -normalAt(q);
  vec3 through = vec3(
    env(leave(rIn, nOut, 1.47)).r,
    env(leave(rIn, nOut, 1.5)).g,
    env(leave(rIn, nOut, 1.54)).b);
  // A little gilt in the glass, more where it is thick.
  through *= exp(-thick * (vec3(1.0) - uGilt) * 0.55);

  vec3 col = mix(through, refl, fres);
  col += uGilt * 0.35 * pow(1.0 - max(dot(-rd, n), 0.0), 3.0);
  col = 1.0 - exp(-col * 1.25);
  col = pow(col, vec3(1.0 / 2.2));
  outColor = vec4(col, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

export function GlassRelic({
  className,
  gilt = "#d4a94f",
  rubric = "#c2412a",
  label = "A cross of glass with a ring round its crossing, turning in the light of a rose window",
}: {
  className?: string;
  gilt?: string;
  rubric?: string;
  label?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const cv = canvas.current;
    const el = box.current;
    if (!cv || !el) return;
    const gl = cv.getContext("webgl2", { premultipliedAlpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) { setFlat(true); return; }
    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
    } catch (err) {
      console.warn("GlassRelic: falling back to the flat cross", err);
      setFlat(true);
      return;
    }
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(program, n);
    const uRes = u("uRes"), uTime = u("uTime"), uLean = u("uLean");
    gl.uniform3fv(u("uGilt"), hex(gilt));
    gl.uniform3fv(u("uRubric"), hex(rubric));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Rendered a little under the screen's resolution: glass is soft, and
    // the march is the costliest thing on the page.
    const size = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.8;
      cv.width = Math.max(1, Math.round(el.clientWidth * scale));
      cv.height = Math.max(1, Math.round(el.clientHeight * scale));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    size();
    const ro = new ResizeObserver(() => { size(); if (!running) draw(); });
    ro.observe(el);

    const still = () =>
      matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-saver");
    const lean = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      lean.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / r.width));
      lean.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / r.height));
    };
    window.addEventListener("pointermove", onMove);

    let raf = 0;
    let running = false;
    let seen = false;
    const start = performance.now();
    const draw = (now = performance.now()) => {
      lean.x += (lean.tx - lean.x) * 0.05;
      lean.y += (lean.ty - lean.y) * 0.05;
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform1f(uTime, still() ? 0.9 : (now - start) / 1000);
      gl.uniform2f(uLean, lean.x, lean.y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const update = () => {
      const go = seen && !document.hidden && !still();
      if (go && !running) { running = true; raf = requestAnimationFrame(loop); }
      if (!go && running) { running = false; cancelAnimationFrame(raf); }
      if (!go) draw();
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    draw();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pointermove", onMove);
      // Not loseContext(): a remount (React's strict mode does one) gets this
      // same context back from the same canvas, and a lost one draws nothing.
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [gilt, rubric]);

  return (
    <div ref={box} role="img" aria-label={label} className={cn("relative", className)}>
      {flat ? (
        <svg viewBox="0 0 100 140" className="absolute inset-0 m-auto h-3/4 w-auto" aria-hidden>
          <defs>
            <linearGradient id="relic-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={gilt} stopOpacity="0.9" />
              <stop offset="1" stopColor={rubric} stopOpacity="0.5" />
            </linearGradient>
          </defs>
          <path d="M42 8h16v34h28v16H58v74H42V58H14V42h28z" fill="url(#relic-glass)" stroke={gilt} strokeOpacity="0.6" />
          <circle cx="50" cy="50" r="24" fill="none" stroke={gilt} strokeOpacity="0.7" strokeWidth="3" />
        </svg>
      ) : (
        <canvas ref={canvas} className="absolute inset-0 size-full" />
      )}
    </div>
  );
}
