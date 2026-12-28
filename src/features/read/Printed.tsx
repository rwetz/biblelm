// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The printed Bible's furniture, chosen side by side on /compare.html (the
// printed Bible round): the cross references in a column between the two of
// text, notes in the margin or at the foot, a running head, a folio and a
// catchword, a book's ending, a framed initial, and a chapter inked in as it
// turns. Read sets them; Settings previews them.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn, useTheme } from "@nexis/design";
import { Dither, Ornament } from "@/art/Art";
import { ornamentSrc, type OrnamentName } from "@/art/ornaments";
import type { Verse } from "@/lib/bible";
import { GREEK_OF, kjvRef, osisOf, parseOsis, sameVerse, shownRef, type Ref } from "@/lib/canon";
import { useStill } from "@/lib/power";
import { loadGraph, type Graph } from "@/lib/xrefs";
import { noteSpans, type Note } from "@/store/notebooks";
import { useStudy } from "@/store/study";

/** Lower-case roman numerals, as a folio prints a chapter: i, xiv, cl. */
export function roman(n: number): string {
  const t: [number, string][] = [[100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
  let s = "";
  for (const [v, r] of t)
    while (n >= v) {
      s += r;
      n -= v;
    }
  return s;
}

// ── cross references ─────────────────────────────────────────────────────────

/** "Prov 8.22", "1 John 1.1–3": a reference as a centre column prints it, short. */
export function shortRef(from: Ref, to?: Ref): string {
  const r = shownRef(from);
  const end = to && shownRef(to);
  const b = (r === from ? r.book : from.book).replace(/^(\d)/, "$1 ");
  const tail = end && (end.chapter !== r.chapter || end.verse !== r.verse) ? `–${end.chapter !== r.chapter ? `${end.chapter}.` : ""}${end.verse}` : "";
  return `${b} ${r.chapter}.${r.verse}${tail}`;
}

/** The fewest votes a reference needs to be printed beside its verse: the graph's long tail is left to the verse panel. */
const MIN_VOTES = 8;

/** The strongest few cross references out of each verse, by verse number; loads the graph only when `on`. */
export function useChapterRefs(verses: readonly Verse[], on: boolean, max = 2): Map<number, string[]> {
  const [g, setG] = useState<Graph | null>(null);
  useEffect(() => {
    if (on) loadGraph().then(setG, () => {});
  }, [on]);
  return useMemo(() => {
    const out = new Map<number, string[]>();
    if (!g || !on) return out;
    for (const v of verses) {
      const i = g.index.of(osisOf(v));
      if (i === undefined) continue;
      const links = g.out(i).filter((l) => l.votes >= MIN_VOTES).slice(0, max);
      if (links.length) out.set(v.verse, links.map((l) => shortRef(g.index.ref(l.to), g.index.ref(l.toEnd))));
    }
    return out;
  }, [g, on, verses, max]);
}

// ── notes ────────────────────────────────────────────────────────────────────

/** A note's body as a line for the margin: its first words, without the marks of Markdown. */
export function gloss(body: string, max = 160): string {
  const flat = body.replace(/[#>*_`[\]]/g, "").replace(/\(\S+?\)/g, "").replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max).replace(/\s+\S*$/, "")}…` : flat;
}

/** A noted verse as the form of Esther or Daniel on the page numbers it. */
function onForm(osis: string, book: string): string {
  if (GREEK_OF[book]) return sameVerse(osis);
  const r = GREEK_OF[osis.slice(0, osis.indexOf("."))] === book ? parseOsis(osis) : undefined;
  return r ? osisOf(kjvRef(r)) : osis;
}

/** This chapter's notes in one notebook, each at the verse where its last run ends, in verse order. */
export function chapterNotes(notes: readonly Note[], notebook: string | null, book: string, chapter: number): { note: Note; verse: number }[] {
  if (!notebook) return [];
  const prefix = `${book}.${chapter}.`;
  const out: { note: Note; verse: number }[] = [];
  for (const n of notes) {
    if (n.notebook !== notebook) continue;
    const ends = noteSpans(n).map((s) => onForm(s.end ?? s.start, book)).filter((o) => o.startsWith(prefix));
    const last = ends[ends.length - 1];
    if (last) out.push({ note: n, verse: +last.slice(prefix.length) });
  }
  return out.sort((a, b) => a.verse - b.verse || a.note.created - b.note.created);
}

/** The letter a note is marked by at the foot of the chapter: a to z, then aa. */
export const noteLetter = (i: number) => (i < 26 ? String.fromCharCode(97 + i) : String.fromCharCode(97 + Math.floor(i / 26) - 1) + String.fromCharCode(97 + (i % 26)));

// ── setting things beside their verses ───────────────────────────────────────

export interface VerseTop {
  top: number;
  /** Which half of the page the verse starts in. */
  side: "left" | "right";
}

/** A band down the page that nothing beside the text is set in: a picture, top to foot. */
export type Band = [number, number];

/**
 * Where each verse starts, measured from the top of `box`, and the bands its
 * pictures take, kept current as the box reflows.
 */
export function useVerseTops(box: React.RefObject<HTMLElement | null>, key: string, on: boolean): { tops: Map<number, VerseTop>; bands: Band[] } {
  const [tops, setTops] = useState<{ tops: Map<number, VerseTop>; bands: Band[] }>({ tops: new Map(), bands: [] });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !on) return;
    let raf = 0;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const mid = r.left + r.width / 2;
      const m = new Map<number, VerseTop>();
      el.querySelectorAll<HTMLElement>("[data-v]").forEach((s) => {
        const rect = s.getClientRects()[0] ?? s.getBoundingClientRect();
        m.set(+s.dataset.v!, { top: rect.top - r.top, side: rect.left < mid ? "left" : "right" });
      });
      const bands: Band[] = [];
      el.querySelectorAll<HTMLElement>("figure").forEach((f) => {
        const fr = f.getBoundingClientRect();
        // Only a picture across the middle of the page is in the way; one at a side (the portrait) is not.
        if (fr.left < mid && fr.right > mid) bands.push([fr.top - r.top - 6, fr.bottom - r.top + 6]);
      });
      setTops({ tops: m, bands: bands.sort((a, b) => a[0] - b[0]) });
    };
    const soon = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    measure();
    document.fonts?.ready.then(soon);
    const ro = new ResizeObserver(soon);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [box, key, on]);
  return tops;
}

/**
 * A strip of notes, each set level with its verse and pushed down only as far
 * as the one above needs. `avoid` are bands (pictures across the middle of
 * the page) that nothing is set in: a note that would fall in one goes under it.
 */
export function Rail({ items, avoid = [], className, style }: { items: { key: string | number; top: number; node: React.ReactNode }[]; avoid?: Band[]; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const sorted = useMemo(() => [...items].sort((a, b) => a.top - b.top), [items]);
  useLayoutEffect(() => {
    let y = -Infinity;
    // Nothing runs on past the foot of the text: what would is left to the verse panel.
    const max = ref.current?.offsetHeight ?? Infinity;
    for (const el of Array.from(ref.current?.children ?? []) as HTMLElement[]) {
      let t = Math.max(+el.dataset.top!, y);
      const h = el.offsetHeight;
      for (const [a, b] of avoid) if (t + h > a && t < b) t = b;
      const fits = t + h <= max;
      el.style.top = `${t}px`;
      el.style.visibility = fits ? "" : "hidden";
      if (fits) y = t + h + 6;
    }
  });
  return (
    <div ref={ref} className={cn("pointer-events-none absolute inset-y-0", className)} style={style}>
      {sorted.map((i) => (
        <div key={i.key} data-top={i.top} className="pointer-events-auto absolute inset-x-0">
          {i.node}
        </div>
      ))}
    </div>
  );
}

/** One verse's references as the centre column prints them: its number in rubric, the references in italic. */
export function RefsEntry({ verse, refs }: { verse: number; refs: string[] }) {
  return (
    <p className="font-garamond text-[0.7rem] leading-[1.35] text-muted-foreground">
      <span className="text-brand">{verse}</span> <span className="italic">{refs.join("; ")}</span>
    </p>
  );
}

/** A pointing hand, drawn small for the margin. */
export function Manicule({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 10" className={cn("mr-1 inline h-[0.7em] w-auto align-baseline text-brand", className)} fill="currentColor" aria-hidden>
      <path d="M0 3.2h11.5c.9 0 1.6-.6 1.6-1.3S12.4.6 11.5.6H8.2C9 .2 9.6 0 10.3 0H16c2.2 0 4 1.8 4 4v1.6C20 8 18.2 10 16 10h-5.4c-.9 0-1.5-.6-1.5-1.3 0-.4.1-.7.4-.9-.6-.2-1-.7-1-1.3 0-.4.2-.8.5-1-.5-.2-.8-.7-.8-1.2V4.8H0z" />
    </svg>
  );
}

/** A note in the margin: a pointing hand, then its first words in italic. */
export function MarginNote({ text, onOpen, side }: { text: string; onOpen?: () => void; side: "left" | "right" }) {
  return (
    <button type="button" onClick={onOpen} className={cn("block w-full font-garamond text-[0.8rem] italic leading-snug text-muted-foreground hover:text-foreground", side === "left" ? "text-right" : "text-left")}>
      <Manicule />
      {text}
    </button>
  );
}

/** The notes gathered under the chapter, each after the letter that marks its verse. */
export function FootNotes({ items, onOpen }: { items: { key: string; letter: string; verse: number; text: string }[]; onOpen?: (verse: number) => void }) {
  if (!items.length) return null;
  return (
    <ol className="mt-6 gap-12 border-t border-border/70 pt-3 font-garamond text-sm italic text-muted-foreground @3xl:columns-2" aria-label="Your notes on this chapter">
      {items.map((n) => (
        <li key={n.key} className="mb-1 break-inside-avoid">
          <button type="button" className="text-left hover:text-foreground" onClick={() => onOpen?.(n.verse)}>
            <span className="not-italic text-brand">{n.letter}</span> <span className="not-italic">{n.verse}</span> {n.text}
          </button>
        </li>
      ))}
    </ol>
  );
}

// ── a book's ending ──────────────────────────────────────────────────────────

/**
 * The book's last verses narrowing to a point, as the last paragraph of a
 * printed book was set: two floats cut on the slant. Their height is found by
 * halving, the shortest at which the text still ends inside them, so the
 * point lands on the last line.
 */
export function Taper({ children, className }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const t = text.current;
    if (!el || !t) return;
    const floats = Array.from(el.querySelectorAll<HTMLElement>("[data-float]"));
    const fit = () => {
      const set = (h: number) => floats.forEach((f) => (f.style.height = `${h}px`));
      const ends = (h: number) => {
        set(h);
        const rects = t.getClientRects();
        if (!rects.length) return true;
        return rects[rects.length - 1].bottom - el.getBoundingClientRect().top <= h;
      };
      set(0);
      const plain = t.getBoundingClientRect().height;
      let lo = plain;
      let hi = plain * 3;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        if (ends(mid)) hi = mid;
        else lo = mid;
      }
      set(hi);
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);
  const side = (s: "left" | "right") => (
    <div aria-hidden data-float style={{ float: s, width: "50%", shapeOutside: s === "left" ? "polygon(0 0, 0 100%, 100% 100%)" : "polygon(100% 0, 100% 100%, 0 100%)" }} />
  );
  return (
    <div ref={box} className={cn("mx-auto flow-root max-w-[38rem] hyphens-auto", className)} style={{ textAlign: "center" }}>
      {side("left")}
      {side("right")}
      <span ref={text}>{children}</span>
    </div>
  );
}

/** Under a tapered ending: the book's cross and a line in small capitals saying whose end it is. */
export function TaperMark({ mark, name }: { mark: OrnamentName; name: string }) {
  return (
    <div className="mb-10 mt-5 flex flex-col items-center gap-2">
      <Ornament name={mark} className="h-14 text-foreground" />
      <p className="font-garamond text-xs uppercase tracking-[0.2em] text-muted-foreground">The end of {name}</p>
    </div>
  );
}

/** The other ending: the book's cross large between hairlines, and Finis. */
export function Finis({ mark, className }: { mark: OrnamentName; className?: string }) {
  return (
    <div className={cn("my-10", className)}>
      <div aria-hidden className="flex items-center justify-center gap-4 text-muted-foreground">
        <span className="h-px w-24 bg-current" />
        <Ornament name={mark} className="h-20 text-foreground" />
        <span className="h-px w-24 bg-current" />
      </div>
      <p className="mt-2 text-center font-blackletter text-3xl text-foreground">Finis</p>
    </div>
  );
}

// ── the chapter's initial ────────────────────────────────────────────────────

/**
 * The initial of a chapter with no picture of its own: the rubric letter in a
 * ruled square, the book's mark faint behind it. A span, as it sits in a
 * paragraph; the mark is dithered inline for the same reason.
 */
export function FramedCap({ letter, mark }: { letter: string; mark: OrnamentName }) {
  const dark = useTheme().resolvedMode === "dark";
  const off = useStudy((s) => s.illustrations === "off" || !s.ornaments);
  const src = useMemo(() => ornamentSrc(mark, dark), [mark, dark]);
  return (
    <span className="dropcap framed" aria-hidden>
      {!off && <Dither inline src={src} dot={1} reveal={false} focusY={50} className="absolute inset-[0.08em] -z-10 text-foreground opacity-20" />}
      {letter}
    </span>
  );
}

// ── the running head ─────────────────────────────────────────────────────────

/** A printed book's running head: the book on the left, the chapter on the right, in small capitals over a rule. Sticks at the top of its scroller. */
export function RunningHead({ show, left, right, maxWidth }: { show: boolean; left: string; right: string; maxWidth: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none sticky top-0 z-10 h-0 transition-opacity duration-300", show ? "opacity-100" : "opacity-0")}>
      <div className="bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex items-baseline justify-between gap-4 border-b border-border/70 px-(--gutter) pb-1 pt-2 font-garamond text-xs uppercase tracking-[0.18em] text-muted-foreground" style={{ maxWidth }}>
          <span className="truncate">{left}</span>
          <span className="truncate text-right">{right}</span>
        </div>
      </div>
    </div>
  );
}

/** Whether `el` has scrolled up out of `root`: the running head comes in once the masthead has gone by. */
export function usePast(el: React.RefObject<HTMLElement | null>, root: React.RefObject<HTMLElement | null>, key: unknown): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!el.current || !root.current) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0)), { root: root.current });
    io.observe(el.current);
    return () => io.disconnect();
  }, [el, root, key]);
  return past;
}

// ── turning a chapter ────────────────────────────────────────────────────────

/**
 * Dots of paper over the page that thin out from the top, so a new chapter is
 * inked in rather than cut to (0.65 s). Not on the first chapter shown, and
 * not when the art is held still (reduced motion, saving the battery).
 */
export function InkIn({ turn }: { turn: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef(turn);
  const still = useStill();
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c || last.current === turn) return;
    last.current = turn;
    if (still) return;
    const DOT = 2;
    const w = Math.ceil(c.offsetWidth / DOT);
    const h = Math.ceil(c.offsetHeight / DOT);
    if (!w || !h) return;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    // The paper's colour as bytes, by painting one pixel of it.
    ctx.fillStyle = getComputedStyle(c).color;
    ctx.fillRect(0, 0, 1, 1);
    const [pr, pg, pb] = ctx.getImageData(0, 0, 1, 1).data;
    // Each dot's moment to go: noise, later further down the page.
    const at = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) at[y * w + x] = Math.random() * 0.6 + (y / h) * 0.4;
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < at.length; i++) {
      d[i * 4] = pr;
      d[i * 4 + 1] = pg;
      d[i * 4 + 2] = pb;
    }
    const start = performance.now();
    const MS = 650;
    let raf = 0;
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / MS);
      for (let i = 0; i < at.length; i++) d[i * 4 + 3] = at[i] > t ? 255 : 0;
      ctx.putImageData(img, 0, 0);
      if (t < 1) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    frame(start);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    };
  }, [turn, still]);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-20 size-full text-background [image-rendering:pixelated]" />;
}
