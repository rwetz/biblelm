// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Scripture cited in the Library's works, found in their text so the reader
// can open each verse. Old books cite in many hands: "Rom. 14:8" (Heidelberg),
// "2 Cor. 10, 4" (Augsburg), "Acts xviii. 25" (Philaret, a Roman chapter),
// "Coloss. i. 5", "(Ecclus. 3:22)" (the Summa). Rules, not guesses: a book
// must resolve to one book of the canon (its aliases, or a prefix of only one
// book's name), and the chapter and verse must be numbers.

import { BOOKS, resolveBook, type Ref } from "./canon";

export interface Cite {
  start: number;
  end: number;
  ref: Ref;
}

const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };

/** "xviii" -> 18, or NaN if it is not a well-formed small numeral. */
export function roman(s: string): number {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = ROMAN[s[i]!], next = ROMAN[s[i + 1]!] ?? 0;
    if (!v) return NaN;
    total += v < next ? -v : v;
  }
  return total > 0 && total <= 150 ? total : NaN;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const NAMES = BOOKS.map((b) => ({ osis: b.osis, names: [b.name, ...b.aliases].map(norm) }));
const cache = new Map<string, string | null>();

/** A cited book ("Coloss", "1 Cor", "II Thess", "Ecclus") as one OSIS id, or null. */
export function citedBook(raw: string): string | null {
  const key = raw.trim();
  if (cache.has(key)) return cache.get(key)!;
  const numbered = /^(I{1,3}|[123])\s*(.+)$/.exec(key);
  const lead = numbered ? String(numbered[1]!.startsWith("I") ? numbered[1]!.length : +numbered[1]!) : "";
  const name = numbered ? numbered[2]! : key;
  let osis = resolveBook(`${lead ? lead + " " : ""}${name}`) ?? null;
  if (!osis && name.length >= 3) {
    // A prefix of exactly one book's name or alias.
    const want = norm(lead + name);
    const hits = new Set(NAMES.filter((b) => b.names.some((n) => n.startsWith(want))).map((b) => b.osis));
    osis = hits.size === 1 ? [...hits][0]! : null;
  }
  cache.set(key, osis);
  return osis;
}

// [1-3 or I-III ]Book[.] chapter (arabic or roman) [.:,] verse [- verse]
const CITE = /\b((?:[123]|I{1,3})\s?)?([A-Z][a-z]{1,11})\.?\s?(\d{1,3}|[ivxlc]{1,7})\s?[:.,]\s?(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?\b/g;

/** Every verse cited in a paragraph, in order, with where it sits in the text. */
export function findCites(text: string): Cite[] {
  const out: Cite[] = [];
  for (const m of text.matchAll(CITE)) {
    const osis = citedBook(`${m[1] ?? ""}${m[2]}`);
    if (!osis) continue;
    const chapter = /^\d/.test(m[3]!) ? +m[3]! : roman(m[3]!);
    const verse = +m[4]!;
    if (!chapter || !verse) continue;
    const ref: Ref = { book: osis, chapter, verse };
    if (m[5] && +m[5] > verse) ref.verseEnd = +m[5];
    out.push({ start: m.index!, end: m.index! + m[0].length, ref });
  }
  return out;
}

/** Where a work cites a verse: the work, its part and section (indexes), the paragraph, and that paragraph's words. */
export interface Citing {
  work: string;
  part: number;
  section: number;
  para: number;
  title: string;
  text: string;
  /** The verse or verses cited there. */
  verse: number;
  verseEnd?: number;
}

let built: { key: string; index: Promise<Map<string, Citing[]>> } | null = null;

const at = (book: string, chapter: number) => `${book}.${chapter}`;

/**
 * Every citation in the installed works, by book and chapter. Built once per
 * set of installed works (their parts are already fetched when installed),
 * one part at a time, yielding between parts so the page stays responsive.
 */
export function citationIndex(works: { id: string; parts: { id: string; sections: { title: string }[] }[] }[], loadPart: (work: string, part: string) => Promise<{ sections: { title: string; paras: string[] }[] }>): Promise<Map<string, Citing[]>> {
  const key = works.map((w) => w.id).join(",");
  if (built?.key === key) return built.index;
  const index = (async () => {
    const out = new Map<string, Citing[]>();
    for (const w of works)
      for (const [p, part] of w.parts.entries()) {
        const text = await loadPart(w.id, part.id).catch(() => null);
        if (!text) continue;
        text.sections.forEach((s, si) =>
          s.paras.forEach((para, pi) => {
            for (const c of findCites(para)) {
              const k = at(c.ref.book, c.ref.chapter);
              const list = out.get(k) ?? [];
              // A line of proof texts says less than the answer it proves: show that.
              const words = /^Proofs?:/.test(para) && pi > 0 ? s.paras[pi - 1]! : para;
              list.push({ work: w.id, part: p, section: si, para: pi, title: s.title, text: words, verse: c.ref.verse, verseEnd: c.ref.verseEnd });
              out.set(k, list);
            }
          }),
        );
        await new Promise((r) => setTimeout(r, 0));
      }
    return out;
  })();
  built = { key, index };
  return index;
}

/** The places that cite a verse (or a passage that takes it in), one per paragraph. */
export function citingVerse(index: Map<string, Citing[]>, ref: Ref): Citing[] {
  const seen = new Set<string>();
  return (index.get(at(ref.book, ref.chapter)) ?? []).filter((c) => {
    const { verse, verseEnd } = c;
    if (ref.verse < verse || ref.verse > (verseEnd ?? verse)) return false;
    const k = `${c.work}/${c.part}/${c.section}/${c.para}`;
    return !seen.has(k) && !!seen.add(k);
  });
}
