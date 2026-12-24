// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A phrase in a translation's whole text, counted by reading straight through
// it: a few milliseconds a translation, with no index to build first. A phrase
// matches from the start of a word (a run of a to z); case is ignored.

export interface PhraseText {
  /** Every verse in lower case, separated by "\n". */
  text: string;
  /** Where each verse begins in `text`, ascending. */
  starts: Int32Array;
}

export function joinVerses(texts: readonly string[]): PhraseText {
  const lower = texts.map((t) => t.toLowerCase());
  const starts = new Int32Array(lower.length);
  let pos = 0;
  lower.forEach((t, i) => {
    starts[i] = pos;
    pos += t.length + 1;
  });
  return { text: lower.join("\n"), starts };
}

const letter = (c: number) => c >= 97 && c <= 122;

/** How often `phrase` occurs, and the places (by verse, in order) of the first `limit` verses that hold it. */
export function findPhrase({ text, starts }: PhraseText, phrase: string, limit: number): { count: number; verses: number[] } {
  const q = phrase.toLowerCase();
  const verses: number[] = [];
  let count = 0;
  if (!letter(q.charCodeAt(0))) return { count, verses };
  let verse = 0;
  for (let p = text.indexOf(q); p >= 0; p = text.indexOf(q, p + 1)) {
    if (p > 0 && letter(text.charCodeAt(p - 1))) continue;
    count++;
    if (verses.length >= limit) continue;
    while (verse + 1 < starts.length && starts[verse + 1] <= p) verse++;
    if (verses[verses.length - 1] !== verse) verses.push(verse);
  }
  return { count, verses };
}
