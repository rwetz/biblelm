// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Where a chapter's subject turns: how far each verse moves in meaning from
// the one before it (one minus the cosine of their embeddings), and the
// sharpest few of those turns, which the reader marks with a rubric pilcrow
// as an old printer marked a new paragraph. A setting, off by default.

import { useEffect, useState } from "react";
import { loadIndex } from "@/lib/bible";
import { cosine, loadVectors } from "@/lib/space";

/**
 * The sharpest turns among `turn` (one number per verse, the first ignored):
 * about one for every twelve verses, at least one, never two side by side.
 * Returns their positions in `turn`.
 */
export function sharpestTurns(turn: readonly number[], per = 12): number[] {
  const want = Math.max(1, Math.round(turn.length / per));
  if (turn.length < 4) return [];
  const order = [...turn.keys()].slice(1).sort((a, b) => turn[b] - turn[a]);
  const out: number[] = [];
  for (const k of order) {
    if (out.length >= want) break;
    if (out.some((o) => Math.abs(o - k) < 2)) continue;
    out.push(k);
  }
  return out.sort((a, b) => a - b);
}

/** The verse numbers of a chapter where its subject turns most sharply, once `on`; empty while loading or off. */
export function useTurns(book: string, chapter: number, verses: readonly number[], on: boolean): ReadonlySet<number> {
  const [turns, setTurns] = useState<ReadonlySet<number>>(new Set());
  const key = verses.join(",");
  useEffect(() => {
    if (!on) return setTurns(new Set());
    let live = true;
    Promise.all([loadVectors(), loadIndex()]).then(([x, index]) => {
      const ids = verses.map((v) => index.of(`${book}.${chapter}.${v}`));
      const turn = ids.map((id, k) => (k && id !== undefined && ids[k - 1] !== undefined ? 1 - cosine(x, ids[k - 1]!, id) : 0));
      if (live) setTurns(new Set(sharpestTurns(turn).map((k) => verses[k])));
    }, () => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book, chapter, key, on]);
  return turns;
}
