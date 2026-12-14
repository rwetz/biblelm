// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Under the day's readings: a thread from the first lesson to the Gospel,
// verse by verse, each near in meaning to the last (the walk `between` finds
// in search's space of meaning). Stepping stones down the page, read in full;
// each opens in the reader. Absent when the day has no Gospel or search by
// meaning cannot load.

import { useEffect, useState } from "react";
import { SectionLabel, cn } from "@nexis/design";
import type { Passage } from "@/lib/art";
import type { Translation, VerseIndex } from "@/lib/bible";
import { formatRef, type Ref } from "@/lib/canon";
import { useIndex } from "@/lib/hooks";
import { between } from "@/lib/semantic";
import { useStudy } from "@/store/study";

const GOSPELS = ["Matt", "Mark", "Luke", "John"];

const startOf = (index: VerseIndex, p?: Passage) => (p ? index.of(`${p.book}.${p.from.chapter}.${Math.max(1, p.from.verse)}`) : undefined);

export function Thread({ readings, t }: { readings: Passage[]; t: Translation | null }) {
  const [index] = useIndex();
  const shelves = useStudy((s) => s.shelves);
  const read = useStudy((s) => s.read);
  const [stones, setStones] = useState<number[] | null>(null);
  const first = readings.find((p) => !GOSPELS.includes(p.book) && p.book !== "Ps");
  const gospel = readings.find((p) => GOSPELS.includes(p.book));
  const a = index ? startOf(index, first) : undefined;
  const b = index ? startOf(index, gospel) : undefined;
  useEffect(() => {
    if (a === undefined || b === undefined) return;
    let live = true;
    between(a, b, new Set(shelves), 7).then(
      (path) => live && setStones([a, ...path.map((h) => h.verse).filter((v) => v !== a && v !== b), b]),
      () => live && setStones([]),
    );
    return () => {
      live = false;
    };
  }, [a, b, shelves]);
  if (!index || !t || !stones || stones.length < 3) return null;
  const ref = (i: number): Ref => index.ref(i);
  return (
    <section>
      <SectionLabel>From the first lesson to the Gospel</SectionLabel>
      <p className="mb-4 mt-1 font-garamond text-sm italic text-muted-foreground">Verse by verse, each near in meaning to the one before.</p>
      <ol className="relative space-y-4 border-l border-dashed border-border pl-6">
        {stones.map((v, i) => (
          <li key={v} className="relative">
            <span className={cn("absolute -left-[1.85rem] top-1.5 size-2.5 rounded-full", i === 0 || i === stones.length - 1 ? "bg-brand" : "bg-foreground")} />
            <button type="button" onClick={() => read(ref(v), { select: true })} className="block space-y-0.5 text-left">
              <span className="block font-garamond text-xs uppercase tracking-[0.16em] text-muted-foreground">{formatRef(ref(v))}</span>
              <span className="block font-garamond text-base leading-snug hover:text-brand">{t.verse(ref(v))?.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
