// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Library: the churches' catechisms, confessions and theology, read
// beside the Bible and never as it. Built by scripts/data/works.mjs into
// /data/works.json (the catalogue) and /data/works/<work>/<part>.json, a big
// work cut into parts (the Summa by treatise) so opening it loads only the
// part read. Installed from Settings, Library (src/store/works.ts); read on
// the Library page. Public domain only, each with its sources (docs/STUDY.md).

import { useEffect, useState } from "react";
import { getJson } from "./bible";

export type Tradition = "early" | "catholic" | "lutheran" | "reformed" | "anglican" | "orthodox" | "baptist" | "methodist";

/** The traditions in the order they are shelved, each with a line on what its books are. */
export const TRADITIONS: { id: Tradition; label: string; line: string }[] = [
  { id: "early", label: "The early Church", line: "The fathers after the apostles, the ecumenical creeds, and the first monks." },
  { id: "catholic", label: "Catholic", line: "Scholastic theology and the catechisms of the Roman Church." },
  { id: "lutheran", label: "Lutheran", line: "The confessions gathered in the Book of Concord." },
  { id: "reformed", label: "Reformed", line: "Calvin, and the standards of the Presbyterian and Dutch churches." },
  { id: "anglican", label: "Anglican", line: "The doctrine of the Church of England." },
  { id: "orthodox", label: "Orthodox", line: "The teaching of the Eastern Church." },
  { id: "baptist", label: "Baptist", line: "The confession of the Particular Baptists of England." },
  { id: "methodist", label: "Methodist", line: "John Wesley's standard sermons." },
];

export interface WorkSection {
  title: string;
  sub?: string;
}

export interface WorkPart {
  id: string;
  title: string;
  sub?: string;
  words: number;
  /** The part's file, as built. */
  bytes: number;
  sections: WorkSection[];
}

export interface Work {
  id: string;
  tradition: Tradition;
  title: string;
  sub?: string;
  author?: string;
  translator?: string;
  /** The edition's year. */
  year: string;
  /** When the work itself was written, where it differs. */
  written?: string;
  sources: { label: string; url: string }[];
  licence: string;
  /** What it is, in a line or two. */
  gist: string;
  /** Said when only part of the work is here. */
  excerpt?: string;
  note?: string;
  /** A taste of the text for its card, readable before installing: where it is from, the heading over it, and its first paragraphs. */
  preview?: { from: string; head?: string; paras: string[] };
  words: number;
  bytes: number;
  parts: WorkPart[];
}

export interface PartText {
  sections: (WorkSection & { paras: string[] })[];
}

let catalogue: Promise<Work[]> | null = null;
const texts = new Map<string, Promise<PartText>>();

export function loadWorks(): Promise<Work[]> {
  catalogue ??= getJson<Work[]>("works.json");
  catalogue.catch(() => (catalogue = null));
  return catalogue;
}

export function loadPart(work: string, part: string): Promise<PartText> {
  const key = `${work}/${part}`;
  let p = texts.get(key);
  if (!p) {
    p = getJson<PartText>(`works/${key}.json`);
    p.catch(() => texts.delete(key));
    texts.set(key, p);
  }
  return p;
}

/**
 * Fetch every part of a work, reporting the share of its bytes done. The
 * texts are built with the app (`pnpm data:works`), so installing checks each
 * file is there and keeps it loaded; nothing is fetched from the source.
 */
export async function fetchWork(w: Work, progress: (frac: number) => void): Promise<void> {
  let done = 0;
  progress(0);
  for (const p of w.parts) {
    await loadPart(w.id, p.id);
    done += p.bytes;
    progress(w.bytes ? done / w.bytes : 1);
  }
}

/** "Thomas Aquinas, translated by the Fathers of the English Dominican Province, 1920". */
export function workByline(w: Pick<Work, "author" | "translator" | "year">): string {
  return [w.author, w.translator && `translated by ${w.translator}`, w.year].filter(Boolean).join(", ");
}

/** A size as a reader says it: "30 KB", "1.0 MB", "12 MB". */
export function size(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

/** The century a work was written in, from the first year its date names ("1265 to 1274" is the 13th). */
export function centuryOf(w: Pick<Work, "written" | "year">): number {
  const y = Number(/\d{3,4}/.exec(w.written ?? w.year)?.[0] ?? 0);
  return Math.floor((y - 1) / 100) + 1;
}

/** "1st century", "13th century", "21st century". */
export function centuryLabel(c: number): string {
  const end = c % 100 >= 11 && c % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[c % 10] ?? "th";
  return `${c}${end} century`;
}

/** Whether every word of a search is in the work's title, author, translator, gist or tradition. */
export function matches(w: Work, query: string): boolean {
  const hay = [w.title, w.sub, w.author, w.translator, w.gist, w.tradition, TRADITIONS.find((t) => t.id === w.tradition)?.label, w.written, w.year].join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((q) => hay.includes(q));
}

/** "2.2 million words", "186,000 words", "4,900 words". */
export function wordCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} million words`;
  if (n >= 10_000) return `${(Math.round(n / 1000) * 1000).toLocaleString("en")} words`;
  return `${(Math.round(n / 100) * 100).toLocaleString("en")} words`;
}

/** The sections of every part in reading order, as [part, section] pairs: for turning past a part's end. */
export function step(w: Work, part: number, section: number, by: 1 | -1): [number, number] | null {
  const s = section + by;
  if (s >= 0 && s < w.parts[part].sections.length) return [part, s];
  const p = part + by;
  if (p < 0 || p >= w.parts.length) return null;
  return [p, by === 1 ? 0 : w.parts[p].sections.length - 1];
}

/** A paragraph's kind: a heading inside a section ("## "), a catechism's question ("Q. ") or answer ("A. "), or prose. */
export function paraKind(p: string): { kind: "heading" | "question" | "answer" | "prose"; text: string } {
  if (p.startsWith("## ")) return { kind: "heading", text: p.slice(3) };
  if (p.startsWith("Q. ")) return { kind: "question", text: p.slice(3) };
  if (p.startsWith("A. ")) return { kind: "answer", text: p.slice(3) };
  return { kind: "prose", text: p };
}

/** The catalogue once loaded, or the error that it is not built. */
export function useWorkCatalogue(): [Work[] | null, string | null] {
  const [works, setWorks] = useState<Work[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadWorks().then(setWorks, (e: Error) => setError(e.message));
  }, []);
  return [works, error];
}

/** A passage found in a work: where it is, and the words around the match. */
export interface TextHit {
  work: string;
  part: number;
  section: number;
  para: number;
  before: string;
  match: string;
  after: string;
}

/**
 * Exact search (case aside) through the given works, part by part, reporting
 * what is found as it goes; stops at `max`. Returns a function that cancels it.
 */
export function searchWorks(works: Work[], query: string, max: number, onHits: (hits: TextHit[], done: boolean) => void): () => void {
  const q = query.trim().toLowerCase();
  let live = true;
  void (async () => {
    const out: TextHit[] = [];
    for (const w of works)
      for (const [pi, part] of w.parts.entries()) {
        if (out.length >= max) break;
        const t = await loadPart(w.id, part.id).catch(() => null);
        if (!live) return;
        t?.sections.forEach((sec, si) =>
          sec.paras.forEach((para, k) => {
            if (out.length >= max) return;
            const text = paraKind(para).text;
            const at = text.toLowerCase().indexOf(q);
            if (at < 0) return;
            out.push({
              work: w.id,
              part: pi,
              section: si,
              para: k,
              before: (at > 60 ? "..." : "") + text.slice(Math.max(0, at - 60), at),
              match: text.slice(at, at + q.length),
              after: text.slice(at + q.length, at + q.length + 80) + (text.length > at + q.length + 80 ? "..." : ""),
            });
          }),
        );
        onHits([...out], false);
      }
    if (live) onHits(out, true);
  })();
  return () => {
    live = false;
  };
}
