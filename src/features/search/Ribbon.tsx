// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Over the results by meaning: the whole Bible as one band, Genesis at the
// left and Revelation at the right, darker where the verses found gather, the
// divisions named under it. It answers where in the Bible an answer lies
// before a single result is read. The higher a verse ranks, the more ink it
// lends; no number is printed. A division clicked keeps the results to it.

import { useMemo } from "react";
import { cn } from "@nexis/design";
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

export function CanonRibbon({
  hits,
  index,
  part,
  onPart,
}: {
  hits: readonly number[];
  index: VerseIndex;
  /** The division the results are kept to, by name. */
  part?: string | null;
  /** A division chosen (with the verses found in it), or null for the whole Bible. */
  onPart?: (name: string | null, keep: Set<number> | null) => void;
}) {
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
      <div className="relative h-6">
        {DIVISIONS.map(([osis, name], k) => {
          const i = index.of(osis);
          if (i === undefined) return null;
          const from = order.pos[i];
          const nextAt = k + 1 < DIVISIONS.length ? index.of(DIVISIONS[k + 1][0]) : undefined;
          const to = nextAt === undefined ? order.n : order.pos[nextAt];
          const keep = new Set(shown.filter((v) => order.pos[v] >= from && order.pos[v] < to));
          const on = part === name;
          return (
            <button
              key={name}
              type="button"
              disabled={!onPart || !keep.size}
              aria-pressed={on}
              title={on ? "Show results from the whole Bible" : `Show only results in the ${name}`}
              onClick={() => onPart?.(on ? null : name, on ? null : keep)}
              className={cn(
                "absolute -translate-x-1 rounded px-1 font-garamond text-xs italic text-muted-foreground hover:text-foreground disabled:opacity-40",
                on && "text-foreground underline decoration-brand underline-offset-4",
              )}
              style={{ left: `${(from / order.n) * 100}%` }}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
