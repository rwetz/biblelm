// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Motif trails (AXON-ML-PLAN.md, future work): follow a motif such as
// wilderness or covenant through Scripture. Three finders propose verses (the
// word itself, verses near the motif in meaning, the topic index's votes);
// they are fused, the strongest kept, and the trail is read in canonical
// order. The reader chooses what to keep; nothing is saved on its own.

import { fuse } from "./semantic";

export type Evidence = "word" | "meaning" | "topic";

export interface TrailStop {
  /** Verse index id: canonical order. */
  verse: number;
  evidence: Evidence[];
}

/** Fuse the finders' ranked lists, keep the `limit` strongest, then put them in canonical order. */
export function trail(found: Partial<Record<Evidence, number[]>>, limit = 40): TrailStop[] {
  const kinds = (Object.keys(found) as Evidence[]).filter((k) => found[k]?.length);
  const ranked = fuse(kinds.map((k) => found[k]!)).slice(0, limit);
  const has = new Map(kinds.map((k) => [k, new Set(found[k])]));
  return ranked
    .map((verse) => ({ verse, evidence: kinds.filter((k) => has.get(k)!.has(verse)) }))
    .sort((a, b) => a.verse - b.verse);
}

/** A motif as a notebook tag: lower case, words joined by hyphens. */
export const motifTag = (motif: string) =>
  motif
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
