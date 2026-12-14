// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The printed Bible round: what the two-column chapters have room for now,
// taken from the reference Bibles printers made. Each version reads the real
// KJV text, the real cross references and the real art; the chosen ones go
// into ReadView (and the Library) as they are.

import { AnimatePresence, m } from "motion/react";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button, cn, Icon } from "@nexis/design";
import { Ornament, usePaintings, usePlates } from "@/art/Art";
import { EVANGELIST, ORNAMENTS, type OrnamentName } from "@/art/ornaments";
import { bookCross } from "@/art/SidebarArt";
import { VerseText } from "@/features/read/ReadView";
import { paintingsInChapter, platesInChapter } from "@/lib/art";
import { loadTranslation, type Verse } from "@/lib/bible";
import { bookName, osisOf } from "@/lib/canon";
import { loadGraph, type Graph } from "@/lib/xrefs";
import { TRADITIONS, type Tradition } from "@/lib/works";

const BOOK = "John";

// ── loading ──────────────────────────────────────────────────────────────────

const kjv = () => loadTranslation("kjv");

/** One chapter of the KJV, or null while it loads. */
function useChapter(book: string, chapter: number) {
  const [verses, setVerses] = useState<Verse[] | null>(null);
  useEffect(() => {
    let live = true;
    kjv().then((t) => live && setVerses(t.chapter(book, chapter)));
    return () => {
      live = false;
    };
  }, [book, chapter]);
  return verses;
}

function useGraph() {
  const [g, setG] = useState<Graph | null>(null);
  useEffect(() => {
    loadGraph().then(setG);
  }, []);
  return g;
}

/** "Prov 8.22", "1 John 1.1–3": a reference as a centre column prints it, short. */
function shortRef(r: { book: string; chapter: number; verse?: number }, end?: { chapter: number; verse?: number }) {
  const b = r.book.replace(/^(\d)/, "$1 ");
  const tail = end && (end.chapter !== r.chapter || end.verse !== r.verse) ? `–${end.chapter !== r.chapter ? `${end.chapter}.` : ""}${end.verse}` : "";
  return `${b} ${r.chapter}.${r.verse}${tail}`;
}

/** The strongest few references out of each verse of a chapter. */
function useRefs(verses: Verse[] | null, max = 3) {
  const g = useGraph();
  return useMemo(() => {
    const out = new Map<number, string[]>();
    if (!g || !verses) return out;
    for (const v of verses) {
      const i = g.index.of(osisOf(v));
      if (i === undefined) continue;
      const links = g.out(i).filter((l) => l.votes >= 8).slice(0, max);
      if (links.length) out.set(v.verse, links.map((l) => shortRef(g.index.ref(l.to), g.index.ref(l.toEnd))));
    }
    return out;
  }, [g, verses, max]);
}

// ── the pieces every version shares ──────────────────────────────────────────

/** Paragraphs as the pilcrows set them. */
function paragraphs(verses: Verse[]): Verse[][] {
  const out: Verse[][] = [];
  for (const v of verses) {
    if (!out.length || (v.para && out[out.length - 1].length)) out.push([]);
    out[out.length - 1].push(v);
  }
  return out;
}

/** The chapter cut at a paragraph near half its length, for two real columns. */
function halves(verses: Verse[]): [Verse[][], Verse[][]] {
  const ps = paragraphs(verses);
  const total = verses.reduce((n, v) => n + v.raw.length, 0);
  let acc = 0;
  for (let i = 0; i < ps.length; i++) {
    acc += ps[i].reduce((n, v) => n + v.raw.length, 0);
    if (acc > total * 0.5) return [ps.slice(0, i + 1), ps.slice(i + 1)];
  }
  return [ps, []];
}

/** A paragraph whose verses can be found on the page by number. */
function Para({ vs, cap, capFor, mark, className }: { vs: Verse[]; cap?: boolean; capFor?: React.ReactNode; mark?: (v: Verse) => { hl?: boolean; sup?: string } | undefined; className?: string }) {
  return (
    <div className={cn("mb-4", className)}>
      {vs.map((v, i) => {
        const k = mark?.(v);
        return (
          <Fragment key={v.verse}>
            <span data-v={v.verse} data-hl={k?.hl || undefined}>
              {k?.sup && <sup className="mr-0.5 font-garamond text-[0.7em] italic text-brand">{k.sup}</sup>}
              {cap && i === 0 && capFor ? (
                <>
                  {capFor}
                  <sup className="vnum">{v.verse}</sup>
                  <VerseText raw={v.raw.replace(/^(\s*\S)/, "")} />
                </>
              ) : (
                <VerseText number={v.verse} raw={v.raw} dropcap={cap && i === 0} />
              )}
            </span>{" "}
          </Fragment>
        );
      })}
    </div>
  );
}

/** Where each verse starts, measured from the top of `box`, kept current as the box reflows. */
function useVerseTops(box: React.RefObject<HTMLElement | null>, ready: unknown) {
  const [tops, setTops] = useState<Map<number, { top: number; col: "left" | "right" }>>(new Map());
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const mid = r.left + r.width / 2;
      const m = new Map<number, { top: number; col: "left" | "right" }>();
      el.querySelectorAll<HTMLElement>("[data-v]").forEach((s) => {
        const rect = s.getClientRects()[0] ?? s.getBoundingClientRect();
        m.set(+s.dataset.v!, { top: rect.top - r.top, col: rect.left < mid ? "left" : "right" });
      });
      setTops(m);
    };
    measure();
    document.fonts.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [box, ready]);
  return tops;
}

/** A margin of notes, each set level with its verse and pushed down only as far as the one above needs. */
function Rail({ items, className }: { items: { key: string | number; top: number; node: React.ReactNode }[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const sorted = [...items].sort((a, b) => a.top - b.top);
  useLayoutEffect(() => {
    let y = -Infinity;
    for (const el of Array.from(ref.current?.children ?? []) as HTMLElement[]) {
      const t = Math.max(+el.dataset.top!, y);
      el.style.top = `${t}px`;
      y = t + el.offsetHeight + 6;
    }
  });
  return (
    <div ref={ref} className={cn("relative", className)}>
      {sorted.map((i) => (
        <div key={i.key} data-top={i.top} className="absolute inset-x-0">
          {i.node}
        </div>
      ))}
    </div>
  );
}

/** A reading surface at the app's size. Scrolls on its own when `tall`, so what sticks can be seen sticking. */
function Pane({ children, tall = false, paneRef, className }: { children: React.ReactNode; tall?: boolean; paneRef?: React.Ref<HTMLDivElement>; className?: string }) {
  return (
    <div
      ref={paneRef}
      className={cn("rounded-2xl bg-background ring-1 ring-border", tall && "h-[48rem] overflow-y-auto", className)}
      data-reading-face="garamond"
      style={{ ["--scripture-size" as string]: "1.0625rem" }}
    >
      <article className="relative mx-auto max-w-[80rem] px-8 pb-12 pt-8">{children}</article>
    </div>
  );
}

function Loading({ what }: { what: string }) {
  return <div className="grid h-80 place-items-center rounded-2xl font-garamond italic text-muted-foreground ring-1 ring-border">Fetching {what}</div>;
}

/** The masthead the heavy chapters now have: the title at the top left beside the book's mark. */
function Masthead({ book, chapter, small = false }: { book: string; chapter: number; small?: boolean }) {
  const mark = EVANGELIST[book] ?? bookCross(book);
  return (
    <header className="mb-6 flex items-center gap-4">
      <Ornament name={mark} label={ORNAMENTS[mark].title} className={small ? "h-14" : "h-20"} />
      <div>
        <h1 className={cn("font-blackletter leading-none text-foreground", small ? "text-5xl" : "text-6xl")}>{bookName(book)}</h1>
        <p className="mt-1 font-garamond text-lg italic text-muted-foreground">Chapter {chapter}</p>
      </div>
    </header>
  );
}

const roman = (n: number) => {
  const t: [number, string][] = [[50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
  let s = "";
  for (const [v, r] of t) while (n >= v) (s += r), (n -= v);
  return s;
};

// ── 1. centre-column references ──────────────────────────────────────────────

/** Two columns of text with notes set level with their verses: in a column between them, or in the outer margins. */
function Annotated({ verses, notes, rails, railWidth = "8rem", mark }: { verses: Verse[]; notes: Map<number, React.ReactNode>; rails: "centre" | "outer"; railWidth?: string; mark?: (v: Verse) => { hl?: boolean; sup?: string } | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const [l, r] = useMemo(() => halves(verses), [verses]);
  const tops = useVerseTops(box, verses);
  const items = (side?: "left" | "right") =>
    [...notes].flatMap(([v, node]) => {
      const t = tops.get(v);
      if (!t || (side && t.col !== side)) return [];
      return [{ key: v, top: t.top, node }];
    });
  const col = (ps: Verse[][], first: boolean) => (
    <div className="scripture text-justify hyphens-auto">
      {ps.map((p, i) => <Para key={i} vs={p} cap={first && i === 0} mark={mark} />)}
    </div>
  );
  return (
    <div
      ref={box}
      className="relative grid gap-x-6"
      style={{ gridTemplateColumns: rails === "centre" ? `minmax(0,1fr) ${railWidth} minmax(0,1fr)` : `${railWidth} minmax(0,1fr) minmax(0,1fr) ${railWidth}` }}
    >
      {rails === "outer" && <Rail items={items("left")} className="text-right" />}
      {col(l, true)}
      {rails === "centre" && <Rail items={items()} className="border-x border-border/70 px-2" />}
      {col(r, false)}
      {rails === "outer" && <Rail items={items("right")} />}
    </div>
  );
}

export function CentreRefs({ rails }: { rails: "centre" | "outer" }) {
  const verses = useChapter(BOOK, 1);
  const refs = useRefs(verses, rails === "centre" ? 3 : 2);
  const notes = useMemo(() => {
    const out = new Map<number, React.ReactNode>();
    for (const [v, list] of refs)
      out.set(
        v,
        <p className="font-garamond text-[0.7rem] leading-[1.35] text-muted-foreground">
          <span className="text-brand">{v}</span> <span className="italic">{list.join("; ")}</span>
        </p>,
      );
    return out;
  }, [refs]);
  if (!verses) return <Loading what="John 1" />;
  return (
    <Pane tall>
      <Masthead book={BOOK} chapter={1} />
      {rails === "centre" && (
        <div className="mb-3 flex justify-center">
          <Ornament name={bookCross(BOOK)} className="h-6 text-muted-foreground" />
        </div>
      )}
      <Annotated verses={verses} notes={notes} rails={rails} railWidth={rails === "centre" ? "8.5rem" : "7rem"} />
    </Pane>
  );
}

// ── 2. catchwords and folios ─────────────────────────────────────────────────

export function Catchword({ kind }: { kind: "catchword" | "preview" }) {
  const verses = useChapter(BOOK, 1);
  const next = useChapter(BOOK, 2);
  const [turned, setTurned] = useState(false);
  if (!verses || !next) return <Loading what="John 1 and 2" />;
  const last = paragraphs(verses).slice(-1)[0];
  const word = next[0].text.split(/\s+/)[0];
  return (
    <Pane>
      <p className="mb-3 font-garamond text-sm italic text-muted-foreground">The foot of John 1, its last paragraph.</p>
      <div className="scripture columns text-justify hyphens-auto">
        <Para vs={last} />
      </div>
      {kind === "catchword" ? (
        <footer className="mt-6 grid grid-cols-3 items-baseline border-t border-border/70 pt-2 font-garamond">
          <span />
          <span className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground">
            St John <span className="text-brand">·</span> {roman(1)}
          </span>
          <button className="justify-self-end italic text-foreground underline-offset-4 hover:text-brand hover:underline" onClick={() => setTurned(!turned)} title="Chapter 2">
            {word}
          </button>
        </footer>
      ) : (
        <footer className="mt-6 border-t border-border/70 pt-3">
          <button className="group block w-full text-left" onClick={() => setTurned(!turned)}>
            <span className="font-garamond text-xs uppercase tracking-[0.2em] text-muted-foreground">Chapter 2</span>
            <span className="scripture mt-1 line-clamp-2 block text-muted-foreground [mask-image:linear-gradient(to_bottom,black_30%,transparent)] group-hover:text-foreground">
              <VerseText number={1} raw={next[0].raw} /> <VerseText number={2} raw={next[1].raw} />
            </span>
          </button>
        </footer>
      )}
      {turned && <p className="mt-3 font-garamond text-sm italic text-brand">Turns to John 2.</p>}
    </Pane>
  );
}

// ── 3. tailpieces ────────────────────────────────────────────────────────────

/**
 * A paragraph that narrows to a point, as the last of a book was set: two
 * floats cut on the slant. Their height is found by halving, the shortest
 * at which the text still ends inside them, so the point lands on the last line.
 */
function Taper({ vs }: { vs: Verse[] }) {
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
        const bottom = rects[rects.length - 1].bottom - el.getBoundingClientRect().top;
        return bottom <= h;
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
    document.fonts.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vs]);
  const side = (s: "left" | "right") => (
    <div aria-hidden data-float style={{ float: s, width: "50%", shapeOutside: s === "left" ? "polygon(0 0, 0 100%, 100% 100%)" : "polygon(100% 0, 100% 100%, 0 100%)" }} />
  );
  return (
    <div ref={box} className="scripture mx-auto flow-root max-w-[38rem] text-center hyphens-auto">
      {side("left")}
      {side("right")}
      <span ref={text}>
        {vs.map((v) => (
          <Fragment key={v.verse}>
            <VerseText number={v.verse} raw={v.raw} />{" "}
          </Fragment>
        ))}
      </span>
    </div>
  );
}

export function Tailpiece({ kind }: { kind: "taper" | "finis" }) {
  const verses = useChapter(BOOK, 21);
  if (!verses) return <Loading what="John 21" />;
  const ps = paragraphs(verses);
  // The taper is for the book's last few verses; the rest of that paragraph is set as usual.
  const end = ps[ps.length - 1];
  const last = end.slice(-3);
  const before = end.slice(0, -3).slice(-3);
  return (
    <Pane>
      <p className="mb-3 font-garamond text-sm italic text-muted-foreground">The end of John 21, the book's last chapter.</p>
      <div className="scripture mx-auto max-w-[38rem] text-justify hyphens-auto">
        <Para vs={before} />
      </div>
      {kind === "taper" ? (
        <>
          <Taper vs={last} />
          <div className="mt-4 flex flex-col items-center gap-2">
            <Ornament name={bookCross(BOOK)} className="h-14 text-foreground" />
            <p className="font-garamond text-xs uppercase tracking-[0.2em] text-muted-foreground">The end of the Gospel according to St John</p>
          </div>
        </>
      ) : (
        <>
          <div className="scripture mx-auto max-w-[38rem] text-justify hyphens-auto">
            <Para vs={last} />
          </div>
          <div className="mt-6 flex items-center justify-center gap-4 text-muted-foreground">
            <span className="h-px w-24 bg-current" />
            <Ornament name={bookCross(BOOK)} className="h-20 text-foreground" />
            <span className="h-px w-24 bg-current" />
          </div>
          <p className="mt-2 text-center font-blackletter text-3xl text-foreground">Finis</p>
        </>
      )}
    </Pane>
  );
}

// ── 4. initials for chapters with no picture ─────────────────────────────────

/** The first chapter of John with neither a plate nor a painting. */
function usePlainChapter() {
  const plates = usePlates();
  const paintings = usePaintings();
  return useMemo(() => {
    if (!plates.length) return undefined;
    for (let c = 2; c <= 21; c++) if (!platesInChapter(plates, BOOK, c).length && !paintingsInChapter(paintings, BOOK, c).length) return c;
    return 5;
  }, [plates, paintings]);
}

/** A woodcut initial: the letter cut out of a black block, the book's mark in the ground behind it. */
function BlockInitial({ letter, mark }: { letter: string; mark: OrnamentName }) {
  return (
    <span aria-hidden className="relative float-left mr-3 mt-1.5 grid size-[5.6em] place-items-center overflow-hidden rounded-[2px] bg-foreground ring-1 ring-foreground ring-offset-2 ring-offset-background">
      <span className="absolute inset-1 grid place-items-center opacity-30 [&>*]:text-background">
        <Ornament name={mark} className="h-full" />
      </span>
      <span className="relative font-blackletter text-[4.6em] leading-none text-background">{letter}</span>
    </span>
  );
}

/** An open initial: the rubric letter in a ruled square, the evangelist's beast faint behind it. */
function OpenInitial({ letter, mark }: { letter: string; mark: OrnamentName }) {
  return (
    <span aria-hidden className="relative float-left mr-3 mt-1.5 grid size-[5.6em] place-items-center ring-1 ring-border ring-offset-2 ring-offset-background">
      <span className="absolute inset-1 grid place-items-center opacity-20">
        <Ornament name={mark} className="h-full text-foreground" />
      </span>
      <span className="relative font-blackletter text-[4.6em] leading-none text-brand">{letter}</span>
    </span>
  );
}

export function Initial({ kind }: { kind: "block" | "open" }) {
  const c = usePlainChapter();
  const verses = useChapter(BOOK, c ?? 1);
  if (!c || !verses) return <Loading what="a plain chapter of John" />;
  const ps = paragraphs(verses).slice(0, 2);
  const letter = verses[0].text.trim()[0];
  const mark = EVANGELIST[BOOK];
  return (
    <Pane>
      <p className="mb-3 font-garamond text-sm italic text-muted-foreground">John {c}, which has no plate or painting.</p>
      <div className="scripture columns text-justify hyphens-auto">
        {ps.map((p, i) => (
          <Para key={i} vs={p} cap={i === 0} capFor={kind === "block" ? <BlockInitial letter={letter} mark={mark} /> : <OpenInitial letter={letter} mark={mark} />} />
        ))}
      </div>
    </Pane>
  );
}

// ── 5. one book's setting for Read and the Library ───────────────────────────

/** Verse numbers as the Library sets its figures: Garamond, old-style, rubric italic. */
const BOOKISH_NUMBERS = "[&_.vnum]:font-garamond [&_.vnum]:text-[0.72em] [&_.vnum]:font-normal [&_.vnum]:italic [&_.vnum]:[font-variant-numeric:oldstyle-nums] [&_.vnum]:top-[-0.4em]";

export function BookSetting({ kind }: { kind: "printed" | "screen" }) {
  const verses = useChapter(BOOK, 1);
  const pane = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!head.current || !pane.current) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0)), { root: pane.current });
    io.observe(head.current);
    return () => io.disconnect();
  }, [verses]);
  if (!verses) return <Loading what="John 1" />;
  const ps = paragraphs(verses);
  return (
    <Pane tall paneRef={pane}>
      {kind === "printed" ? (
        <div aria-hidden className={cn("pointer-events-none sticky top-0 z-10 -mx-8 -mt-8 h-0 transition-opacity duration-300", past ? "opacity-100" : "opacity-0")}>
          <div className="flex items-baseline justify-between border-b border-border/70 bg-background/90 px-8 pb-1 pt-2 font-garamond text-xs uppercase tracking-[0.18em] text-muted-foreground backdrop-blur-sm">
            <span>The Gospel according to St John</span>
            <span>Chapter {roman(1)}</span>
          </div>
        </div>
      ) : (
        <div aria-hidden className={cn("pointer-events-none sticky top-0 z-10 -mx-8 -mt-8 h-0 transition-opacity duration-300", past ? "opacity-100" : "opacity-0")}>
          <div className="bg-background/90 px-8 pb-1 pt-2 text-center text-ui text-muted-foreground backdrop-blur-sm">John 1</div>
        </div>
      )}
      <div ref={head}>
        <Masthead book={BOOK} chapter={1} />
      </div>
      <div className={cn("scripture columns", kind === "printed" ? cn("text-justify hyphens-auto", BOOKISH_NUMBERS) : "")}>
        {ps.map((p, i) => <Para key={i} vs={p} cap={i === 0} />)}
      </div>
    </Pane>
  );
}

// ── 6. a cross for each tradition ────────────────────────────────────────────

/** The cross each shelf of the Library wears; the nearest of the fourteen where the tradition's own is not drawn. */
export const TRADITION_CROSS: Record<Tradition, OrnamentName> = {
  early: "labarum",
  catholic: "crucifix-rayed",
  lutheran: "cross-formee",
  reformed: "cross-calvary",
  anglican: "cross-celtic",
  orthodox: "crucifix-orthodox",
  baptist: "cross",
  methodist: "cross-flory",
};

export function ShelfCrosses({ kind }: { kind: "beside" | "plaque" }) {
  return (
    <Pane>
      {kind === "beside" ? (
        <div className="divide-y divide-border/60">
          {TRADITIONS.map((t) => (
            <div key={t.id} className="flex items-center gap-4 py-3">
              <span className="flex w-12 shrink-0 justify-center">
                <Ornament name={TRADITION_CROSS[t.id]} label={ORNAMENTS[TRADITION_CROSS[t.id]].title} className="h-10 text-foreground" />
              </span>
              <div>
                <h3 className="font-garamond text-2xl leading-tight">{t.label}</h3>
                <p className="font-garamond text-sm italic text-muted-foreground">{t.line}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {TRADITIONS.map((t) => (
            <div key={t.id} className="flex flex-col items-center gap-2 rounded-xl bg-card/40 px-3 py-5 text-center ring-1 ring-border/60">
              <Ornament name={TRADITION_CROSS[t.id]} label={ORNAMENTS[TRADITION_CROSS[t.id]].title} className="h-20 text-foreground" />
              <h3 className="font-garamond text-lg leading-tight">{t.label}</h3>
            </div>
          ))}
        </div>
      )}
    </Pane>
  );
}

// ── 7. turning a chapter ─────────────────────────────────────────────────────

/** Dots of paper over the page that thin out from the top, so a new chapter is inked in rather than cut to. */
function InkIn({ turn }: { turn: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c || turn === 0) return;
    const DOT = 2;
    const w = Math.ceil(c.offsetWidth / DOT);
    const h = Math.ceil(c.offsetHeight / DOT);
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const paper = getComputedStyle(c).color;
    // The paper's colour as bytes, by painting one pixel of it.
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1, 1);
    const [pr, pg, pb] = ctx.getImageData(0, 0, 1, 1).data;
    // Each dot's moment to go: noise, later further down the page.
    const at = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) at[y * w + x] = Math.random() * 0.6 + (y / h) * 0.4;
    const img = ctx.createImageData(w, h);
    const start = performance.now();
    const MS = 650;
    let raf = 0;
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / MS);
      const d = img.data;
      for (let i = 0; i < at.length; i++) {
        const k = i * 4;
        d[k] = pr;
        d[k + 1] = pg;
        d[k + 2] = pb;
        d[k + 3] = at[i] > t ? 255 : 0;
      }
      ctx.putImageData(img, 0, 0);
      if (t < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [turn]);
  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full text-background [image-rendering:pixelated]" />;
}

export function ChapterTurn({ kind }: { kind: "ink" | "fade" }) {
  const [c, setC] = useState(1);
  const [turn, setTurn] = useState(0);
  const verses = useChapter(BOOK, c);
  const go = (d: number) => {
    setC((x) => Math.min(21, Math.max(1, x + d)));
    setTurn((t) => t + 1);
  };
  const first = verses ? paragraphs(verses).slice(0, 2) : [];
  const body = (
    <div className="min-h-[24rem]">
      <Masthead book={BOOK} chapter={c} small />
      <div className="scripture columns text-justify hyphens-auto">
        {first.map((p, i) => <Para key={i} vs={p} cap={i === 0} />)}
      </div>
    </div>
  );
  return (
    <Pane>
      <div className="mb-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" disabled={c === 1} onClick={() => go(-1)}>
          <Icon name="chevron-left" /> Previous
        </Button>
        <span className="font-garamond text-sm italic text-muted-foreground">Turn the chapter to see it</span>
        <Button variant="ghost" size="sm" disabled={c === 21} onClick={() => go(1)}>
          Next <Icon name="chevron-right" />
        </Button>
      </div>
      {kind === "ink" ? (
        <div className="relative">
          {body}
          <InkIn turn={turn} />
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <m.div key={c} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {body}
          </m.div>
        </AnimatePresence>
      )}
    </Pane>
  );
}

// ── 8. marginalia ────────────────────────────────────────────────────────────

/** Sample notes on John 1, as a reader might have written them (the page has no notebook of its own). */
const SAMPLE_NOTES: { v: number; text: string; hl?: boolean }[] = [
  { v: 1, text: "Compare Genesis 1:1: the same opening words, on purpose.", hl: true },
  { v: 5, text: "Comprehended: overcame? grasped? Both senses in the Greek." },
  { v: 14, text: "Dwelt: pitched his tent. The tabernacle again.", hl: true },
  { v: 29, text: "The first time the Lamb is named in John." },
  { v: 46, text: "Come and see: Philip's whole answer." },
];

/** A pointing hand, drawn small for the margin. */
function Manicule() {
  return (
    <svg viewBox="0 0 20 10" className="mr-1 inline h-[0.7em] w-auto align-baseline text-brand" fill="currentColor" aria-hidden>
      <path d="M0 3.2h11.5c.9 0 1.6-.6 1.6-1.3S12.4.6 11.5.6H8.2C9 .2 9.6 0 10.3 0H16c2.2 0 4 1.8 4 4v1.6C20 8 18.2 10 16 10h-5.4c-.9 0-1.5-.6-1.5-1.3 0-.4.1-.7.4-.9-.6-.2-1-.7-1-1.3 0-.4.2-.8.5-1-.5-.2-.8-.7-.8-1.2V4.8H0z" />
    </svg>
  );
}

export function Marginalia({ kind }: { kind: "margin" | "foot" }) {
  const verses = useChapter(BOOK, 1);
  const letters = useMemo(() => new Map(SAMPLE_NOTES.map((n, i) => [n.v, "abcdefgh"[i]])), []);
  const hl = (v: Verse) => {
    const n = SAMPLE_NOTES.find((x) => x.v === v.verse);
    if (!n) return undefined;
    return { hl: n.hl, sup: kind === "foot" ? letters.get(v.verse) : undefined };
  };
  const notes = useMemo(() => {
    const out = new Map<number, React.ReactNode>();
    for (const n of SAMPLE_NOTES)
      out.set(
        n.v,
        <p className="font-garamond text-[0.8rem] italic leading-snug text-muted-foreground">
          <Manicule />
          {n.text}
        </p>,
      );
    return out;
  }, []);
  if (!verses) return <Loading what="John 1" />;
  return (
    <Pane tall>
      <Masthead book={BOOK} chapter={1} />
      {kind === "margin" ? (
        <Annotated verses={verses} notes={notes} rails="outer" railWidth="9rem" mark={hl} />
      ) : (
        <>
          <div className="scripture columns text-justify hyphens-auto">
            {paragraphs(verses).map((p, i) => <Para key={i} vs={p} cap={i === 0} mark={hl} />)}
          </div>
          <ol className="mt-6 columns-2 gap-12 border-t border-border/70 pt-3 font-garamond text-sm italic text-muted-foreground">
            {SAMPLE_NOTES.map((n) => (
              <li key={n.v} className="mb-1 break-inside-avoid">
                <span className="not-italic text-brand">{letters.get(n.v)}</span> <span className="not-italic">{n.v}</span> {n.text}
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="mt-6 font-garamond text-xs italic text-muted-foreground">The notes here are samples; in the app they are yours.</p>
    </Pane>
  );
}
