// The canon: every book BibleLM knows, which shelf it sits on, and how to
// read a reference a person types ("1 cor 13:4-7", "Ps 23", "jn3:16").
// books.json is shared with the offline data builders in scripts/data.

import BOOKS_JSON from "./data/books.json";

export type Shelf = "protestant" | "deuterocanon" | "apocrypha" | "pseudepigrapha";
export type Testament = "OT" | "NT";

export interface Book {
  osis: string;
  code: string;
  name: string;
  testament: Testament;
  shelf: Shelf;
  aliases: string[];
}

export const BOOKS: readonly Book[] = BOOKS_JSON as Book[];
const BY_OSIS = new Map(BOOKS.map((b) => [b.osis, b]));

export const SHELVES: { id: Shelf; label: string; blurb: string }[] = [
  { id: "protestant", label: "Protestant canon", blurb: "The 66 books." },
  { id: "deuterocanon", label: "Deuterocanon", blurb: "Tobit, Judith, Wisdom, Sirach, Baruch, 1 and 2 Maccabees and the longer Esther and Daniel. With these on, the canon is the Catholic one, 73 books." },
  { id: "apocrypha", label: "Apocrypha", blurb: "1 and 2 Esdras, the Prayer of Manasseh, Psalm 151, 3 and 4 Maccabees." },
  { id: "pseudepigrapha", label: "Pseudepigrapha", blurb: "1 Enoch and Jubilees (Charles), Scripture in the Ethiopian church; the Testament of Solomon (Conybeare); the Gospel of Nicodemus and the Apocalypse of Paul (M. R. James)." },
];

export function book(osis: string): Book | undefined {
  return BY_OSIS.get(osis);
}

/** The Greek form of a book, longer by its additions, and the Hebrew one it retells. */
export const GREEK_OF: Record<string, string> = { AddEsth: "Esth", DanGr: "Dan" };
const LONGER_OF: Record<string, string> = { Esth: "AddEsth", Dan: "DanGr" };

/**
 * On the Catholic canon, a text with both forms of Esther and Daniel (the WEB)
 * shows each once, in the longer form, called by its plain name. Notes,
 * highlights, art and cross references may name either form: these say where
 * one verse is in the other. They part only in Daniel 3, where the song of
 * the three (24 to 90) pushes the Hebrew's 24 to 30 on to 91 to 97.
 */
export function longerRef(r: Ref): Ref {
  const book = LONGER_OF[r.book];
  if (!book) return r;
  const move = (v: number) => (book === "DanGr" && r.chapter === 3 && v >= 24 && v <= 30 ? v + 67 : v);
  return { ...r, book, verse: move(r.verse), ...(r.verseEnd && { verseEnd: move(r.verseEnd) }) };
}

/** Whether a verse of the Greek Esther or Daniel is, or holds, one of the additions. */
export function isAddition({ book: b, chapter: c, verse: v }: Pick<Ref, "book" | "chapter" | "verse">): boolean {
  if (b === "DanGr") return c > 12 || (c === 3 && v >= 24 && v <= 90);
  return b === "AddEsth" && (c > 10 || (c === 10 && v > 3) || (c === 4 && v > 17) || (c === 1 && v === 1) || (c === 3 && v === 13) || (c === 5 && v === 1) || (c === 8 && v === 13));
}

/** Susanna, Bel and the Prayer of Azariah, books of their own in the KJV, as chapters of the longer Daniel. */
export function inDaniel(r: Ref, book = "DanGr"): Ref | undefined {
  const to = (chapter: number, by = 0): Ref => ({ ...r, book, chapter, verse: r.verse && r.verse + by, ...(r.verseEnd && { verseEnd: r.verseEnd + by }) });
  if (r.book === "Sus") return to(13);
  if (r.book === "Bel") return to(14);
  // "Winter and summer" (1:45) is a verse the others lack.
  return r.book === "PrAzar" && r.verse !== 45 ? to(3, r.verse < 45 ? 23 : 22) : undefined;
}

/** Where the KJV, whose numbers the verse index and the art use, has a verse of the Greek Esther or Daniel. */
export function kjvRef(r: Ref): Ref {
  const { chapter: c, verse: v } = r;
  const to = (book: string, chapter: number, by = 0): Ref => ({ ...r, book, chapter, verse: v && v + by, ...(r.verseEnd && { verseEnd: r.verseEnd + by }) });
  if (r.book === "DanGr") {
    if (c === 13) return to("Sus", 1);
    if (c === 14) return to("Bel", 1);
    if (c === 3 && v > 90) return to("Dan", 3, -67);
    if (c === 3 && v > 23) return to("PrAzar", 1, v < 68 ? -23 : -22);
    return to("Dan", c);
  }
  if (r.book === "AddEsth" && c <= 10 && !(c === 10 && v > 3)) {
    if (c === 4 && v > 28) return to("AddEsth", 14, -28);
    if (c === 4 && v > 17) return to("AddEsth", 13, -10);
    return to("Esth", c);
  }
  return r;
}

/** One name for a verse whichever form it was noted in, so a note on the Hebrew Daniel is found on the longer one. */
export function sameVerse(osis: string): string {
  const r = LONGER_OF[osis.slice(0, osis.indexOf("."))] ? parseOsis(osis) : undefined;
  return r ? osisOf(longerRef(r)) : osis;
}

/** The translations with both forms, whole. */
const BOTH_FORMS = new Set(["web"]);
let longer = false;

/** Set from the study store, before a page renders: which translation and shelves are being read. */
export function setReading(translation: string, shelves: readonly Shelf[]): void {
  longer = BOTH_FORMS.has(translation) && shelves.includes("deuterocanon");
}

/** A reference as the canon being read has it. */
export const shownRef = (r: Ref): Ref => (longer ? (inDaniel(r) ?? longerRef(r)) : r);

/** A reference a person typed: its numbers are already those of the canon being read ("Daniel 3:30"). */
export const typedRef = (r: Ref): Ref => (longer && LONGER_OF[r.book] ? { ...r, book: LONGER_OF[r.book] } : r);

export function bookName(osis: string): string {
  if (longer && GREEK_OF[osis]) return bookName(GREEK_OF[osis]);
  return BY_OSIS.get(osis)?.name ?? osis;
}

/** The shelves a new reader starts with: the Catholic canon. */
export const CATHOLIC_SHELVES: readonly Shelf[] = ["protestant", "deuterocanon"];

export const isCatholicCanon = (shelves: readonly Shelf[]) => shelves.length === CATHOLIC_SHELVES.length && CATHOLIC_SHELVES.every((s) => shelves.includes(s));

/** Where a Catholic Bible sets the deuterocanon: each run of books after the book it follows. */
const FOLLOWS: [after: string, books: string[]][] = [
  ["Neh", ["Tob", "Jdt"]],
  ["Esth", ["AddEsth", "1Macc", "2Macc"]],
  ["Song", ["Wis", "Sir"]],
  ["Lam", ["Bar", "EpJer"]],
  ["Dan", ["DanGr", "PrAzar", "Sus", "Bel"]],
];

/**
 * The order books are read in: the deuterocanon in its Catholic places.
 * books.json keeps its own order, which the verse index and the embeddings
 * are built on.
 */
export const READING_ORDER: readonly string[] = (() => {
  const moved = new Set(FOLLOWS.flatMap(([, books]) => books));
  const after = new Map(FOLLOWS);
  return BOOKS.filter((b) => !moved.has(b.osis)).flatMap((b) => [b.osis, ...(after.get(b.osis) ?? [])]);
})();

const PLACE = new Map(READING_ORDER.map((osis, i) => [osis, i]));

export const inReadingOrder = (books: readonly string[]): string[] => [...books].sort((a, b) => PLACE.get(a)! - PLACE.get(b)!);

const norm = (s: string) => s.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();

const ALIAS = (() => {
  const m = new Map<string, string>();
  for (const b of BOOKS) {
    m.set(norm(b.name), b.osis);
    m.set(norm(b.osis), b.osis);
    m.set(norm(b.code), b.osis);
    for (const a of b.aliases) m.set(norm(a), b.osis);
    // "1 John" also as "1john", "first john"
    const num = /^([123]) (.+)$/.exec(norm(b.name));
    if (num) {
      m.set(num[1] + num[2], b.osis);
      m.set(["first", "second", "third"][+num[1] - 1] + " " + num[2], b.osis);
    }
  }
  return m;
})();

export function resolveBook(name: string): string | undefined {
  const n = norm(name);
  return ALIAS.get(n) ?? ALIAS.get(n.replace(/ /g, ""));
}

/** A position in the text: verse 0 means "the whole chapter". */
export interface Ref {
  book: string;
  chapter: number;
  verse: number;
  /** Inclusive end verse of a range in the same chapter. */
  verseEnd?: number;
}

// A dangling dash ("Gen 1:1-", half typed) reads as the verse alone.
const REF_RE = /^\s*((?:[123]\s*)?[a-z][a-z .]*?)\s*(\d+)(?:(?:\s*[:.]\s*|\s+)(\d+)(?:\s*[-–]\s*(\d+)?)?)?\s*$/i;

/** Books of one chapter, where "Jude 3" means verse 3, as it is usually cited. */
const ONE_CHAPTER = new Set(["Obad", "Phlm", "2John", "3John", "Jude", "EpJer", "PrAzar", "Sus", "Bel", "PrMan", "AddPs"]);

/** "John 3:16", "ps 23", "1 cor 13:4-7" -> Ref, or undefined. */
export function parseRef(input: string): Ref | undefined {
  const m = REF_RE.exec(input);
  if (!m) return undefined;
  const osis = resolveBook(m[1]);
  if (!osis) return undefined;
  const ref: Ref = { book: osis, chapter: +m[2], verse: m[3] ? +m[3] : 0 };
  if (m[4] && +m[4] > ref.verse) ref.verseEnd = +m[4];
  if (!m[3] && ref.chapter > 1 && ONE_CHAPTER.has(osis)) return { book: osis, chapter: 1, verse: ref.chapter };
  return ref;
}

/** References separated by semicolons ("1 John 4:8; Rom 8:28"): all of them, or none if any part is not one. */
export function parseRefs(input: string): Ref[] {
  const parts = input.split(";").map((p) => p.trim()).filter(Boolean);
  const refs = parts.map(parseRef);
  return refs.length && refs.every(Boolean) ? (refs as Ref[]) : [];
}

/** "Gen.1.1" or "Gen.1.1-Gen.1.3" (OSIS) -> Ref. */
export function parseOsis(osis: string): Ref | undefined {
  const [a, z] = osis.split("-");
  const [b, c, v] = a.split(".");
  if (!BY_OSIS.has(b)) return undefined;
  const ref: Ref = { book: b, chapter: +c, verse: v ? +v : 0 };
  if (z) {
    const [zb, zc, zv] = z.split(".");
    if (zb === b && +zc === ref.chapter && +zv > ref.verse) ref.verseEnd = +zv;
  }
  return ref;
}

export function osisOf(r: Ref): string {
  return r.verse ? `${r.book}.${r.chapter}.${r.verse}` : `${r.book}.${r.chapter}`;
}

export function formatRef(at: Ref): string {
  const r = shownRef(at);
  const name = bookName(r.book);
  if (!r.verse) return `${name} ${r.chapter}`;
  return `${name} ${r.chapter}:${r.verse}${r.verseEnd ? `–${r.verseEnd}` : ""}`;
}

export function sameChapter(a: Ref, b: Ref): boolean {
  return a.book === b.book && a.chapter === b.chapter;
}
