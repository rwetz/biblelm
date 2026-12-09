// OpenBible.info's topical Bible (CC-BY): 6,700 topics, each with passages
// scored by reader votes, over the KJV verse index.

import { getBinary, loadIndex } from "./bible";

export interface Topic {
  name: string;
  /** Flat [start, end, score] triples over the verse index. */
  p: number[];
}

let topics: Promise<Topic[]> | null = null;

export function loadTopics(): Promise<Topic[]> {
  topics ??= getBinary("topics.json").then((b) => JSON.parse(new TextDecoder().decode(b)) as Topic[]);
  return topics;
}

export function passages(t: Topic): { start: number; end: number; score: number }[] {
  const out = [];
  for (let i = 0; i < t.p.length; i += 3) out.push({ start: t.p[i], end: t.p[i + 1], score: t.p[i + 2] });
  return out.sort((a, b) => b.score - a.score);
}

/** Topics whose name matches the query: prefix matches first, then substrings. */
export function findTopics(all: Topic[], query: string, limit = 30): Topic[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts: Topic[] = [];
  const contains: Topic[] = [];
  for (const t of all) {
    const n = t.name.toLowerCase();
    if (n === q || n.startsWith(q)) starts.push(t);
    else if (n.includes(q)) contains.push(t);
  }
  const weight = (t: Topic) => t.p.length;
  return [...starts.sort((a, b) => weight(b) - weight(a)), ...contains.sort((a, b) => weight(b) - weight(a))].slice(0, limit);
}

const QUIET = new Set("a an and are about after again also am any be been being but by can could do does for from had has have how i if in into is it its just me more most my not of on or our over should so some than that the their them then there these they this those to too very was we were what when where which while who why will with would you your feel feeling feels verse verses bible scripture scriptures".split(" "));
const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 3 && !QUIET.has(w));

/** Words whose family no suffix rule can find. */
const FAMILY: Record<string, string> = Object.fromEntries(
  ([
    ["die", "die dies died dying dead death deaths deadly"],
    ["child", "child children"],
    ["man", "man men"],
    ["woman", "woman women"],
    ["give", "give gave given gives giving"],
    ["fall", "fall fell fallen"],
    ["see", "see saw seen sight"],
  ] as const).flatMap(([root, all]) => all.split(" ").map((w) => [w, root])),
);

/** Endings taken off, longest first. A trailing "i" left behind becomes "y" ("happiness", "happy"). */
const SUFFIXES = ["iety", "ious", "ness", "ment", "ful", "ing", "ies", "ied", "ity", "ous", "age", "est", "ed", "er", "es", "ly", "s", "y", "e"];

/** A word's root for matching topics: irregular families looked up, then up to three endings taken off. */
export function root(word: string): string {
  let w = word.toLowerCase();
  if (FAMILY[w]) return FAMILY[w];
  for (let pass = 0; pass < 3; pass++) {
    const end = SUFFIXES.find((x) => w.endsWith(x) && w.length - x.length >= 3);
    if (!end) break;
    w = w.slice(0, -end.length);
    if (w.endsWith("i")) w = w.slice(0, -1) + "y";
  }
  return w;
}

/**
 * Two words share a stem: "anxious" and "anxiety", "forgive" and
 * "forgiveness", "die" and "death". Roots must be the same, or differ by a
 * letter or two at the end of a long one ("forgive", "forgiven"); a shared opening
 * alone is not enough ("happens" is not "happy", "bread" is not "breath").
 */
export function sameStem(a: string, b: string): boolean {
  if (a === b) return true;
  const x = root(a), y = root(b);
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= 5 && long.length - short.length <= (short.length >= 6 ? 2 : 1) && long.startsWith(short);
}

/**
 * The verses readers vote for under the topics a question names, best first:
 * a topic counts when every word of its name ("being anxious", "worry and
 * anxiety") shares a stem with a word of the query. Fused with search by
 * meaning, it lifts the verses people actually turn to (Philippians 4:6 for
 * "when I feel anxious") above ones that only sound alike.
 */
export function votedVerses(all: Topic[], query: string, limit = 30): number[] {
  const q = words(query);
  if (!q.length) return [];
  const score = new Map<number, number>();
  for (const t of all) {
    const name = words(t.name);
    if (!name.length || !name.every((w) => q.some((x) => sameStem(w, x)))) continue;
    // A topic naming more of the question is the surer guide.
    const weight = name.length;
    // Scores run to 100 on a few one-passage topics; cap near the 99th percentile so one cannot drown the rest.
    for (const p of passages(t)) score.set(p.start, (score.get(p.start) ?? 0) + Math.min(p.score, 20) * weight);
  }
  return [...score].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([v]) => v);
}

/** Topics that list a verse, strongest first. */
export async function topicsForVerse(verse: number, limit = 12): Promise<{ topic: Topic; score: number }[]> {
  const all = await loadTopics();
  await loadIndex();
  const hits: { topic: Topic; score: number }[] = [];
  for (const t of all) {
    for (let i = 0; i < t.p.length; i += 3) {
      if (verse >= t.p[i] && verse <= t.p[i + 1]) {
        hits.push({ topic: t, score: t.p[i + 2] });
        break;
      }
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** What kind of subject each topic is, tagged offline by Jev (scripts/data/topic-kinds.mjs). */
export interface TopicKinds {
  source: string;
  kinds: string[];
  /** name -> [kind, probability] */
  tags: Record<string, [string, number]>;
}

let kinds: Promise<TopicKinds | null> | null = null;

export function loadTopicKinds(): Promise<TopicKinds | null> {
  kinds ??= getBinary("topic-kinds.json")
    .then((b) => JSON.parse(new TextDecoder().decode(b)) as TopicKinds)
    .catch(() => null);
  return kinds;
}

const OT_GENRES = new Set(["Law", "History", "Wisdom and poetry", "Prophets"]);

/** Where a topic's passages sit: its commonest genre, that genre's share, and the testament. */
export interface TopicPlace {
  genre: string;
  share: number;
  testament: "ot" | "nt" | "both";
}

/** Where every topic lives in Scripture, from its passages' books (counted by vote-weighted passage). */
export function topicPlaces(all: Topic[], refs: readonly string[], genreOf: (book: string) => string): Map<string, TopicPlace> {
  const out = new Map<string, TopicPlace>();
  for (const t of all) {
    const by = new Map<string, number>();
    let ot = 0, n = 0;
    for (let i = 0; i < t.p.length; i += 3) {
      const book = refs[t.p[i]]?.split(".")[0];
      if (!book) continue;
      const g = genreOf(book);
      by.set(g, (by.get(g) ?? 0) + 1);
      if (OT_GENRES.has(g)) ot++;
      n++;
    }
    let genre = "Other", top = 0;
    for (const [g, c] of by) if (c > top) { top = c; genre = g; }
    out.set(t.name, { genre, share: n ? top / n : 0, testament: !n ? "both" : ot / n >= 0.7 ? "ot" : ot / n <= 0.3 ? "nt" : "both" });
  }
  return out;
}
