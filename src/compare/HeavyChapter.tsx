// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Heavy chapters (John 1 and its like): a painting, an evangelist's portrait
// and the book's mark, laid out with the text rather than stacked above it.
// Every version here reads the real KJV text and the real art; the chosen
// ones go into ReadView as they are.

import { Fragment, useEffect, useMemo, useState } from "react";
import { Button, cn, Icon } from "@nexis/design";
import { Engraving, Ornament, Painting, heroArt, usePaintings, usePlates } from "@/art/Art";
import { EVANGELIST, ORNAMENTS } from "@/art/ornaments";
import { VerseText } from "@/features/read/ReadView";
import { evangelistFor, paintingCredit, paintingsInChapter, plateCredit, type Painting as PaintingData, type Plate } from "@/lib/art";
import { loadTranslation, type Verse } from "@/lib/bible";
import { bookName, formatRef } from "@/lib/canon";

const BOOK = "John";
const CHAPTER = 1;

/** John 1 as the reader has it: verses, the chapter's painting, the evangelist's portrait. */
function useChapter() {
  const [verses, setVerses] = useState<Verse[] | null>(null);
  const plates = usePlates();
  const paintings = usePaintings();
  useEffect(() => {
    loadTranslation("kjv").then((t) => setVerses(t.chapter(BOOK, CHAPTER)));
  }, []);
  return {
    verses,
    painting: paintingsInChapter(paintings, BOOK, CHAPTER)[0] as PaintingData | undefined,
    portrait: evangelistFor(plates, BOOK),
  };
}

// ── the pieces every version shares ──────────────────────────────────────────

/** Every side breaks into dots, the top and foot as much as the sides. */
const FOUR_SIDES = { top: 0.1, right: 0.14, bottom: 0.1, left: 0.14 };

/** The chapter's painting, kept as painted in the middle and dissolving on all four sides. */
function Picture({ p, className, style, caption = true }: { p: PaintingData; className?: string; style?: React.CSSProperties; caption?: boolean }) {
  const art = heroArt(p);
  return (
    <figure className={className} style={style}>
      <Painting
        src={art.src}
        dot={2}
        look={{ colour: art.colour, focusX: art.focusX, focusY: art.focusY, edges: FOUR_SIDES, shadow: art.shadow, grain: 0.06 }}
        label={art.label}
        className="w-full"
        style={{ aspectRatio: `${p.full.width} / ${p.full.height}` }}
      />
      {caption && (
        <figcaption className="mt-1 flex flex-wrap items-baseline justify-center gap-x-2 text-center text-xs text-muted-foreground">
          <span className="font-garamond text-sm italic text-foreground">{p.title}</span>
          <span>{paintingCredit(p)}</span>
          {p.ref && <span>{formatRef(p.ref)}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/** The book's title set at the top left beside its dithered mark, as a masthead. */
function MastheadLeft() {
  const mark = EVANGELIST[BOOK];
  return (
    <header className="mb-8 flex items-center gap-5">
      <Ornament name={mark} label={ORNAMENTS[mark].title} className="h-24" />
      <div>
        <h1 className="font-blackletter text-7xl leading-none text-foreground">{bookName(BOOK)}</h1>
        <p className="mt-1 font-garamond text-xl italic text-muted-foreground">Chapter {CHAPTER}</p>
      </div>
    </header>
  );
}

/** The book's title centred and larger, its mark above it. */
function MastheadCentre() {
  const mark = EVANGELIST[BOOK];
  return (
    <header className="mb-8 text-center">
      <Ornament name={mark} label={ORNAMENTS[mark].title} className="mx-auto mb-2 h-20" />
      <h1 className="font-blackletter text-7xl leading-none text-foreground">{bookName(BOOK)}</h1>
      <p className="mt-2 font-garamond text-xl italic text-muted-foreground">Chapter {CHAPTER}</p>
    </header>
  );
}

/** The evangelist's portrait, closing the chapter at the bottom right. */
function Tailpiece({ portrait }: { portrait?: Plate }) {
  if (!portrait) return null;
  return (
    <figure className="ml-auto mt-10 w-40 [column-span:all]">
      <Engraving plate={portrait} size="thumb" className="w-full" />
      <figcaption className="mt-1 text-right font-garamond text-xs italic text-muted-foreground">{portrait.title}, {plateCredit(portrait)}</figcaption>
    </figure>
  );
}

/** Paragraphs as the pilcrows set them. */
function paragraphs(verses: Verse[]): Verse[][] {
  const out: Verse[][] = [];
  for (const v of verses) {
    if (!out.length || (v.para && out[out.length - 1].length)) out.push([]);
    out[out.length - 1].push(v);
  }
  return out;
}

function Para({ vs, cap }: { vs: Verse[]; cap?: boolean }) {
  return (
    <p className="mb-4">
      {vs.map((v, i) => (
        <Fragment key={v.verse}>
          <VerseText number={v.verse} raw={v.raw} dropcap={cap && i === 0} />{" "}
        </Fragment>
      ))}
    </p>
  );
}

/** The text in two columns, with something set across both after a verse. */
function Flow({ verses, after, insert }: { verses: Verse[]; after?: number; insert?: React.ReactNode }) {
  const paras = useMemo(() => {
    // Break the paragraph after `after`, so the insert lands right after its verse.
    const ps = paragraphs(verses);
    if (!after) return ps;
    return ps.flatMap((p) => {
      const i = p.findIndex((v) => v.verse === after);
      return i < 0 || i === p.length - 1 ? [p] : [p.slice(0, i + 1), p.slice(i + 1)];
    });
  }, [verses, after]);
  return (
    <div className="scripture columns">
      {paras.map((p, i) => (
        <Fragment key={i}>
          <Para vs={p} cap={i === 0} />
          {insert && p[p.length - 1].verse === after && <div className="my-6 [column-span:all]">{insert}</div>}
        </Fragment>
      ))}
    </div>
  );
}

/** A reading pane at the app's size, scrolling on its own so what sticks can be seen sticking. */
function Pane({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="h-[56rem] overflow-y-auto rounded-2xl bg-background ring-1 ring-border"
      data-reading-face="garamond"
      style={{ ["--scripture-size" as string]: "1.125rem" }}
    >
      <article className="mx-auto max-w-[80rem] px-10 pb-16 pt-10">{children}</article>
    </div>
  );
}

function Loading() {
  return <div className="grid h-[56rem] place-items-center rounded-2xl ring-1 ring-border font-garamond italic text-muted-foreground">Fetching John 1</div>;
}

// ── 1. the two-columns button ───────────────────────────────────────────────

/** A printed page in two columns: the glyph drawn for this button alone. */
function PageGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" aria-hidden>
      <path d="M2 3.5h5M2 6h5M2 8.5h5M2 11h5M2 13.5h3.5" />
      <path d="M9 3.5h5M9 6h5M9 8.5h5M9 11h5M9 13.5h3.5" />
    </svg>
  );
}

/** The reader's toolbar, its right end, with one way of drawing the button. */
export function ColumnsButton({ glyph }: { glyph: "kit" | "page" }) {
  const [on, setOn] = useState(true);
  return (
    <div className="space-y-3 rounded-2xl bg-background p-5 ring-1 ring-border">
      <div className="flex items-center justify-end gap-1 border-b border-border/60 pb-2">
        <Button variant="ghost" size="sm"><Icon name="split-vertical" /> Parallel</Button>
        <Button variant="ghost" size="icon-sm" aria-label="Verse panel"><Icon name="info" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Interlinear"><Icon name="text" /></Button>
        <Button variant={on ? "secondary" : "ghost"} size="icon-sm" aria-label="Two columns" aria-pressed={on} onClick={() => setOn(!on)}>
          {glyph === "kit" ? <Icon name="columns" /> : <PageGlyph />}
        </Button>
      </div>
      <p className="font-garamond italic text-muted-foreground">Click it to see it on and off. Today it is drawn with layout-left, a sidebar.</p>
    </div>
  );
}

// ── 2. the title ─────────────────────────────────────────────────────────────

export function Title({ at }: { at: "left" | "centre" }) {
  const { verses } = useChapter();
  if (!verses) return <Loading />;
  return (
    <div className="rounded-2xl bg-background p-8 ring-1 ring-border" data-reading-face="garamond" style={{ ["--scripture-size" as string]: "1.125rem" }}>
      {at === "left" ? <MastheadLeft /> : <MastheadCentre />}
      <div className="scripture columns">
        <Para vs={verses.slice(0, 8)} cap />
      </div>
    </div>
  );
}

// ── 3. the painting beside the text ──────────────────────────────────────────

export function Rail({ side }: { side: "left" | "right" }) {
  const { verses, painting, portrait } = useChapter();
  if (!verses || !painting) return <Loading />;
  const rail = (
    <aside className="sticky top-6 self-start">
      <Picture p={painting} />
    </aside>
  );
  return (
    <Pane>
      <MastheadLeft />
      <div className={cn("grid gap-10", side === "right" ? "grid-cols-[minmax(0,1fr)_20rem]" : "grid-cols-[20rem_minmax(0,1fr)]")}>
        {side === "left" && rail}
        <div>
          <Flow verses={verses} />
          <Tailpiece portrait={portrait} />
        </div>
        {side === "right" && rail}
      </div>
    </Pane>
  );
}

// ── 4. the painting in the text ──────────────────────────────────────────────

/** The painting in the middle of the page, the two columns running round it. */
export function Centre() {
  const { verses, painting, portrait } = useChapter();
  if (!verses || !painting) return <Loading />;
  // The columns are split by length at a paragraph, so each half is a real
  // column of its own with a float cut into the side facing the painting.
  const ps = paragraphs(verses);
  const total = verses.reduce((n, v) => n + v.raw.length, 0);
  let acc = 0;
  let cut = ps.length;
  for (let i = 0; i < ps.length; i++) {
    acc += ps[i].reduce((n, v) => n + v.raw.length, 0);
    if (acc > total * 0.52) {
      cut = i + 1;
      break;
    }
  }
  // The painting's box, and how far down the page it starts.
  const W = 22; // rem
  const H = (W * painting.full.height) / painting.full.width + 2.5; // with its caption
  const down = 9; // rem
  const hole = (side: "left" | "right") => (
    // One float from the top, the text wrapping only round its lower part,
    // so the drop cap (a float too) can still sit on the first line.
    <div style={{ float: side, width: `calc(${W / 2}rem - 1.5rem + 1.25rem)`, height: `${down + H}rem`, shapeOutside: `inset(${down}rem 0 0 0)` }} />
  );
  return (
    <Pane>
      <MastheadLeft />
      <div className="scripture relative grid grid-cols-2 gap-x-12">
        <div>
          {hole("right")}
          {ps.slice(0, cut).map((p, i) => <Para key={i} vs={p} cap={i === 0} />)}
        </div>
        <div>
          {hole("left")}
          {ps.slice(cut).map((p, i) => <Para key={i} vs={p} />)}
        </div>
        <Picture p={painting} className="absolute left-1/2 -translate-x-1/2" style={{ top: `${down}rem`, width: `${W}rem` }} />
      </div>
      <Tailpiece portrait={portrait} />
    </Pane>
  );
}

/** The painting set across both columns, right after the verse it shows. */
export function Spread() {
  const { verses, painting, portrait } = useChapter();
  if (!verses || !painting) return <Loading />;
  const at = painting.ref?.verseEnd ?? painting.ref?.verse ?? 1;
  return (
    <Pane>
      <MastheadLeft />
      <Flow verses={verses} after={at} insert={<Picture p={painting} className="mx-auto w-[min(100%,30rem)]" />} />
      <Tailpiece portrait={portrait} />
    </Pane>
  );
}
