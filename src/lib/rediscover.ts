// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Notebook rediscovery (AXON-ML-PLAN.md, future work): notes you wrote on
// other passages that bear on the one you are reading, found through that
// passage's neighbours (near in meaning, or a cross reference either way).
// Runs only when asked, on this computer; it reads notes and never changes them.

import { noteCovers, type Note } from "@/store/notebooks";

export type Kinship = "meaning" | "crossReference";

export interface Recalled {
  note: Note;
  /** The neighbour of the current verse this note is anchored on. */
  via: string;
  kinship: Kinship[];
}

/**
 * Notes anchored on a neighbour of `current` (OSIS), not on `current` itself
 * (those are already beside it). Neighbours come ranked; the first a note
 * touches is the one reported. Strongest neighbour first, at most `limit`.
 */
export function rediscover(notes: readonly Note[], current: string, neighbours: readonly { osis: string; kinship: Kinship[] }[], limit = 8): Recalled[] {
  const out: Recalled[] = [];
  const seen = new Set<string>();
  for (const n of neighbours) {
    for (const note of notes) {
      if (seen.has(note.id) || noteCovers(note, current) || !noteCovers(note, n.osis)) continue;
      seen.add(note.id);
      out.push({ note, via: n.osis, kinship: n.kinship });
      if (out.length >= limit) return out;
    }
  }
  return out;
}
