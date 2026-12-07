// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A held-out split by book (AXON-ML-PLAN.md, A5): Axon holds out the last
// part of the text it is given, so the Lab writes the corpus with whole books
// moved to the end and tells Axon exactly where to cut. The held-out books
// are chosen to have few parallels elsewhere (no Gospel, no Kings or
// Chronicles); the audit below counts the repeats that remain.

/** Books held out, across genres: narrative, wisdom, lament, prophecy, letters. */
export const HELD_OUT_BOOKS = ["Ruth", "Job", "Eccl", "Song", "Lam", "Obad", "Jonah", "Mic", "Nah", "Hab", "Zeph", "Hag", "Gal", "Phil", "Titus", "Phlm", "Jas", "1John", "Jude"];

export interface GroupedCorpus {
  text: string;
  /** Characters (code points) before the held-out books, newline included. */
  trainChars: number;
  /** The val_split that makes Axon cut exactly at `trainChars`. */
  valSplit: number;
  heldBooks: string[];
}

const chars = (s: string) => [...s].length;

/**
 * The verses in canonical order with the held-out books moved to the end, or
 * null when this text has too little of them to hold out (a partial
 * translation): then the ordinary split applies.
 */
export function groupedCorpus(verses: readonly { book: string; text: string }[]): GroupedCorpus | null {
  const held = new Set(HELD_OUT_BOOKS);
  const train = verses.filter((v) => !held.has(v.book)).map((v) => v.text);
  const out = verses.filter((v) => held.has(v.book));
  if (!train.length || !out.length) return null;
  const head = train.join("\n") + "\n";
  const text = head + out.map((v) => v.text).join("\n");
  const n = chars(text), trainChars = chars(head);
  // Axon: split = floor(n * (1 - val_split)), val_split clamped to 0.01..0.5.
  const valSplit = 1 - (trainChars + 0.5) / n;
  if (valSplit < 0.01 || valSplit > 0.5) return null;
  return { text, trainChars, valSplit, heldBooks: HELD_OUT_BOOKS.filter((b) => out.some((v) => v.book === b)) };
}

/** Where Axon cuts a text of `n` characters for `valSplit` (src/text.rs in Axon). */
export const axonCut = (n: number, valSplit: number) => Math.floor(n * (1 - Math.min(0.5, Math.max(0.01, valSplit))));

const normalize = (line: string) => line.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const shingles = (line: string, k = 5) => {
  const w = normalize(line).split(" ");
  const out = new Set<string>();
  for (let i = 0; i + k <= w.length; i++) out.add(w.slice(i, i + k).join(" "));
  return out;
};

export interface Leakage {
  held: number;
  /** Held-out lines that appear word for word in the training text. */
  exact: number;
  /** Held-out lines most of whose five-word runs appear in training (a parallel or quotation). */
  near: number;
  examples: string[];
}

/** Count held-out lines the model may have seen in training, exactly or nearly. */
export function auditLeakage(train: readonly string[], held: readonly string[], nearShare = 0.5): Leakage {
  const lines = new Set(train.map(normalize));
  const seen = new Set<string>();
  for (const line of train) for (const s of shingles(line)) seen.add(s);
  let exact = 0, near = 0;
  const examples: string[] = [];
  for (const line of held) {
    if (lines.has(normalize(line))) {
      exact++;
      if (examples.length < 3) examples.push(line);
      continue;
    }
    const s = shingles(line);
    if (s.size < 2) continue;
    let hit = 0;
    for (const x of s) if (seen.has(x)) hit++;
    if (hit / s.size >= nearShare) {
      near++;
      if (examples.length < 3) examples.push(line);
    }
  }
  return { held: held.length, exact, near, examples };
}
