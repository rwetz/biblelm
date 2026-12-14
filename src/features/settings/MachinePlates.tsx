// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Two plates for Settings, Machine help, drawn in three.js and dithered as
// the art is (src/art/DitherGL.tsx): at the head of the chapter, twelve
// tablets stacked as the finder's twelve reading layers, the pieces of a
// sentence standing under them; and in Search by meaning, a lattice of those
// layers with a pulse climbing it while the finder wakes, turning quietly once
// it is ready. Both are pictures, not measurements.

import { useEffect, useState } from "react";
import { DitherGL, type Three } from "@/art/DitherGL";
import { initSemantic } from "@/lib/semantic";

/** The chapter's plate: an engraved model of the reader. */
export function TabletsPlate({ className }: { className?: string }) {
  return (
    <DitherGL
      label="Twelve stacked tablets, the layers that read a sentence"
      className={className}
      dot={2}
      gain={1.1}
      lift={10}
      spin={0.1}
      build={(T) => {
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(32, 1, 0.05, 50);
        camera.position.set(0, 0.2, 5);
        const root = new T.Group();
        scene.add(root);
        scene.add(new T.AmbientLight(0xffffff, 0.15));
        const key = new T.DirectionalLight(0xffffff, 1.1);
        key.position.set(-2, 3, 3);
        scene.add(key);
        const mat = new T.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.85 });
        for (let l = 0; l < 12; l++) {
          const m = new T.Mesh(new T.BoxGeometry(1.5, 0.045, 0.95), mat);
          m.position.y = (l - 5.5) * 0.2;
          root.add(m);
        }
        const pill = new T.MeshStandardMaterial({ color: 0xbbbbbb, roughness: 0.8 });
        for (let k = 0; k < 7; k++) {
          const m = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.5, 8), pill);
          m.position.set((k - 3) * 0.2, -1.35, 0.2);
          root.add(m);
        }
        return { scene, camera, root };
      }}
    />
  );
}

/** Whether search by meaning has woken (its model and the verses loaded); asking wakes it. */
export function useWaking(): "waking" | "ready" | "failed" {
  const [state, setState] = useState<"waking" | "ready" | "failed">("waking");
  useEffect(() => {
    let live = true;
    initSemantic().then(
      () => live && setState("ready"),
      () => live && setState("failed"),
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** Twelve rings of nodes, one for each reading layer, lit as a pulse passes up through them while `pulse()` is true. */
function latticeWorld(T: Three, pulse: () => boolean) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 0.05, 50);
  camera.position.set(0, 0, 4.4);
  const root = new T.Group();
  scene.add(root);
  const L = 12;
  const N = 9;
  const nodes: { x: number; y: number; z: number; layer: number }[] = [];
  for (let l = 0; l < L; l++)
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      nodes.push({ x: Math.cos(a) * 0.7, y: (l - (L - 1) / 2) * 0.2, z: Math.sin(a) * 0.7, layer: l });
    }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.Float32BufferAttribute(nodes.flatMap((n) => [n.x, n.y, n.z]), 3));
  const colours = new Float32Array(nodes.length * 3);
  pg.setAttribute("color", new T.BufferAttribute(colours, 3));
  root.add(new T.Points(pg, new T.PointsMaterial({ size: 0.09, vertexColors: true, sizeAttenuation: true })));
  const lines: number[] = [];
  for (let l = 0; l < L - 1; l++)
    for (let k = 0; k < N; k++)
      for (const j of [k, (k + 2) % N, (k + N - 2) % N]) {
        const a = nodes[l * N + k];
        const b = nodes[(l + 1) * N + j];
        lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
  const lg = new T.BufferGeometry();
  lg.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  root.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x666666, transparent: true, opacity: 0.5 })));
  return {
    scene,
    camera,
    root,
    tick: (t: number) => {
      const at = pulse() ? ((t / 900) % 1.4) * L : -10;
      nodes.forEach((n, i) => {
        const g = 0.35 + 0.65 * Math.exp(-((n.layer - at) ** 2) / 1.5);
        colours[i * 3] = colours[i * 3 + 1] = colours[i * 3 + 2] = g;
      });
      pg.attributes.color.needsUpdate = true;
    },
  };
}

/** The finder's layers, a pulse climbing them while it wakes. */
export function WakingLattice({ waking, className }: { waking: boolean; className?: string }) {
  return (
    <DitherGL
      label={waking ? "Twelve layers of reading, a pulse climbing them while search by meaning wakes" : "Twelve layers of reading, at rest"}
      className={className}
      dot={2}
      gain={1.6}
      spin={0.12}
      deps={[waking]}
      build={(T) => latticeWorld(T, () => waking)}
    />
  );
}
