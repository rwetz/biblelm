// The verse store. Texts are compact JSON built by scripts/data/build-bible.mjs
// and served from /data (Vite's public/ in dev, the bundle in a release), so
// reading and searching need no backend at all. Each translation keeps its own
// versification; the KJV index (refs.json) is the spine that cross references,
// topics and embeddings key on. A companion text (1 Enoch in Charles's
// translation) is one book no translation has: every translation borrows it,
// so it reads and searches beside any of them, credited to its own source.

import { fetchData, fetchJson } from "@nexis/design";
import { book, BOOKS, type Ref, type Shelf } from "./canon";

export interface TranslationMeta {
  id: string;
  name: string;
  abbr: string;
  language: string;
  year: string;
  note: string;
  books: string[];
  verses: number;
  source: string;
  licence: string;
  /** Has a Strong's word list (bible/<id>.strongs.json). */
  strongs?: boolean;
  /** Marks the words of Christ (⸢ … ⸣ in the printed text). */
  redLetter?: boolean;
  /** First 16 hex digits of the SHA-256 of the text: which edition, exactly. */
  hash?: string;
  /** A book or two read beside every translation, never chosen as one. */
  companion?: boolean;
}

interface ChapterData {
  c: number;
  v: [number, string][];
}
interface BookData {
  osis: string;
  chapters: ChapterData[];
}
interface TranslationData extends Omit<TranslationMeta, "books" | "verses" | "source" | "licence" | "strongs" | "redLetter" | "hash" | "companion"> {
  books: BookData[];
}

export interface Verse {
  book: string;
  chapter: number;
  verse: number;
  /** As printed: may hold [supplied words] and ⸢words of Christ⸣. */
  raw: string;
  /** Plain text for search and display without markup. */
  text: string;
  /** Starts a paragraph (pilcrow in the source). */
  para: boolean;
  /** The text without accents, where it has any (Charles's "Azâzêl"), for exact search. */
  folded?: string;
}

export class Translation {
  readonly meta: TranslationMeta;
  private readonly byBook = new Map<string, Map<number, Verse[]>>();
  /** Books borrowed from a companion text, with whose they are. */
  private readonly borrowed = new Map<string, TranslationMeta>();
  /** Every verse, canonical order, borrowed books last. */
  readonly verses: Verse[] = [];
  /** This translation's own verses, without borrowed books. */
  readonly ownVerses: Verse[] = [];

  constructor(meta: TranslationMeta, data: TranslationData) {
    this.meta = meta;
    this.add(data.books);
    this.ownVerses = [...this.verses];
  }

  private add(books: BookData[], from?: TranslationMeta) {
    for (const b of books) {
      if (this.byBook.has(b.osis)) continue;
      const chapters = new Map<number, Verse[]>();
      for (const ch of b.chapters) {
        const list = ch.v.map(([v, raw]) => toVerse(b.osis, ch.c, v, raw));
        chapters.set(ch.c, list);
        this.verses.push(...list);
      }
      this.byBook.set(b.osis, chapters);
      if (from) this.borrowed.set(b.osis, from);
    }
  }

  /** Read a companion's books beside this translation's own. */
  borrow(companion: TranslationMeta, data: { books: BookData[] }) {
    this.add(data.books, companion);
  }

  /** Whose texts these verses are, after "in": "the KJV", "1 Enoch (R. H. Charles)", or both. */
  textsOf(verses: readonly Verse[]): string {
    const metas = new Set((verses.length ? verses : [undefined]).map((v) => (v ? this.sourceOf(v.book) : this.meta)));
    return [...metas].map((m) => (m === this.meta ? `the ${m.abbr}` : m.name)).join(" and ");
  }

  /** Whose text this book is: this translation's, or the companion it borrowed it from. */
  sourceOf(osis: string): TranslationMeta {
    return this.borrowed.get(osis) ?? this.meta;
  }

  hasBook(osis: string): boolean {
    return this.byBook.has(osis);
  }

  /** Canonical order, borrowed books in their place. */
  books(): string[] {
    return BOOKS.map((b) => b.osis).filter((osis) => this.byBook.has(osis));
  }

  chapters(osis: string): number[] {
    return [...(this.byBook.get(osis)?.keys() ?? [])];
  }

  chapter(osis: string, c: number): Verse[] {
    return this.byBook.get(osis)?.get(c) ?? [];
  }

  /**
   * Where a passage of the Greek Esther or Daniel is in this text. The KJV,
   * whose numbers the verse index uses, prints the additions as books of
   * their own (Susanna); the WEB and the Douay-Rheims print them in place
   * (Daniel 13). Any other reference comes back as it was.
   */
  resolve(r: Ref): Ref {
    if (this.hasBook(r.book)) return r;
    const at = inPlace(r, (b) => this.hasBook(b));
    return at && this.chapter(at.book, at.chapter).length ? at : r;
  }

  /**
   * A verse of the Greek Esther or Daniel that only tells again what this
   * text's Hebrew one already has, so a search or a count takes it once.
   */
  repeats(v: Verse): boolean {
    const hebrew = GREEK_OF[v.book];
    return !!hebrew && this.hasBook(hebrew) && !isAddition(v);
  }

  verse(at: Ref): Verse | undefined {
    const r = this.resolve(at);
    return this.chapter(r.book, r.chapter).find((v) => v.verse === r.verse);
  }

  /** The verses a ref covers (a whole chapter when verse is 0). */
  range(at: Ref): Verse[] {
    const r = this.resolve(at);
    const ch = this.chapter(r.book, r.chapter);
    if (!r.verse) return ch;
    const end = r.verseEnd ?? r.verse;
    return ch.filter((v) => v.verse >= r.verse && v.verse <= end);
  }

  /** The verses on these shelves, each passage once (see `repeats`). */
  onShelves(shelves: ReadonlySet<Shelf>): Verse[] {
    return this.verses.filter((v) => !this.repeats(v) && shelves.has(book(v.book)?.shelf ?? "protestant"));
  }
}

/** The Greek form of a book, and the Hebrew one it retells. */
export const GREEK_OF: Record<string, string> = { AddEsth: "Esth", DanGr: "Dan" };

/** Whether a verse of the Greek Esther or Daniel is, or holds, one of the additions. */
function isAddition({ book: b, chapter: c, verse: v }: Verse): boolean {
  if (b === "DanGr") return c > 12 || (c === 3 && v >= 24 && v <= 90);
  // The WEB sets Esther's additions inside the verses they follow; the KJV
  // gathers them from 10:4 on.
  return c > 10 || (c === 10 && v > 3) || (c === 4 && v > 17) || (c === 1 && v === 1) || (c === 3 && v === 13) || (c === 5 && v === 1) || (c === 8 && v === 13);
}

/** A KJV reference to one of the additions, as a text that prints them in place numbers it. */
function inPlace(r: Ref, has: (book: string) => boolean): Ref | undefined {
  const daniel = has("DanGr") ? "DanGr" : "Dan";
  const move = (book: string, chapter: number, by = 0): Ref => ({ ...r, book, chapter, ...(r.verse && { verse: r.verse + by }), ...(r.verseEnd && { verseEnd: r.verseEnd + by }) });
  if (r.book === "Sus") return move(daniel, 13);
  if (r.book === "Bel") return move(daniel, 14);
  // The song of the three: "winter and summer" (1:45) is a verse the others lack.
  if (r.book === "PrAzar" && r.verse !== 45) return move(daniel, 3, r.verse < 45 ? 23 : 22);
  if (r.book === "AddEsth") return move("Esth", r.chapter);
  return undefined;
}

const SUPPLIED = /\[([^\]]*)\]/g;

function toVerse(bookId: string, chapter: number, verse: number, raw: string): Verse {
  const para = raw.startsWith("¶");
  const body = para ? raw.slice(1).trimStart() : raw;
  const text = body.replace(SUPPLIED, "$1").replace(WJ, "").replace(/¶\s*/g, "").replace(/\s+/g, " ").trim();
  const folded = /[^\p{ASCII}\p{P}]/u.test(text) ? foldAccents(text) : text;
  return { book: bookId, chapter, verse, raw: body, text, para, ...(folded !== text && { folded }) };
}

/** "Azâzêl" -> "Azazel": accents off, letters kept. */
export const foldAccents = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");

export const WJ_OPEN = "⸢";
export const WJ_CLOSE = "⸣";
const WJ = /[⸢⸣]/g;

export interface Run {
  text: string;
  /** A word the translators supplied (KJV italics). */
  supplied: boolean;
  /** Spoken by Christ (red letter). */
  wj: boolean;
}

/** Split printed text into runs: plain, supplied words (italics), words of Christ. */
export function runs(raw: string): Run[] {
  const out: Run[] = [];
  let supplied = false;
  let wj = false;
  let buf = "";
  const push = () => {
    if (buf) out.push({ text: buf, supplied, wj });
    buf = "";
  };
  for (const ch of raw.replace(/¶\s*/g, "")) {
    if (ch === "[" || ch === "]" || ch === WJ_OPEN || ch === WJ_CLOSE) {
      push();
      if (ch === "[") supplied = true;
      else if (ch === "]") supplied = false;
      else wj = ch === WJ_OPEN;
    } else buf += ch;
  }
  push();
  return out;
}

/** Plain text of a verse, markup removed. */
export const plainText = (raw: string) => runs(raw).map((r) => r.text).join("").trim();

/**
 * A verse quoted on its own can stop mid-sentence (Galatians 5:22 ends
 * "faith,"), so read on, at most three more verses, until the sentence ends.
 */
export function wholeSentence(verse: (r: Ref) => { raw: string } | undefined, start: Ref): { ref: Ref; verses: { n: number; raw: string }[] } {
  const verses: { n: number; raw: string }[] = [];
  for (let n = start.verse || 1; verses.length < 4; n++) {
    const v = verse({ ...start, verse: n });
    if (!v) break;
    verses.push({ n, raw: v.raw });
    if (/[.?!][)'"’”]*$/.test(plainText(v.raw))) break;
  }
  const last = verses[verses.length - 1]?.n;
  return { ref: last && last !== start.verse ? { ...start, verseEnd: last } : start, verses };
}

// ── loading ───────────────────────────────────────────────────────────────

const BASE = `${import.meta.env.BASE_URL}data`;

export function getJson<T>(path: string): Promise<T> {
  return fetchJson<T>(`${BASE}/${path}`);
}

export async function getBinary(path: string): Promise<ArrayBuffer> {
  return (await fetchData(`${BASE}/${path}`)).arrayBuffer();
}

let catalog: Promise<TranslationMeta[]> | null = null;
const loaded = new Map<string, Promise<Translation>>();
const companions = new Map<string, Promise<TranslationData>>();

function companionData(id: string): Promise<TranslationData> {
  let p = companions.get(id);
  if (!p) {
    p = getJson<TranslationData>(`bible/${id}.json`);
    p.catch(() => companions.delete(id));
    companions.set(id, p);
  }
  return p;
}

function listAll(): Promise<TranslationMeta[]> {
  catalog ??= getJson<TranslationMeta[]>("translations.json");
  return catalog;
}

/** The translations a person can choose; companion texts are not among them. */
export async function listTranslations(): Promise<TranslationMeta[]> {
  return (await listAll()).filter((m) => !m.companion);
}

export function loadTranslation(id: string): Promise<Translation> {
  let p = loaded.get(id);
  if (!p) {
    p = (async () => {
      const metas = await listAll();
      const meta = metas.find((m) => m.id === id && !m.companion);
      if (!meta) throw new Error(`Unknown translation "${id}"`);
      const t = new Translation(meta, await getJson<TranslationData>(`bible/${id}.json`));
      for (const c of metas.filter((m) => m.companion)) t.borrow(c, await companionData(c.id));
      return t;
    })();
    p.catch(() => loaded.delete(id));
    loaded.set(id, p);
  }
  return p;
}

// ── the KJV verse index ───────────────────────────────────────────────────

export interface VerseIndex {
  refs: string[];
  of: (osis: string) => number | undefined;
  ref: (i: number) => Ref;
}

let index: Promise<VerseIndex> | null = null;

export function loadIndex(): Promise<VerseIndex> {
  index ??= getJson<string[]>("refs.json").then((refs) => {
    const map = new Map(refs.map((r, i) => [r, i]));
    return {
      refs,
      of: (osis: string) => map.get(osis),
      ref: (i: number) => {
        const [b, c, v] = refs[i].split(".");
        return { book: b, chapter: +c, verse: +v };
      },
    };
  });
  return index;
}

/** For tests: forget everything loaded. */
export function resetBibleCache(): void {
  catalog = null;
  index = null;
  loaded.clear();
  companions.clear();
}
