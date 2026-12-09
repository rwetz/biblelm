// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Parallel passages side by side (AXON-ML-PLAN.md, future work): the words two
// verses share, found by rule, so the reader sees where they meet. The
// machine only proposes the pair; this marks the wording itself.

/** Words too common to mark: articles, pronouns, the KJV's connectives. */
const STOP = new Set(
  ("a an and are as at be but by for from had has have he her him his i if in into is it its me my no nor not of on or our shall she so that the thee their them then there they thine this thou thy to unto upon us was we were what when which who whom will with ye you your " +
    "hath doth did do art also all which said saith say came come went go even").split(" "),
);

/**
 * A word reduced for matching: lower case, letters only, the KJV's -eth and
 * -est and a plural or possessive -s dropped, then a final -e, so live, lives
 * and liveth (and believe, believest, believeth) meet.
 */
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[^\p{L}]/gu, "");
  if (w.length > 5 && (w.endsWith("eth") || w.endsWith("est"))) w = w.slice(0, -3);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  if (w.length > 3 && w.endsWith("e")) w = w.slice(0, -1);
  return w;
}

/** Words too common in Scripture to make a phrase worth noticing on their own. */
const COMMON = new Set("lord god jesus israel people house land day days man men son sons children things thing king one two now".split(" "));

/** A word that can carry a shared phrase: not a stop word, not one of Scripture's commonest, at least four letters. */
export function meaningful(word: string): boolean {
  const w = word.toLowerCase().replace(/[^\p{L}]/gu, "");
  return w.length > 3 && !STOP.has(w) && !COMMON.has(w);
}

/**
 * A verse's three-word runs that hold at least one meaningful word: "believeth
 * in me", not "unto her I" or "I am the". A run stays inside one clause: it
 * never crosses a stop, comma, colon or bracket ("life: he that" is no phrase).
 */
export function phrases(text: string): string[] {
  return text.split(CLAUSE).flatMap((clause) => {
    const all = clause.match(/[\p{L}\p{N}]+/gu) ?? [];
    return all.slice(2).map((_, i) => all.slice(i, i + 3)).filter((run) => run.some(meaningful)).map((run) => run.join(" "));
  });
}

const CLAUSE = /[.,;:!?()[\]¶]+/u;

const words = (text: string) => text.match(/[\p{L}']+/gu) ?? [];
const counts = (w: string) => w.length > 2 && !STOP.has(w.toLowerCase().replace(/[^\p{L}]/gu, ""));

/** The stems of the meaningful words two verses have in common. */
export function sharedStems(a: string, b: string): Set<string> {
  const inB = new Set(words(b).filter(counts).map(stem));
  return new Set(words(a).filter(counts).map(stem).filter((s) => inB.has(s)));
}

/**
 * A verse cut into runs of plain text and shared words, for drawing the marks.
 * With `phrase` (the shared wording that linked the two verses), its words are
 * marked whole, small words and all: "believeth in me", not "believeth".
 */
export function markShared(text: string, shared: ReadonlySet<string>, phrase?: string): { text: string; shared: boolean }[] {
  const out: { text: string; shared: boolean }[] = [];
  const inPhrase = new Set<number>();
  const said = phrase?.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  if (said?.length) {
    // The phrase's words in a row; punctuation is a token too, so a match
    // stays within one clause (as phrases() found it).
    const found = [...text.matchAll(/[\p{L}\p{N}]+|[.,;:!?()[\]¶]/gu)];
    for (let i = 0; i + said.length <= found.length; i++) {
      if (!said.every((w, k) => found[i + k][0].toLowerCase() === w)) continue;
      for (let k = 0; k < said.length; k++) inPhrase.add(found[i + k].index!);
      break;
    }
  }
  let last = 0;
  for (const m of text.matchAll(/[\p{L}']+/gu)) {
    const hit = inPhrase.has(m.index!) || (counts(m[0]) && shared.has(stem(m[0])));
    if (!hit) continue;
    if (m.index! > last) out.push({ text: text.slice(last, m.index), shared: false });
    out.push({ text: m[0], shared: true });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), shared: false });
  return out;
}
