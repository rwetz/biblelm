// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The retrieval workshop (AXON-ML-PLAN.md, future work): one question, the
// passages each finder actually returns, set side by side, with the labelled
// answers marked. Pure functions; the Lab's Lessons run the finders (RetrievalView).

export const METHODS = ["exact", "meaning", "topic", "fused"] as const;
export type Method = (typeof METHODS)[number];

/** Expand labelled ranges ("Book.c.v" or "Book.c.v-w") to verse indexes, keeping those `eligible`. */
export function goldVerses(gold: readonly string[], of: (osis: string) => number | undefined, eligible: (verse: number) => boolean = () => true): Set<number> {
  const out = new Set<number>();
  for (const range of gold) {
    const [book, chapter, span = ""] = range.split(".");
    const [first, last = first] = span.split("-").map(Number);
    if (!Number.isFinite(first) || !Number.isFinite(last)) continue;
    for (let v = first; v <= last; v++) {
      const i = of(`${book}.${chapter}.${v}`);
      if (i !== undefined && eligible(i)) out.add(i);
    }
  }
  return out;
}

export interface Row {
  verse: number;
  /** 1-based rank in each method that returned the verse within the depth. */
  ranks: Partial<Record<Method, number>>;
  labelled: boolean;
}

export interface Comparison {
  /** Every verse any method returned, best rank first, ties to the one more methods found. */
  rows: Row[];
  /** Labelled verses each method found within the depth. */
  found: Record<Method, number>;
  labelled: number;
  /** Labelled verses no method returned, in canonical order. */
  missed: number[];
  /** Verses only one method returned. */
  alone: Record<Method, number>;
}

export function compare(lists: Readonly<Record<Method, readonly number[]>>, labels: ReadonlySet<number>, depth = 20): Comparison {
  const byVerse = new Map<number, Row>();
  const found = { exact: 0, meaning: 0, topic: 0, fused: 0 };
  for (const m of METHODS) {
    const seen = new Set<number>();
    for (const verse of lists[m]) {
      if (seen.has(verse)) continue;
      seen.add(verse);
      if (seen.size > depth) break;
      const row = byVerse.get(verse) ?? { verse, ranks: {}, labelled: labels.has(verse) };
      row.ranks[m] = seen.size;
      byVerse.set(verse, row);
      if (row.labelled) found[m]++;
    }
  }
  const best = (r: Row) => Math.min(...Object.values(r.ranks));
  const count = (r: Row) => Object.keys(r.ranks).length;
  const rows = [...byVerse.values()].sort((a, b) => best(a) - best(b) || count(b) - count(a) || a.verse - b.verse);
  const alone = { exact: 0, meaning: 0, topic: 0, fused: 0 };
  // Fusion only reorders meaning and topic votes, so "alone" counts the three finders.
  for (const r of rows) {
    const finders = (Object.keys(r.ranks) as Method[]).filter((m) => m !== "fused");
    if (finders.length === 1) alone[finders[0]]++;
  }
  const missed = [...labels].filter((v) => !byVerse.has(v)).sort((a, b) => a - b);
  return { rows, found, labelled: labels.size, missed, alone };
}

const NAMES: Record<Method, string> = { exact: "the word search", meaning: "meaning", topic: "the topic index", fused: "the fused list" };

/** One plain sentence on where the finders part ways, for a labelled question. */
export function verdict(c: Comparison): string {
  if (!c.labelled) return "";
  const finders = (["exact", "meaning", "topic"] as const).filter((m) => c.found[m] > 0);
  if (!finders.length) return "No finder reached a labelled passage.";
  if (finders.length === 1) return `Only ${NAMES[finders[0]]} reached a labelled passage.`;
  const missing = (["exact", "meaning", "topic"] as const).filter((m) => !c.found[m]);
  const list = (ms: readonly Method[]) => ms.map((m) => NAMES[m]).join(" and ");
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  return missing.length ? `${cap(list(finders))} reached labelled passages; ${list(missing)} did not.` : "Every finder reached at least one labelled passage.";
}
