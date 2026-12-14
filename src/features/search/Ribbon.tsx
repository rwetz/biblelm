// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Over the results by meaning: the whole Bible as one band, Genesis at the
// left and Revelation at the right, darker where the verses found gather, the
// divisions named under it. It answers where in the Bible an answer lies
// before a single result is read. The higher a verse ranks, the more ink it
// lends; no number is printed.

import { useMemo } from "react";
import { clarity, InkCanvas } from "@/art/ml";
import type { VerseIndex } from "@/lib/bible";
import { useCanon } from "@/lib/space";

const DIVISIONS: [string, string][] = [
  ["Gen.1.1", "Law"],
  ["Josh.1.1", "History"],
  ["Job.1.1", "Wisdom"],
  ["Isa.1.1", "Prophets"],
  ["Matt.1.1", "Gospels"],
  ["Rom.1.1", "Letters"],
];

export function CanonRibbon({ hits, index }: { hits: readonly number[]; index: VerseIndex }) {
  const canon = useCanon();
  // Each verse of the 66 books by its place among them.
  const order = useMemo(() => {
    if (!canon) return null;
    const pos = new Int32Array(canon.length).fill(-1);
    let n = 0;
    for (let i = 0; i < canon.length; i++) if (canon[i]) pos[i] = n++;
    return { pos, n };
  }, [canon]);
  const shown = useMemo(() => (order ? hits.filter((v) => order.pos[v] >= 0) : []), [hits, order]);
  if (!order || shown.length < 3) return null;
  return (
    <div className="mb-3 mt-2">
      <InkCanvas
        className="h-10 w-full"
        dot={2}
        deps={[shown]}
        label="Where in the Bible the verses found fall, darker where they gather"
        ink={(w, h) => {
          const col = new Float32Array(w);
          shown.forEach((v, n) => {
            const x = (order.pos[v] / order.n) * w;
            for (let d = -6; d <= 6; d++) {
              const xi = Math.round(x + d);
              if (xi >= 0 && xi < w) col[xi] += clarity(n, shown.length) * Math.exp(-(d * d) / 8);
            }
          });
          const g = new Float32Array(w * h);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = y === h - 1 ? 0.7 : Math.min(1, col[x] * 0.9) * (1 - y / h / 3);
          return g;
        }}
      />
      <div className="relative h-5">
        {DIVISIONS.map(([osis, name]) => {
          const i = index.of(osis);
          return i === undefined ? null : (
            <span key={name} className="absolute font-garamond text-xs italic text-muted-foreground" style={{ left: `${(order.pos[i] / order.n) * 100}%` }}>
              {name}
            </span>
          );
        })}
      </div>
    </div>
  );
}
