import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  GlassScope,
  Icon,
  Spinner,
  Toolbar,
  ToolbarSpacer,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
} from "@nexis/design";
import { Dither, Engraving, Fleuron, heroArt, Ornament, Painting as PaintingArt, PlateFigure, usePaintings, usePlates } from "@/art/Art";
import { evangelistFor, paintingCredit, paintingsInChapter, platesInBook, platesInChapter, plateCredit, plateUrl, type Painting, type Plate } from "@/lib/art";
import { loadTranslation, runs, type Run, type Translation, type Verse } from "@/lib/bible";
import { isHebrew, loadInterlinear, type BookWords } from "@/lib/interlinear";
import { BOOKS, book as bookOf, bookName, formatRef, GREEK_OF, kjvRef, sameVerse, SHELVES, type Ref, type Shelf } from "@/lib/canon";
import { useCatalog, useTranslations } from "@/lib/hooks";
import { useTurns } from "@/lib/turns";
import { noteEndsAt, useNotebooks } from "@/store/notebooks";
import { useStudy } from "@/store/study";
import { EVANGELIST, ORNAMENTS, type OrnamentName } from "@/art/ornaments";
import { bookCross } from "@/art/SidebarArt";
import { chapterNotes, Finis, FootNotes, FramedCap, gloss, InkIn, MarginNote, noteLetter, Rail, RefsEntry, roman, RunningHead, Taper, TaperMark, useChapterRefs, usePast, useVerseTops } from "./Printed";
import { BookPicker } from "./BookPicker";
import { TranslationPicker } from "./TranslationPicker";
import { VersePanel } from "./VersePanel";
import { SizeHud, SizeStepper, SIZES } from "@/glass/TextSize";

/** Which of the toolbar's pickers is open; the crumbs over a frontispiece open them too. */
type Picker = "book" | "translation" | null;


/** The chapter a step forward or back, across books, within the enabled shelves; undefined past either end. */
export function stepRef(t: Translation, shelves: readonly Shelf[], from: Ref, delta: 1 | -1): Ref | undefined {
  const at = t.place(from, shelves);
  const books = t.readingBooks(shelves);
  let bi = books.indexOf(at.book);
  if (bi < 0) bi = 0;
  const chapters = t.chapters(books[bi]);
  const ci = chapters.indexOf(at.chapter) + delta;
  if (ci >= 0 && ci < chapters.length) return { book: books[bi], chapter: chapters[ci], verse: 0 };
  const nb = books[bi + delta];
  if (!nb) return undefined;
  const nc = t.chapters(nb);
  return { book: nb, chapter: delta > 0 ? nc[0] : nc[nc.length - 1], verse: 0 };
}

/** Move a chapter forward or back, across books, within the enabled shelves. */
export async function chapterStep(delta: 1 | -1) {
  const s = useStudy.getState();
  const t = await loadTranslation(s.translation);
  const r = stepRef(t, s.shelves, s.location, delta);
  if (r) s.read(r);
}

/** The width of a margin of notes beside the text, in rem. */
const MARGIN = 9;
/** The gap between two columns with the cross references set in it, in rem. */
const REFS_GAP = 9;
/** How many of a book's last verses narrow to a point when it ends tapered. */
const TAPER_VERSES = 3;

/** A click on a verse: alone opens it; ctrl (cmd) and shift pick several, as in a file list. */
type OnPick = (v: { book: string; chapter: number; verse: number }, e: MouseEvent) => void;

/** Shift-click would otherwise drag a text selection across the verses. */
const noTextSelect = (e: MouseEvent) => {
  if (e.shiftKey || e.ctrlKey || e.metaKey) e.preventDefault();
};

/** The verse the panel last showed, so it can come back after it is closed. */
let lastSelected: Ref | null = null;

/** Show or hide the verse panel (`p`): back on the last verse, else this chapter's first. */
export function toggleVersePanel() {
  const s = useStudy.getState();
  if (s.selected) return s.select(null);
  const l = s.location;
  const last = lastSelected && lastSelected.book === l.book && lastSelected.chapter === l.chapter ? lastSelected : null;
  s.select(last ?? { book: l.book, chapter: l.chapter, verse: l.verse || 1 });
}

export function ReadView() {
  const { translation, parallel, location: asked, shelves, face, textSize, columns, refsColumn, bookEnd, notesAt, selected, selection, interlinear, read, select, pick, set } = useStudy();
  const notebook = useNotebooks((s) => s.active);
  const allNotes = useNotebooks((s) => s.notes);
  const head = useRef<HTMLElement>(null);
  // Which picker is open, held here so the crumbs over a frontispiece can open the toolbar's.
  const [picker, setPicker] = useState<Picker>(null);
  const ids = useMemo(() => [translation, ...parallel.filter((p) => p !== translation)], [translation, parallel]);
  const [ts, error] = useTranslations(ids);
  const main = ts?.[0];
  // Where that is in this text and canon: Susanna in Daniel 13, Daniel in its longer form.
  const location = useMemo(() => (main ? main.place(asked, shelves) : asked), [main, asked, shelves]);
  const allPlates = usePlates();
  const allPaintings = usePaintings();
  const here = <T extends { ref: Ref | null }>(all: T[]) => (main ? all.map((p) => (p.ref ? { ...p, ref: main.place(p.ref, shelves) } : p)) : all);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const plates = useMemo(() => here(allPlates), [allPlates, main, shelves]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const paintings = useMemo(() => here(allPaintings), [allPaintings, main, shelves]);
  const scroller = useRef<HTMLDivElement>(null);
  const past = usePast(head, scroller, `${location.book}.${location.chapter}`);
  if (selected) lastSelected = selected;
  const picked = useMemo(() => new Set(selected ? selection : []), [selected, selection]);
  const onPick: OnPick = (v, e) => pick({ book: v.book, chapter: v.chapter, verse: v.verse }, { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });

  // Keep the place as this text has it, for the crumbs, the history and the verse panel.
  useEffect(() => {
    if (location.book === asked.book && location.chapter === asked.chapter && location.verse === asked.verse) return;
    useStudy.setState((s) => ({ history: s.history.filter((h) => h.book !== asked.book || h.chapter !== asked.chapter) }));
    read(location, { select: !!selected });
  }, [asked, location, selected, read]);

  // Keyboard: [ and ] turn chapters (unless typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [contenteditable]")) return;
      if (e.metaKey || e.ctrlKey) return; // with the modifier, [ and ] go back and forward (App)
      if (e.key === "]") chapterStep(1);
      if (e.key === "[") chapterStep(-1);
      if (e.key === "Escape") select(null);
      if (e.key === "p" && !e.ctrlKey && !e.metaKey && !e.altKey) toggleVersePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [select]);

  // Scroll to the verse we were sent to, or the top of a new chapter.
  useEffect(() => {
    const el = scroller.current;
    if (!el || !main) return;
    if (location.verse) {
      requestAnimationFrame(() => el.querySelector(`[data-v="${location.verse}"]`)?.scrollIntoView({ block: "center" }));
    } else el.scrollTo({ top: 0 });
  }, [location.book, location.chapter, location.verse, main]);

  if (error) return <DataMissing message={error} />;
  if (!main) return <div className="grid flex-1 place-items-center"><Spinner /></div>;

  // A book missing from this translation (e.g. Tobit in the KJV-less ASV): fall back to its first book.
  const bookId = main.hasBook(location.book) ? location.book : main.books()[0];
  const verses = main.chapter(bookId, location.chapter);
  const chapterPlates = platesInChapter(plates, bookId, location.chapter);
  const chapterPaintings = paintingsInChapter(paintings, bookId, location.chapter);
  const b = bookOf(bookId);
  const chapters = main.chapters(bookId);
  // A headpiece opens a book and a tailpiece closes it, as in a printed Bible.
  const firstChapter = location.chapter === chapters[0];
  const lastChapter = location.chapter === chapters[chapters.length - 1];
  const portrait = evangelistFor(plates, bookId);
  // Plain reading (not side by side, not the interlinear) is set as a printed Bible.
  const plain = columnsOf(ts!, bookId).length <= 1 && !interlinear;
  const refs = plain && columns && refsColumn;
  const marginNotes = plain && notesAt === "margin" && chapterNotes(allNotes, notebook, bookId, location.chapter).length > 0;
  const width = !plain && !interlinear ? "none" : `${(columns ? 68 : 42) + (refs ? REFS_GAP - 3 : 0) + (marginNotes ? 2 * MARGIN : 0)}rem`;
  const taper = plain && lastChapter && bookEnd === "taper" && verses.length > TAPER_VERSES + 1;
  const mark = bookCross(bookId);
  const next = stepRef(main, shelves, { book: bookId, chapter: location.chapter, verse: 0 }, 1);
  const catchword = next ? main.chapter(next.book, next.chapter)[0]?.text.trim().split(/\s+/)[0] : undefined;
  const chapterLabel = (n: number) => (bookId === "Ps" ? `Psalm ${roman(n)}` : `Chapter ${roman(n)}`);

  return (
    <div className="@container/reader relative flex min-h-0 flex-1" data-reading-face={face} style={{ ["--scripture-size" as string]: `${textSize / 16}rem` }}>
      <div className="@container flex min-w-0 flex-1 flex-col">
        <ReaderToolbar t={main} bookId={bookId} picker={picker} onPicker={setPicker} />
        {/* The text and what sits in it stay still; the toolbar above is glass (Nexis R6.17). */}
        <GlassScope glass={false}>
        <div className="relative flex min-h-0 flex-1 flex-col">
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
          <RunningHead show={past} left={bookName(bookId)} right={chapterLabel(location.chapter)} maxWidth={width} />
          <article className="@container/page mx-auto px-(--gutter) pb-24 pt-(--page-top)" style={{ maxWidth: width }}>
            <header ref={head} className="mb-8">
              {/* A book without an evangelist opens with the vine; a Gospel's portrait closes its first chapter instead. */}
              {firstChapter && !portrait && <Ornament name="vine" className="mx-auto mb-5 w-full max-w-[26rem]" />}
              {b && b.shelf !== "protestant" && !(GREEK_OF[bookId] && kjvRef({ book: bookId, chapter: location.chapter, verse: 0 }).book === GREEK_OF[bookId]) && (
                <Badge variant="outline" className="mb-3">{SHELVES.find((s) => s.id === b.shelf)?.label}</Badge>
              )}
              <Masthead bookId={bookId} chapter={location.chapter} />
            </header>

            {/* Side by side and the interlinear set the painting above the text; plain reading sets it in the text. */}
            {chapterPaintings.length > 0 && (columnsOf(ts!, bookId).length > 1 || interlinear) && (
              <ChapterPainting paintings={chapterPaintings} at={0} onAt={() => {}} className="mx-auto mb-8 w-[min(100%,30rem)]" />
            )}
            {columnsOf(ts!, bookId).length > 1 ? (
              <Parallel ts={columnsOf(ts!, bookId)} bookId={bookId} chapter={location.chapter} picked={picked} onPick={onPick} />
            ) : interlinear ? (
              <Interlinear verses={verses} bookId={bookId} picked={picked} onPick={onPick} />
            ) : (
              <Chapter
                key={`${bookId}.${location.chapter}`}
                verses={verses}
                paintings={chapterPaintings}
                plates={chapterPlates}
                columns={columns}
                picked={picked}
                onPick={onPick}
                onPlateRef={(r) => read(r, { select: true })}
                capArt={platesInBook(plates, bookId)[0]?.thumb}
                capFrame={chapterPlates.length === 0 && chapterPaintings.length === 0 ? (EVANGELIST[bookId] ?? mark) : undefined}
                portrait={firstChapter ? portrait : undefined}
                refs={refs}
                notesAt={notesAt}
                taper={taper ? TAPER_VERSES : 0}
              />
            )}

            {/* In plain reading the portrait sits in the last verses (Chapter); side by side and the interlinear close with it here. */}
            {firstChapter && portrait && (columnsOf(ts!, bookId).length > 1 || interlinear) && <Tailpiece portrait={portrait} />}
            {/* A book ends with its cross: Finis under it, or the last verses narrowing to a point above it (Settings). */}
            {lastChapter ? taper ? <TaperMark mark={mark} name={bookName(bookId)} /> : <Finis mark={mark} /> : <Fleuron />}
            {/* The foot of the page: a folio in the middle, and the next chapter's first word, its catchword, at the right. */}
            <nav className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
              <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => chapterStep(-1)}>
                <Icon name="chevron-left" /> Previous
              </Button>
              <div className="text-center leading-tight">
                <p className="font-garamond text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  {bookName(bookId)} <span className="text-brand">·</span> {roman(location.chapter)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{main.sourceOf(bookId).name}</p>
              </div>
              {next ? (
                <button
                  type="button"
                  className="justify-self-end font-garamond text-lg italic text-foreground underline-offset-4 hover:text-brand hover:underline"
                  aria-label={`Next chapter, ${formatRef(next)}`}
                  title={formatRef(next)}
                  onClick={() => chapterStep(1)}
                >
                  {catchword ?? "Next"}
                </button>
              ) : (
                <span />
              )}
            </nav>
          </article>
        </div>
        <InkIn turn={`${bookId}.${location.chapter}`} />
        </div>
        </GlassScope>
      </div>
      {/* The size, shown over the text for a moment as it changes. */}
      <SizeHud value={textSize} className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2" />
      {selected && selection.length > 0 && <VersePanel refSel={selected} verses={selection} translations={ts!} onClose={() => select(null)} shelves={shelves} onNavigate={(r) => read(r, { select: true })} onSetParallel={(p) => set({ parallel: p })} />}
    </div>
  );
}

/**
 * The book's title at the top left, as a masthead: big blackletter, the
 * chapter under it, and for a Gospel its evangelist's dithered mark beside it.
 */
function Masthead({ bookId, chapter }: { bookId: string; chapter: number }) {
  const mark = EVANGELIST[bookId];
  return (
    <div className="flex items-center gap-4 @3xl:gap-5">
      {mark && <Ornament name={mark} label={ORNAMENTS[mark].title} className="h-16 @3xl:h-24" />}
      <div className="min-w-0">
        <h1 className="font-blackletter text-5xl leading-none text-foreground @3xl:text-7xl">{bookName(bookId)}</h1>
        <p className="mt-1 font-garamond text-lg italic text-muted-foreground @3xl:text-xl">{bookId === "Ps" ? `Psalm ${chapter}` : `Chapter ${chapter}`}</p>
      </div>
    </div>
  );
}

/** A Gospel's first chapter closes with its evangelist's portrait at the bottom right (a sixteenth-century woodcut, each with his symbol). */
function Tailpiece({ portrait }: { portrait: Plate }) {
  return (
    <figure className="ml-auto mt-10 w-36 @3xl:w-40">
      <Engraving plate={portrait} size="thumb" className="w-full" />
      <figcaption className="mt-1 text-right font-garamond text-xs italic text-muted-foreground">{portrait.title}, {plateCredit(portrait)}</figcaption>
    </figure>
  );
}

/**
 * The same portrait set into the chapter's last verses, at the bottom right
 * of the last column with the text wrapping round it. Spans, as it sits
 * inside a paragraph.
 */
function TailFloat({ portrait }: { portrait: Plate }) {
  return (
    <span className="float-right mb-1 ml-5 mt-1.5 block w-36 @3xl:w-40" data-tail role="figure" aria-label={`${portrait.title}, ${plateCredit(portrait)}`}>
      <Engraving plate={portrait} size="thumb" className="block w-full" />
      <span className="mt-1 block text-right font-garamond text-xs leading-snug italic text-muted-foreground">{portrait.title}, {plateCredit(portrait)}</span>
    </span>
  );
}

/** About how much text runs beside the portrait, in characters: the first guess at where it is set into the last verses. */
const TAIL_CHARS = 340;

/** A chapter's painting dissolves into the page on all four sides. */
const FOUR_SIDES = { top: 0.1, right: 0.14, bottom: 0.1, left: 0.14 };

/**
 * A painting of the chapter, kept as painted in the middle and dotted where
 * it dissolves, with its caption. Several (Matthew 26 has three) take turns
 * by the dots under the caption.
 */
function ChapterPainting({ paintings, at, onAt, className, style }: { paintings: Painting[]; at: number; onAt: (i: number) => void; className?: string; style?: React.CSSProperties }) {
  const openLook = useStudy((s) => s.openLook);
  const read = useStudy((s) => s.read);
  const mode = useStudy((s) => s.illustrations);
  if (mode !== "full") return null;
  const p = paintings[Math.min(at, paintings.length - 1)];
  const art = heroArt(p);
  return (
    <figure className={className} style={style}>
      <PaintingArt
        key={p.id}
        src={art.src}
        dot={2}
        look={{ colour: art.colour, focusX: art.focusX, focusY: art.focusY, edges: FOUR_SIDES, shadow: art.shadow, grain: 0.06 }}
        label={art.label}
        className="w-full"
        style={{ aspectRatio: `${p.full.width} / ${p.full.height}` }}
      />
      <figcaption className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-xs text-muted-foreground">
        <button type="button" className="font-garamond text-sm italic text-foreground hover:underline" onClick={() => openLook({ kind: "painting", id: p.id })}>
          {p.title}
        </button>
        <span>{paintingCredit(p)}</span>
        {p.ref && (
          <button type="button" className="underline-offset-2 hover:underline" onClick={() => read(p.ref!, { select: true })}>
            {formatRef(p.ref)}
          </button>
        )}
        <Button variant="ghost" size="xs" onClick={() => openLook({ kind: "painting", id: p.id })}>
          <Icon name="expand" size="xs" /> Look
        </Button>
        {paintings.length > 1 && (
          <span className="flex gap-1.5" role="tablist" aria-label="Paintings of this chapter">
            {paintings.map((q, k) => (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={k === at}
                aria-label={q.title}
                onClick={() => onAt(k)}
                className={cn("size-2 rounded-full", k === at ? "bg-brand" : "bg-muted-foreground/40 hover:bg-muted-foreground")}
              />
            ))}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/** An element's width, kept current. */
function useWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The border box: a margin of notes is padding, and must not shrink what decides whether it fits.
    const ro = new ResizeObserver(([e]) => setW((e.target as HTMLElement).offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/** How a chapter's lead picture sits in two columns of text: in the middle with the text round it, and where. */
const CENTRE = {
  /** The picture's width, in rem: a tall one narrower than a wide one. */
  width: (d: { width: number; height: number }) => (d.height > d.width ? 22 : 26),
  /** How far into the text it starts, in rem, so a few lines run full width above it. */
  down: 9,
  /** Room for the caption under it, in rem. */
  caption: 3.5,
  /** The column gap (3rem, as `.scripture.columns`) and the clear space between painting and text. */
  gap: 3,
  margin: 1.25,
  /** The narrowest text beside it, in rem, before it falls back to a spread. */
  minText: 12,
  /** The least text, in characters, worth wrapping round it (a column must run past the picture's foot). */
  minChars: 2400,
};

function Chapter({
  verses: all,
  paintings,
  plates,
  columns,
  picked,
  onPick,
  onPlateRef,
  capArt,
  capFrame,
  portrait,
  refs: refsWanted,
  notesAt,
  taper,
}: {
  verses: Verse[];
  /** The chapter's paintings; with its plates, set in the text (see `lead`). */
  paintings: Painting[];
  plates: ReturnType<typeof usePlates>;
  columns: boolean;
  picked: Set<number>;
  onPick: OnPick;
  onPlateRef: (r: Ref) => void;
  /** A plate of this book, dithered small under the chapter's initial. */
  capArt?: { file: string; dir?: string; width: number; height: number };
  /** A chapter with no picture: its initial is framed, with this mark faint behind it (FramedCap). */
  capFrame?: OrnamentName;
  /** A Gospel's evangelist, closing its first chapter in the last verses (TailFloat). */
  portrait?: Plate;
  /** Two columns with the cross references in a column between them. */
  refs: boolean;
  /** Where your notes show: beside their verses, or under the chapter (also where the margins do not fit). */
  notesAt: "margin" | "foot";
  /** How many of the last verses narrow to a point, the book's ending (0: none). */
  taper: number;
}) {
  const notebook = useNotebooks((s) => s.active);
  const notes = useNotebooks((s) => s.notes);
  // The verses set in the columns; a tapered ending's are set after them.
  const verses = useMemo(() => (taper ? all.slice(0, -taper) : all), [all, taper]);
  const tapered = useMemo(() => (taper ? all.slice(-taper) : []), [all, taper]);
  const book = all[0]?.book ?? "";
  const chapterNo = all[0]?.chapter ?? 0;
  const here = useMemo(() => chapterNotes(notes, notebook, book, chapterNo), [notes, notebook, book, chapterNo]);
  const refsOf = useChapterRefs(verses, refsWanted);
  const page = useRef<HTMLDivElement>(null);
  const pageWidth = useWidth(page);
  // The references need two columns to stand between: a page narrow enough to set one column (styles.css, 40rem) sets none.
  const refs = refsWanted && (pageWidth === 0 || pageWidth > 40 * 16);
  const highlights = useNotebooks((s) => s.highlights);
  const hl = useMemo(() => new Set(highlights.filter((h) => h.notebook === notebook).map((h) => sameVerse(h.ref))), [highlights, notebook]);

  // Paragraphs follow the pilcrows; a chapter without any is one paragraph.
  // A paragraph also breaks after a verse that has a picture, so the picture
  // sits right after the verse it depicts rather than at the end of a long block.
  const anchor = (p: { ref: Ref | null }) => p.ref?.verseEnd ?? p.ref?.verse;
  const [at, setAt] = useState(0);
  const painting = paintings[Math.min(at, paintings.length - 1)];
  const paintingVerse = paintings[0] ? anchor(paintings[0]) : undefined;
  const plateVerses = useMemo(() => new Set([...plates.map(anchor), paintingVerse]), [plates, paintingVerse]);
  const paras = useMemo(() => {
    const out: Verse[][] = [];
    let breakNext = false;
    for (const v of verses) {
      if (!out.length || ((v.para || breakNext) && out[out.length - 1].length)) out.push([]);
      out[out.length - 1].push(v);
      breakNext = plateVerses.has(v.verse);
    }
    return out;
  }, [verses, plateVerses]);

  // Plates sit after the paragraph holding the verse they depict.
  // (The lead plate is left out while it sits in the middle of the page.)
  const platesAfter = (p: Verse[]) => plates.filter((pl) => pl.ref && p[p.length - 1]?.verse === anchor(pl) && !(centre && pl === leadPlate));

  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);

  // The verse the portrait is set before: far enough from the end that the
  // last lines run down beside it.
  // A first guess by length; measured below, and moved a verse later at a
  // time while the last lines still run on under it.
  const tailStart = useMemo(() => {
    let n = 0;
    for (let i = verses.length - 1; i >= 0; i--) {
      n += verses[i].raw.length;
      if (n >= TAIL_CHARS) return i;
    }
    return 0;
  }, [verses]);
  const [tail, setTail] = useState({ key: "", shift: 0, done: false });
  const tailVerse = portrait ? verses[Math.min(verses.length - 1, tailStart + tail.shift)]?.verse : undefined;

  // Notes go in the margins where there is room for them beside the text, else under the chapter.
  const rem = 16;
  const margins = notesAt === "margin" && here.length > 0 && pageWidth >= ((columns ? 40 : 28) + 2 * MARGIN) * rem;
  const foot = here.length > 0 && !margins;
  const letters = useMemo(() => {
    const m = new Map<number, string[]>();
    here.forEach((n, i) => m.set(n.verse, [...(m.get(n.verse) ?? []), noteLetter(i)]));
    return m;
  }, [here]);

  // Where the subject turns most sharply, marked as a printer marked a new paragraph (a setting).
  const turnsOn = useStudy((s) => s.turns);
  const turns = useTurns(all[0]?.book ?? "", all[0]?.chapter ?? 0, useMemo(() => all.map((v) => v.verse), [all]), turnsOn);
  const verseSpan = (v: Verse, first: boolean) => {
    const osis = `${v.book}.${v.chapter}.${v.verse}`;
    // With no notes shown beside or under the chapter, a note is marked once, where each of its runs of verses ends.
    const hasNote = !here.length && notebook && notes.some((n) => n.notebook === notebook && noteEndsAt(n, osis));
    return (
      <Fragment key={v.verse}>
        {portrait && v.verse === tailVerse && <TailFloat portrait={portrait} />}
        <span data-v={v.verse} data-active={picked.has(v.verse)} data-hl={hl.has(sameVerse(osis))} onMouseDown={noTextSelect} onClick={(e) => onPick(v, e)} className="cursor-pointer">
          {turns.has(v.verse) && <span className="turn-mark" title="The subject turns here">¶</span>}
          <VerseText number={v.verse} raw={v.raw} dropcap={first} capFrame={first ? capFrame : undefined} capArt={first && capArt && !capFrame ? plateUrl(capArt) : undefined} />
          {foot && letters.get(v.verse) && <sup className="ml-0.5 font-garamond text-[0.7em] italic text-brand">{letters.get(v.verse)!.join(",")}</sup>}
          {hasNote && <Icon name="note" size="xs" className="mx-0.5 inline align-baseline text-brand" />}{" "}
        </span>
      </Fragment>
    );
  };

  const para = (p: Verse[], pi: number) => (
    <Fragment key={pi}>
      <p className="mb-4">{p.map((v, vi) => verseSpan(v, pi === 0 && vi === 0))}</p>
      {platesAfter(p).map((pl) => (
        <PlateFigure key={pl.id} plate={pl} onOpenRef={() => pl.ref && onPlateRef(pl.ref)} className="[column-span:all]" />
      ))}
    </Fragment>
  );

  // Every chapter with art is laid out the same way. Its lead picture (its
  // painting, else its first plate) sits in the middle of the page in two
  // columns with room on either side, both columns running round it, as in an
  // illustrated Bible. Every other picture, and the lead where there is no
  // room, is set across the columns right after the verse it shows.
  const leadPlate = painting ? undefined : plates.find((pl) => pl.ref);
  const dims = painting?.full ?? leadPlate?.full;
  const W = dims ? CENTRE.width(dims) : 0;
  const gap = refs ? REFS_GAP : CENTRE.gap;
  const hole = W / 2 - gap / 2 + CENTRE.margin;
  const chars = verses.reduce((n, v) => n + v.raw.length, 0);
  const H = dims ? (W * dims.height) / dims.width + CENTRE.caption : 0;
  // Measured below: what the layout was keyed on when the text proved too short to run past the picture.
  const [short, setShort] = useState("");
  const textSize = useStudy((s) => s.textSize);
  const face = useStudy((s) => s.face);
  const key = `${Math.round(width)}|${textSize}|${face}|${verses.length}|${at}`;
  const centre = !!dims && columns && chars >= CENTRE.minChars && width >= (gap + 2 * (hole + CENTRE.minText)) * rem && short !== key;

  // The left column takes verses until it is at least as tall as the right:
  // a binary search over where to cut, measured before paint, again whenever
  // the width, the text size or the painting changes.
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState(-1);
  // `gaps`: each cut tried, and how much taller the left column was there.
  const search = useRef({ key: "", lo: 0, hi: 0, gaps: new Map<number, number>(), done: false });
  useLayoutEffect(() => {
    if (!centre) return;
    const s = search.current;
    // Again once the portrait has moved: where it sits changes the right column's height.
    const searchKey = `${key}|${tail.shift}`;
    if (s.key !== searchKey) {
      Object.assign(s, { key: searchKey, lo: 1, hi: verses.length - 1, gaps: new Map(), done: false });
      setCut(Math.floor((s.lo + s.hi) / 2));
      return;
    }
    if (!left.current || !right.current || s.done) return;
    const gap = left.current.offsetHeight - right.current.offsetHeight;
    s.gaps.set(cut, gap);
    // Narrow the search by this cut, unless it has already closed.
    if (s.lo < s.hi) {
      if (gap < 0) s.lo = cut + 1;
      else s.hi = cut;
      if (s.lo < s.hi) return setCut(Math.floor((s.lo + s.hi) / 2));
    }
    // `k` is the first cut where the left is at least as tall. That can leave
    // it a long verse over, so one verse back is tried, and kept if it ends
    // closer.
    const k = s.lo;
    if (!s.gaps.has(k)) return setCut(k);
    if (k > 1 && s.gaps.get(k)! > 0 && !s.gaps.has(k - 1)) return setCut(k - 1);
    const best = s.gaps.has(k - 1) && Math.abs(s.gaps.get(k - 1)!) < Math.abs(s.gaps.get(k)!) ? k - 1 : k;
    if (best !== cut) return setCut(best);
    s.done = true;
    // Balanced: if the columns end above the picture's foot, set it after its verse instead.
    if (left.current.offsetHeight < (CENTRE.down + H) * rem) setShort(key);
  });

  // Once the columns are balanced: does the text end above the portrait's foot?
  useLayoutEffect(() => {
    if (!portrait || !box.current || (centre && !search.current.done)) return;
    const k = `${key}|${centre}`;
    if (tail.key !== k) return setTail({ key: k, shift: 0, done: false });
    if (tail.done) return;
    const fig = box.current.querySelector("[data-tail]");
    const vs = box.current.querySelectorAll("[data-v]");
    const rects = vs[vs.length - 1]?.getClientRects();
    if (!fig || !rects?.length) return setTail({ ...tail, done: true });
    const over = rects[rects.length - 1].bottom - fig.getBoundingClientRect().bottom;
    const line = parseFloat(getComputedStyle(vs[vs.length - 1]).lineHeight) || 28;
    if (over > line / 2 && tailStart + tail.shift < verses.length - 1) setTail({ ...tail, shift: tail.shift + 1 });
    else setTail({ ...tail, done: true });
  });

  // Where each verse starts on the page, for the references and notes set beside them.
  const { tops, bands } = useVerseTops(page, `${key}|${cut}|${tail.shift}|${here.length}|${refsOf.size}|${margins}|${refs}`, refs || margins);
  const shell = (body: React.ReactNode) => (
    <div ref={page} className="relative" style={{ paddingInline: margins ? `${MARGIN}rem` : undefined }}>
      {/* The references run beside the columns and end with them. */}
      <div className="relative">
        {body}
        {refs && (
          <Rail
            items={[...refsOf].flatMap(([v, list]) => {
              const t = tops.get(v);
              return t ? [{ key: v, top: t.top, node: <RefsEntry verse={v} refs={list} /> }] : [];
            })}
            avoid={bands}
            className={cn("left-1/2 -translate-x-1/2 px-2", !centre && "border-x border-border/70")}
            style={{ width: `${REFS_GAP - 1}rem` }}
          />
        )}
      </div>
      {tapered.length > 0 && <Taper className="scripture printed mt-2">{tapered.map((v) => verseSpan(v, false))}</Taper>}
      {margins &&
        (["left", "right"] as const).map((side) => (
          <Rail
            key={side}
            className={side === "left" ? "left-0" : "right-0"}
            style={{ width: `${MARGIN - 1.5}rem` }}
            items={here.flatMap(({ note, verse }) => {
              const t = tops.get(verse);
              if (!t || (columns ? t.side : "right") !== side) return [];
              return [{ key: note.id, top: t.top, node: <MarginNote side={side} text={gloss(note.body)} onOpen={() => onPlateRef({ book, chapter: chapterNo, verse })} /> }];
            })}
          />
        ))}
      {foot && <FootNotes items={here.map(({ note, verse }, i) => ({ key: note.id, letter: noteLetter(i), verse, text: gloss(note.body, 400) }))} onOpen={(verse) => onPlateRef({ book, chapter: chapterNo, verse })} />}
    </div>
  );

  if (centre) {
    // Paragraphs on each side of the cut; one it falls inside runs on at the top of the right column.
    const k = cut < 0 ? Math.floor(verses.length / 2) : cut;
    const halves: [Verse[][], Verse[][]] = [[], []];
    let n = 0;
    for (const p of paras) {
      const a = p.slice(0, Math.max(0, k - n));
      const b = p.slice(a.length);
      if (a.length) halves[0].push(a);
      if (b.length) halves[1].push(b);
      n += p.length;
    }
    const place = { className: "absolute left-1/2 my-0 -translate-x-1/2", style: { top: `${CENTRE.down}rem`, width: `${W}rem` } };
    // One float from the top, the text wrapping only round its lower part, so
    // the drop cap (a float too) still sits on the first line.
    const cutout = (side: "left" | "right") => (
      <div aria-hidden style={{ float: side, width: `${hole}rem`, height: `${CENTRE.down + H}rem`, shapeOutside: `inset(${CENTRE.down}rem 0 0 0)` }} />
    );
    return shell(
      <div ref={box} className="scripture printed relative grid grid-cols-2 items-start" style={{ columnGap: `${gap}rem` }}>
        <div ref={left} className="flow-root">
          {cutout("right")}
          {halves[0].map(para)}
        </div>
        <div ref={right} className="flow-root">
          {cutout("left")}
          {halves[1].map((p, i) => para(p, halves[0].length + i))}
        </div>
        {painting ? (
          <ChapterPainting paintings={paintings} at={at} onAt={setAt} {...place} />
        ) : (
          leadPlate && <PlateFigure plate={leadPlate} onOpenRef={() => leadPlate.ref && onPlateRef(leadPlate.ref)} {...place} />
        )}
      </div>,
    );
  }

  // Otherwise it is set across the columns right after the verse it shows.
  return shell(
    <div ref={box} className={cn("scripture printed", columns && "columns")} style={refs ? { columnGap: `${REFS_GAP}rem`, columnRule: "none" } : undefined}>
      {paras.map((p, pi) => (
        <Fragment key={pi}>
          {para(p, pi)}
          {painting && p[p.length - 1]?.verse === paintingVerse && (
            <ChapterPainting paintings={paintings} at={at} onAt={setAt} className="mx-auto my-6 w-[min(100%,30rem)] [column-span:all]" />
          )}
        </Fragment>
      ))}
    </div>,
  );
}

/**
 * Interlinear reading: each verse, then its Hebrew or Greek word by word with
 * a transliteration and an English gloss under each (STEPBible, CC BY).
 * Books without the original-language data (the deuterocanon) read plainly.
 */
function Interlinear({ verses, bookId, picked, onPick }: { verses: Verse[]; bookId: string; picked: Set<number>; onPick: OnPick }) {
  const [words, setWords] = useState<BookWords | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setWords(undefined);
    loadInterlinear(GREEK_OF[bookId] ?? bookId).then((w) => live && setWords(w));
    return () => {
      live = false;
    };
  }, [bookId]);
  if (words === undefined) return <div className="grid place-items-center py-10"><Spinner /></div>;
  return (
    <div className="scripture space-y-6">
      {!words && <p className="font-sans text-sm text-muted-foreground">No Hebrew or Greek for this book here: the interlinear covers the 66 books.</p>}
      {verses.map((v) => {
        const at = kjvRef(v);
        const ws = (at.book === (GREEK_OF[bookId] ?? bookId) && words?.[`${at.chapter}.${at.verse}`]) || [];
        const rtl = isHebrew(ws);
        return (
          <div key={v.verse} data-v={v.verse} data-active={picked.has(v.verse)} onMouseDown={noTextSelect} onClick={(e) => onPick(v, e)} className="cursor-pointer">
            <p>
              <sup className="vnum">{v.verse}</sup>
              <VerseText raw={v.raw} />
            </p>
            {ws.length > 0 && (
              <div dir={rtl ? "rtl" : "ltr"} className="mt-2 flex flex-wrap gap-x-4 gap-y-3">
                {ws.map((w, i) => (
                  <span key={i} className="flex flex-col items-center text-center" title={`${w[3]} · ${w[4]}`}>
                    <span className={cn("leading-tight text-foreground", rtl ? "font-serif text-[1.35em]" : "text-[1.1em]")} lang={rtl ? "he" : "grc"}>{w[0]}</span>
                    <span dir="ltr" className="font-sans text-[0.62em] italic text-muted-foreground">{w[1]}</span>
                    <span dir="ltr" className="max-w-[9rem] font-sans text-[0.66em] text-foreground/80">{w[2]}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <p className="font-sans text-xs text-muted-foreground">Hebrew (Leningrad Codex) and Greek (NA28 base text) with glosses from STEPBible, Tyndale House, CC BY 4.0.</p>
    </div>
  );
}

function RunText({ r }: { r: Run }) {
  const body = r.supplied ? <em className="supplied">{r.text}</em> : r.text;
  return r.wj ? <span className="wj">{body}</span> : <>{body}</>;
}

/**
 * Printed text: the KJV's supplied words in italics, the words of Christ
 * marked (red when red letter is on), an optional drop cap.
 */
export function VerseText({ raw, dropcap = false, capArt, capFrame, number }: { raw: string; dropcap?: boolean; capArt?: string; capFrame?: OrnamentName; number?: number }) {
  const parts = runs(raw);
  if (dropcap && parts[0] && !parts[0].supplied && parts[0].text) {
    const [head, ...rest] = parts;
    return (
      <>
        {capFrame ? (
          <FramedCap letter={head.text[0]} mark={capFrame} />
        ) : (
          <span className={cn("dropcap", capArt && "relative isolate")} aria-hidden>
            {/* A drop cap over a tiny cut of the book's art, as early printers set them. */}
            {capArt && <Dither inline src={capArt} dot={1} reveal={false} focusY={35} className="absolute inset-x-[-0.05em] inset-y-[0.02em] -z-10 text-muted-foreground opacity-35" />}
            {head.text[0]}
          </span>
        )}
        {number !== undefined && <sup className="vnum">{number}</sup>}
        {/* After the number, so a screen reader hears "1 Now", not "N 1 ow"; the cap above is hidden from it. */}
        <span className="sr-only">{head.text[0]}</span>
        <RunText r={{ ...head, text: head.text.slice(1) }} />
        {rest.map((r, i) => <RunText key={i} r={r} />)}
      </>
    );
  }
  if (number !== undefined && parts[0]) {
    const [first, ...rest] = parts;
    const word = first.text.match(/^\s*\S+/)?.[0] ?? first.text;
    return (
      <>
        <span className="verse-lead"><sup className="vnum">{number}</sup><RunText r={{ ...first, text: word }} /></span>
        <RunText r={{ ...first, text: first.text.slice(word.length) }} />
        {rest.map((r, i) => <RunText key={i} r={r} />)}
      </>
    );
  }
  return <>{parts.map((r, i) => <RunText key={i} r={r} />)}</>;
}

/** Parallel columns for a book: one per distinct text (every translation borrows 1 Enoch from the same one). */
function columnsOf(ts: Translation[], bookId: string): Translation[] {
  const seen = new Set<string>();
  const has = (t: Translation) => t.hasBook(bookId) || t.hasBook(t.resolve({ book: bookId, chapter: 1, verse: 0 }).book);
  return ts.filter((t) => has(t) && !seen.has(t.sourceOf(bookId).id) && seen.add(t.sourceOf(bookId).id));
}

function Parallel({ ts, bookId, chapter, picked, onPick }: { ts: Translation[]; bookId: string; chapter: number; picked: Set<number>; onPick: OnPick }) {
  const nums = useMemo(() => {
    const set = new Set<number>();
    for (const t of ts) for (const v of t.chapter(bookId, chapter)) set.add(v.verse);
    return [...set].sort((a, b) => a - b);
  }, [ts, bookId, chapter]);
  return (
    <div className="scripture">
      <div className="small-head grid gap-x-8 border-b border-border pb-2 text-muted-foreground" style={{ gridTemplateColumns: `repeat(${ts.length}, minmax(0, 1fr))` }}>
        {ts.map((t) => (
          <span key={t.meta.id}>{t.sourceOf(bookId).abbr} · {t.sourceOf(bookId).language}</span>
        ))}
      </div>
      {nums.map((n) => (
        <div
          key={n}
          data-v={n}
          data-active={picked.has(n)}
          onMouseDown={noTextSelect}
          onClick={(e) => onPick({ book: bookId, chapter, verse: n }, e)}
          className="grid cursor-pointer gap-x-8 border-b border-border/40 py-2"
          style={{ gridTemplateColumns: `repeat(${ts.length}, minmax(0, 1fr))` }}
        >
          {ts.map((t, i) => {
            const v = t.verse({ book: bookId, chapter, verse: n });
            return (
              <div key={i} className="text-[0.92em]">
                <sup className="vnum">{n}</sup>
                {v ? <VerseText raw={v.raw} /> : <span className="text-muted-foreground">–</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function ReaderToolbar({ t, bookId, picker, onPicker }: { t: Translation; bookId: string; picker: Picker; onPicker: (p: Picker) => void }) {
  const { location, shelves, translation, parallel, columns, selected, interlinear, textSize, read, set } = useStudy();
  const opens = (which: Exclude<Picker, null>) => ({ open: picker === which, onOpenChange: (o: boolean) => onPicker(o ? which : null) });
  const [catalog] = useCatalog();
  const books = t.readingBooks(shelves);
  // Side by side shows every translation in its own column, so the interlinear
  // and two columns (which lay out one translation) wait until it is closed.
  const solo = parallel.length === 0;
  const needsSolo = " (close Parallel first)";

  return (
    <Toolbar className="min-w-0 gap-1 overflow-hidden border-b border-border/60 px-3 @xl:gap-2">
      <BookPicker t={t} books={books} bookId={bookId} chapter={location.chapter} onGo={(b, c) => read({ book: b, chapter: c, verse: 0 })} {...opens("book")} />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="hidden @md:inline-flex" aria-label="Previous chapter" onClick={() => chapterStep(-1)}><Icon name="chevron-left" /></Button>
        </TooltipTrigger>
        <TooltipContent>Previous chapter ( [ )</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="hidden @md:inline-flex" aria-label="Next chapter" onClick={() => chapterStep(1)}><Icon name="chevron-right" /></Button>
        </TooltipTrigger>
        <TooltipContent>Next chapter ( ] )</TooltipContent>
      </Tooltip>
      <ToolbarSpacer />
      <TranslationPicker catalog={catalog ?? []} source={t.sourceOf(bookId)} value={translation} onChange={(id) => set({ translation: id })} {...opens("translation")} />
      <div className="hidden @4xl:flex">
        <SizeStepper value={textSize} onChange={(px) => set({ textSize: px })} hud={false} />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={parallel.length ? "secondary" : "ghost"} size="sm" aria-label="Parallel">
            <Icon name="split-vertical" /> <span className="hidden @lg:inline">Parallel</span>{parallel.length ? ` (${parallel.length})` : ""}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Read side by side with</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {(catalog ?? []).filter((m) => m.id !== translation).map((m) => (
            <DropdownMenuCheckboxItem
              key={m.id}
              checked={parallel.includes(m.id)}
              onCheckedChange={(on) => set({ parallel: on ? [...parallel, m.id] : parallel.filter((p) => p !== m.id) })}
            >
              {m.abbr} · {m.name}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant={selected ? "secondary" : "ghost"} size="icon-sm" aria-label="Verse panel" onClick={toggleVersePanel}>
            <Icon name="info" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Verse panel: notes, cross references, words ( p )</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={solo ? -1 : 0} className="hidden @xl:inline-flex">
            <Button variant={interlinear && solo ? "secondary" : "ghost"} size="icon-sm" aria-label="Interlinear" aria-pressed={interlinear && solo} disabled={!solo} onClick={() => set({ interlinear: !interlinear })}>
              <Icon name="text" />
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>Interlinear: the Hebrew and Greek under each verse{solo ? "" : needsSolo}</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={solo ? -1 : 0} className="hidden @xl:inline-flex">
            <Button variant={columns && solo ? "secondary" : "ghost"} size="icon-sm" aria-label="Two columns" aria-pressed={columns && solo} disabled={!solo} onClick={() => set({ columns: !columns })}>
              <PageColumns />
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>Two columns, like a printed Bible{solo ? "" : needsSolo}</TooltipContent>
      </Tooltip>
      {/* A narrow column (the verse panel open in a small window) folds the rest in here. */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="@4xl:hidden" aria-label="More reading options">
            <Icon name="more" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => chapterStep(-1)}>
            <Icon name="chevron-left" /> Previous chapter
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => chapterStep(1)}>
            <Icon name="chevron-right" /> Next chapter
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={(e) => { e.preventDefault(); set({ textSize: Math.min(SIZES.max, textSize + 1) }); }}>
            <Icon name="add" /> Larger text ({textSize} px)
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={(e) => { e.preventDefault(); set({ textSize: Math.max(SIZES.min, textSize - 1) }); }}>
            <Icon name="minus" /> Smaller text
          </DropdownMenuItem>
          <DropdownMenuCheckboxItem checked={interlinear && solo} disabled={!solo} onCheckedChange={(on) => set({ interlinear: on })}>
            Interlinear (Hebrew and Greek)
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked={columns && solo} disabled={!solo} onCheckedChange={(on) => set({ columns: on })}>
            Two columns
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Toolbar>
  );
}

export function DataMissing({ message }: { message: string }) {
  return (
    <div className="grid flex-1 place-items-center p-8">
      <div className="max-w-md text-center">
        <h2 className="font-blackletter text-3xl">The shelves are empty</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          The Bible texts have not been built yet. Run <code className="font-mono">pnpm data</code> in the project folder, then reload.
        </p>
        <p className="mt-2 font-mono text-xs text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}

/**
 * A page set in two columns of text: the kit's `text-columns` glyph, drawn
 * here until a kit release carries it (nexis-design APP-FINDINGS 18).
 */
function PageColumns() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" aria-hidden>
      <path d="M2 3.5h5M2 6h5M2 8.5h5M2 11h5M2 13.5h3.5M9 3.5h5M9 6h5M9 8.5h5M9 11h5M9 13.5h3.5" />
    </svg>
  );
}

export const ALL_BOOKS = BOOKS;
