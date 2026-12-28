import { useEffect, useMemo, useState } from "react";
import { clarity } from "@/art/ml";
import { distinctNear } from "@/lib/space";
import { citationIndex, citingVerse, type Citing } from "@/lib/workRefs";
import { loadPart, paraKind, useWorkCatalogue } from "@/lib/works";
import { useWorks } from "@/store/works";
import { sendToPage } from "@/lib/pageEvents";
import { Badge, Button, GlassScope, Icon, ScrollArea, SectionLabel, Spinner, Textarea, Tooltip, TooltipContent, TooltipTrigger, cn } from "@nexis/design";
import { listTranslations, loadTranslation, type Translation, type TranslationMeta, type VerseIndex } from "@/lib/bible";
import { book as bookOf, formatRef, kjvRef, osisOf, parseOsis, sameVerse, type Ref, type Shelf } from "@/lib/canon";
import { useCatalog, useGraph, useIndex } from "@/lib/hooks";
import { useFlip } from "@/lib/flip";
import { rankXrefs, XREF_LEVELS, type XrefRanking } from "@/lib/jev";
import { moreLikeThis } from "@/lib/semantic";
import { markShared, phrases, sharedStems } from "@/lib/parallels";
import { rediscover, type Kinship, type Recalled } from "@/lib/rediscover";
import { loadGraph } from "@/lib/xrefs";
import { topicsForVerse, type Topic } from "@/lib/topics";
import { noteCovers, noteSpans, spanFields, spansLabel, spansOf, useNotebooks, type Span } from "@/store/notebooks";
import { useStudy } from "@/store/study";
import { VerseText } from "./ReadView";
import { PassageQuestions } from "./PassageQuestions";
import { wordDiff } from "./diff";
import { StrongsEntry, VerseWords } from "./WordStudy";
import { VerseReading } from "@/features/search/JevReading";
import { usePaintings, usePlates } from "@/art/Art";
import { depicts, paintingCredit, paintingUrl, plateCredit, plateUrl } from "@/lib/art";
import { PlacesAndPeople } from "@/features/atlas/VerseAtlas";
import { NoteBody } from "@/features/notebooks/NoteBody";
import { companionLinks } from "@/lib/companions";
import { copyText } from "@/lib/clipboard";
import { onPageRequest } from "@/lib/pageEvents";

// Beside the text while the reader is wide enough to hold both; on a narrower
// one (a small laptop, a half-screen window) it floats over the text instead
// of squeezing it to a ribbon (the reader is the `reader` container).
export const PANEL = cn(
  "flex w-[clamp(18rem,34vw,25rem)] shrink-0 flex-col border-l border-border/60 bg-card/60",
  "@max-[44rem]/reader:absolute @max-[44rem]/reader:top-11 @max-[44rem]/reader:bottom-0 @max-[44rem]/reader:right-0 @max-[44rem]/reader:z-30 @max-[44rem]/reader:bg-card @max-[44rem]/reader:shadow-xl",
);

const label = (osis: string) => {
  const r = parseOsis(osis);
  return r ? formatRef(r) : osis;
};

type PanelProps = {
  refSel: Ref;
  translations: Translation[];
  shelves: Shelf[];
  onClose: () => void;
  onNavigate: (r: Ref) => void;
  onSetParallel: (ids: string[]) => void;
};

/** The verse panel: one verse in full, or the passage of several picked verses with their notes. */
export function VersePanel({ verses, ...props }: PanelProps & { verses: number[] }) {
  const { book, chapter } = props.refSel;
  if (verses.length > 1) return <PassagePanel book={book} chapter={chapter} verses={verses} translations={props.translations} shelves={props.shelves} onNavigate={props.onNavigate} onClose={props.onClose} />;
  return <OneVerse {...props} refSel={{ book, chapter, verse: verses[0] ?? props.refSel.verse }} />;
}

/**
 * Several verses picked with ctrl and shift click (Romans 8:2-5, 9-11): the
 * passage as one reading, and notes that cover all of it.
 */
function PassagePanel({ book, chapter, verses, translations, shelves, onClose, onNavigate }: Pick<PanelProps, "translations" | "shelves" | "onClose" | "onNavigate"> & { book: string; chapter: number; verses: number[] }) {
  const main = translations[0];
  const spans = useMemo(() => spansOf(book, chapter, verses), [book, chapter, verses]);
  const osisList = useMemo(() => verses.map((v) => `${book}.${chapter}.${v}`), [book, chapter, verses]);
  const title = spansLabel(spans, label);
  const ranges = spans.map((s) => ({ book, chapter, verse: +s.start.split(".")[2], verseEnd: s.end ? +s.end.split(".")[2] : undefined }));
  const { active, highlights, toggleHighlight } = useNotebooks();
  const lit = new Set(highlights.filter((h) => h.notebook === active).map((h) => sameVerse(h.ref)));
  const allLit = !!active && osisList.every((o) => lit.has(sameVerse(o)));
  const copy = () => {
    const text = ranges.map((r) => main.range(r).map((v) => v.text).join(" ")).join(" ... ");
    void copyText(`${text} (${title}, ${main.sourceOf(book).abbr})`);
  };

  return (
    <aside data-glass-place="cards" className={PANEL}>
      <header className="flex min-h-11 shrink-0 items-center gap-1 border-b border-border/60 px-4 py-1.5">
        <h2 className="min-w-0 flex-1 text-balance font-garamond text-lg leading-tight">{title}</h2>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={allLit ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label="Highlight these verses"
              aria-pressed={allLit}
              disabled={!active}
              onClick={() => active && osisList.filter((o) => lit.has(sameVerse(o)) === allLit).forEach((o) => toggleHighlight(active, o))}
            >
              <Icon name="format-highlight" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{active ? (allLit ? "Remove the highlights" : "Highlight these verses in this notebook") : "Open a notebook to highlight"}</TooltipContent>
        </Tooltip>
        {spans.length === 1 && <MemoryButton osis={spans[0].start} end={spans[0].end} />}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Copy passage" onClick={copy}>
              <Icon name="copy" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy with reference</TooltipContent>
        </Tooltip>
        <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </Button>
      </header>
      {/* What the panel says and what you write in it stays still (Nexis R6.17). */}
      <GlassScope glass={false}>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-6 p-4">
          <section>
            <p className="small-head text-muted-foreground">{main.sourceOf(book).abbr} · {verses.length} verses</p>
            <div className="scripture mt-1 space-y-2">
              {ranges.map((r, i) => (
                <p key={r.verse}>
                  {i > 0 && <span className="mr-1 text-muted-foreground">…</span>}
                  {main.range(r).map((v) => (
                    <span key={v.verse}>
                      <VerseText number={v.verse} raw={v.raw} />{" "}
                    </span>
                  ))}
                </p>
              ))}
            </div>
          </section>
          <StudySheetAction translation={main.meta.id} refSel={{ book, chapter, verse: verses[0] }} verses={verses} />
          <PassageQuestions key={[main.meta.id, ...osisList].join("/")} translation={main} reference={{ book, chapter, verse: verses[0] }} selection={verses} shelves={shelves} onOpen={onNavigate} />
          <Notes spans={spans} verses={osisList} source={main.sourceOf(book)} />
          <p className="text-caption leading-relaxed text-muted-foreground">
            Ctrl-click a verse to add or drop it, shift-click to take every verse from the last one clicked. Click one verse alone for its cross references and words.
          </p>
        </div>
      </ScrollArea>
      </GlassScope>
    </aside>
  );
}

function StudySheetAction({ translation, refSel, verses }: { translation: string; refSel: Ref; verses?: number[] }) {
  const openStudySheet = useStudy((s) => s.openStudySheet);
  return (
    <Button variant="outline" size="sm" onClick={() => openStudySheet({ translation, ref: refSel, verses })}>
      <Icon name="document" /> Create study sheet
    </Button>
  );
}

/** Everything about one verse: other translations, cross references, topics, similar verses, your notes. */
function OneVerse({ refSel, translations, shelves, onClose, onNavigate }: PanelProps) {
  const osis = osisOf(refSel);
  const one = useMemo(() => [osis], [osis]);
  // What is keyed on the KJV's verses (art, places, words) finds the longer Esther and Daniel by them.
  const kjv = useMemo(() => kjvRef(refSel), [refSel]);
  const [index] = useIndex();
  const vi = index?.of(osis);
  const main = translations[0];
  const v = main.verse(refSel);
  const { openWalk, openTopic } = useStudy();
  // Word study reads the first open translation that carries Strong's tags.
  const tagged = translations.find((t) => t.meta.strongs);
  const [study, setStudy] = useState<string | null>(null);
  const [lastOsis, setLastOsis] = useState(osis);
  if (osis !== lastOsis) {
    setLastOsis(osis);
    setStudy(null);
  }

  return (
    <aside data-glass-place="cards" className={PANEL}>
      <header className="flex min-h-11 shrink-0 items-center gap-1 border-b border-border/60 px-4 py-1.5">
        <h2 className="min-w-0 flex-1 text-balance font-garamond text-lg leading-tight">{formatRef(refSel)}</h2>
        <HighlightButton osis={osis} />
        <MemoryButton osis={osis} />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Copy verse"
              disabled={!v}
              onClick={() => {
                void copyText(`${v?.text ?? ""} (${formatRef(refSel)}, ${main.sourceOf(refSel.book).abbr})`);
              }}
            >
              <Icon name="copy" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy with reference</TooltipContent>
        </Tooltip>
        <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </Button>
      </header>
      {/* What the panel says and what you write in it stays still (Nexis R6.17). */}
      <GlassScope glass={false}>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-6 p-4">
          <section className="space-y-3">
            {translations.filter((t, i) => i === 0 || t.sourceOf(refSel.book) === t.meta).map((t) => {
              const tv = t.verse(refSel);
              return (
                <div key={t.meta.id}>
                  <p className="small-head text-muted-foreground">{t.sourceOf(refSel.book).abbr}</p>
                  <p className="scripture mt-1">{tv ? <VerseText raw={tv.raw} /> : <span className="text-muted-foreground">Not in this translation.</span>}</p>
                </div>
              );
            })}
            {v && <VerseReading reference={formatRef(refSel)} text={v.text} translation={main.meta.id} />}
            {main.sourceOf(refSel.book) === main.meta && <CompareAll key={osis} refSel={refSel} base={main} />}
          </section>

          {v && <StudySheetAction translation={main.meta.id} refSel={refSel} />}
          <PassageQuestions key={main.meta.id + osis} translation={main} reference={refSel} selection={[refSel.verse]} shelves={shelves} onOpen={onNavigate} />

          <SeenInArt refSel={kjv} />
          <PlacesAndPeople osis={osisOf(kjv)} />
          <BeyondCanon refSel={kjv} main={main} onNavigate={onNavigate} />
          <InTheLibrary refSel={kjv} />

          {tagged && <VerseWords osis={osisOf(kjv)} t={tagged} onStudy={setStudy} />}
          {tagged && study && (
            <div className="rounded-lg bg-muted/40 p-3">
              <div className="mb-2 flex justify-end">
                <Button variant="ghost" size="icon-xs" aria-label="Close word study" onClick={() => setStudy(null)}>
                  <Icon name="close" size="xs" />
                </Button>
              </div>
              <StrongsEntry code={study} t={tagged} onNavigate={onNavigate} onStudy={setStudy} />
            </div>
          )}

          <Notes spans={[{ start: osis }]} verses={one} source={main.sourceOf(refSel.book)} />

          {vi !== undefined && index && (
            <>
              <CrossRefs vi={vi} index={index} main={main} onNavigate={onNavigate} />
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => openWalk(refSel)}>
                  <Icon name="nodes" /> Study walk from here
                </Button>
              </div>
              <Topics vi={vi} onOpen={(t) => openTopic(t.name)} />
              <NearInMeaning key={`near/${vi}/${shelves.join(",")}`} vi={vi} index={index} main={main} shelves={shelves} onNavigate={onNavigate} />
              <Similar key={`${vi}/${main.meta.id}/${shelves.join(",")}`} vi={vi} index={index} main={main} shelves={shelves} onNavigate={onNavigate} />
              <Recall key={`recall/${vi}`} vi={vi} index={index} onNavigate={onNavigate} />
            </>
          )}
        </div>
      </ScrollArea>
      </GlassScope>
    </aside>
  );
}

/** Paintings and plates that show this verse, each opening in Look. */
const KIND = { quoted: ["Quotes", "Quoted in"], echoed: ["Echoes", "Echoed in"], retold: ["Retold in", "Retells"] } as const;

/**
 * Where this verse touches the Pseudepigrapha shelf (src/lib/companions.ts): the passage on the
 * other side, as printed, and a labelled study note on how they are related.
 * Shown whether or not the Pseudepigrapha shelf is on; its badge says which
 * side is off the canon.
 */
function BeyondCanon({ refSel, main, onNavigate }: { refSel: Ref; main: Translation; onNavigate: (r: Ref) => void }) {
  const links = companionLinks(refSel);
  if (!links.length) return null;
  return (
    <section className="space-y-3">
      <SectionLabel>Beyond the canon</SectionLabel>
      {links.map(({ link, other }) => {
        const beyond = bookOf(other.book)?.shelf === "pseudepigrapha";
        const text = main.range(other).map((v) => v.text).join(" ");
        return (
          <div key={formatRef(other)}>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              {KIND[link.kind][beyond ? 0 : 1]}
              <button type="button" className="font-semibold text-brand hover:underline" onClick={() => onNavigate(other)}>{formatRef(other)}</button>
              {beyond && <Badge variant="outline">Pseudepigrapha</Badge>}
            </p>
            {text && <p className="mt-1 font-garamond text-[0.9375rem] leading-relaxed">{text}</p>}
            <p className="mt-1 text-xs italic text-muted-foreground">Study note: {link.note}</p>
          </div>
        );
      })}
    </section>
  );
}

function SeenInArt({ refSel }: { refSel: Ref }) {
  const paintings = usePaintings();
  const plates = usePlates();
  const openLook = useStudy((s) => s.openLook);
  const v = refSel.verse ?? 0;
  const shown = [
    ...paintings.filter((p) => depicts(p.ref, refSel.book, refSel.chapter, v)).map((p) => ({ kind: "painting" as const, id: p.id, title: p.title, by: paintingCredit(p), src: paintingUrl(p.thumb), colour: p.colour })),
    ...plates.filter((p) => depicts(p.ref, refSel.book, refSel.chapter, v)).map((p) => ({ kind: "plate" as const, id: p.id, title: p.title, by: plateCredit(p), src: plateUrl(p.thumb), colour: false })),
  ];
  if (!shown.length) return null;
  return (
    <section>
      <SectionLabel>Seen in art</SectionLabel>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {shown.map((a) => (
          <button key={a.id} type="button" className="group text-left" onClick={() => openLook({ kind: a.kind, id: a.id })}>
            <img src={a.src} alt="" loading="lazy" decoding="async" className={cn("aspect-[4/3] w-full rounded-sm object-cover", !a.colour && "engraving")} />
            <span className="mt-1 block font-garamond text-sm leading-tight group-hover:underline">{a.title}</span>
            <span className="text-caption text-muted-foreground">{a.by}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Learn this verse by heart (Daily, By heart); again stops. */
function MemoryButton({ osis, end }: { osis: string; end?: string }) {
  // `?? []`: a store loaded before notes version 2 (a dev window left open) has none.
  const memory = useNotebooks((s) => s.memory) ?? [];
  const toggleMemory = useNotebooks((s) => s.toggleMemory);
  const on = memory.some((c) => sameVerse(c.ref) === sameVerse(osis) && (c.end && sameVerse(c.end)) === (end && sameVerse(end)));
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant={on ? "secondary" : "ghost"} size="icon-sm" aria-label="Learn by heart" aria-pressed={on} onClick={() => toggleMemory(osis, end)}>
          <Icon name="star" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{on ? "Learning by heart (Daily). Click to stop" : "Learn by heart"}</TooltipContent>
    </Tooltip>
  );
}

function HighlightButton({ osis }: { osis: string }) {
  const { active, highlights, toggleHighlight } = useNotebooks();
  const on = !!active && highlights.some((h) => h.notebook === active && sameVerse(h.ref) === sameVerse(osis));
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={on ? "secondary" : "ghost"}
          size="icon-sm"
          aria-label="Highlight"
          disabled={!active}
          onClick={() => active && toggleHighlight(active, osis)}
        >
          <Icon name="format-highlight" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{active ? (on ? "Remove highlight" : "Highlight in this notebook") : "Open a notebook to highlight"}</TooltipContent>
    </Tooltip>
  );
}

function CompareAll({ refSel, base }: { refSel: Ref; base: Translation }) {
  const [all, setAll] = useState<Translation[] | null>(null);
  const [loading, setLoading] = useState(false);
  if (!all)
    return (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          const metas = await listTranslations();
          setAll(await Promise.all(metas.map((m) => loadTranslation(m.id))));
          setLoading(false);
        }}
      >
        {loading ? <Spinner /> : <Icon name="git-compare" />} Compare every translation
      </Button>
    );
  const baseText = base.verse(refSel)?.text ?? "";
  return (
    <div className="space-y-3 rounded-lg bg-muted/40 p-3">
      <SectionLabel>Every translation, differences from the {base.meta.abbr} marked</SectionLabel>
      {all
        .filter((t) => t.meta.id !== base.meta.id)
        .map((t) => {
          const tv = t.verse(refSel);
          return (
            <div key={t.meta.id}>
              <p className="small-head text-muted-foreground">{t.meta.abbr} · {t.meta.language}</p>
              <p className="mt-0.5 font-garamond text-[0.9375rem] leading-6">
                {tv
                  ? t.meta.language === base.meta.language
                    ? wordDiff(baseText, tv.text).map((d, i) => (
                        <span key={i} className={cn(d.kind === "add" && "rounded-sm bg-brand/12 text-foreground", d.kind === "del" && "hidden")}>{d.text}</span>
                      ))
                    : tv.text
                  : <span className="text-muted-foreground">{missing(t, refSel.book)}</span>}
              </p>
            </div>
          );
        })}
    </div>
  );
}

/** Why a translation has nothing for a verse: no such book, or a different numbering. */
function missing(t: Translation, book: string): string {
  if (t.hasBook(book)) return "Not in this translation (or numbered differently).";
  const nt = bookOf(book)?.testament === "NT";
  if (nt && !t.books().some((b) => bookOf(b)?.testament === "NT")) return `The ${t.meta.abbr} is the Old Testament only.`;
  return `This book is not in the ${t.meta.abbr}.`;
}

/** Notes on the open verse or passage: those touching any of its verses, and a new one on all of it. */
function Notes({ spans, verses, source }: { spans: Span[]; verses: string[]; source: TranslationMeta }) {
  const { active, notebooks, notes, addNote, updateNote, deleteNote, createNotebook } = useNotebooks();
  const study = useStudy();
  const [catalog] = useCatalog();
  // Content addresses: which exact edition of each translation a note was written against.
  const hashOf = (id?: string) => catalog?.find((m) => m.id === id)?.hash;
  const [draft, setDraft] = useState("");
  const mine = useMemo(() => notes.filter((n) => n.notebook === active && verses.some((o) => noteCovers(n, o))), [notes, active, verses]);
  const nb = notebooks.find((b) => b.id === active);
  const many = verses.length > 1;
  const add = (extra: { translation?: string; textHash?: string } = {}) => {
    if (!nb || !draft.trim()) return;
    addNote({ notebook: nb.id, ...spanFields(spans), body: draft.trim(), ...extra });
    setDraft("");
  };

  if (!nb)
    return (
      <section className="space-y-2">
        <SectionLabel>Notes</SectionLabel>
        <p className="text-xs text-muted-foreground">Notes live in a notebook, one per study.</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => createNotebook({ title: "My study", description: "", translations: [study.translation, ...study.parallel], shelves: study.shelves })}
        >
          <Icon name="add" /> Start a notebook
        </Button>
      </section>
    );

  return (
    <section className="space-y-2">
      <SectionLabel>Notes in {nb.title}</SectionLabel>
      {mine.map((n) => (
        <div key={n.id} className="group border-l-2 border-brand/40 bg-muted/30 py-1.5 pl-3 pr-2 transition-colors focus-within:border-brand focus-within:bg-muted/50">
          <NoteBody
            value={n.body}
            onChange={(body) => updateNote(n.id, { body })}
            className="p-1 font-garamond text-[0.9375rem] leading-relaxed"
            editClassName="min-h-16 resize-y rounded-none border-none bg-transparent p-1 font-garamond text-[0.9375rem] leading-relaxed shadow-none focus-visible:border-none focus-visible:ring-0"
          />
          <div className="flex items-center gap-2 px-1 text-caption text-muted-foreground">
            {(many || n.end || n.more) && <span className="font-garamond text-xs text-brand">{spansLabel(noteSpans(n), label)}</span>}
            {n.translation && <Badge variant="outline">{n.translation.toUpperCase()} wording</Badge>}
            {n.textHash && hashOf(n.translation) && n.textHash !== hashOf(n.translation) && (
              <span title={`Written against edition ${n.textHash}; this one is ${hashOf(n.translation)}`}>the text has changed since</span>
            )}
            <span className="flex-1" />
            <button type="button" className="opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100" onClick={() => deleteNote(n.id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={many ? "Write a note on these verses. Markdown is fine." : "Write a note on this verse. Markdown is fine."}
        className="min-h-20 font-garamond text-[0.9375rem] focus-visible:border-foreground/30 focus-visible:ring-0"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add();
        }}
      />
      <div className="flex gap-2">
        <Button size="sm" variant="brand" disabled={!draft.trim()} onClick={() => add()}>
          Add note
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={!draft.trim()}
          onClick={() => add({ translation: source.id, textHash: source.hash ?? hashOf(source.id) })}
        >
          About the {source.abbr} wording
        </Button>
      </div>
    </section>
  );
}

function CrossRefs({ vi, index, main, onNavigate }: { vi: number; index: VerseIndex; main: Translation; onNavigate: (r: Ref) => void }) {
  const [g] = useGraph();
  const [all, setAll] = useState(false);
  const [byJev, setByJev] = useState(true);
  // Keyed by verse: for one render after moving to a new verse the old
  // verse's ordering is still in state, and its indices do not fit this list.
  const [jevFor, setJev] = useState<{ vi: number; r: XrefRanking<number> } | null>(null);
  const jev = jevFor?.vi === vi ? jevFor.r : null;
  const [asking, setAsking] = useState(false);
  const links = useMemo(() => (g ? g.out(vi) : []), [g, vi]);
  const top = links.slice(0, 12);
  const item = (l: (typeof links)[number]) => {
    const r = index.ref(l.to);
    const end = l.toEnd !== l.to ? index.ref(l.toEnd) : null;
    return { r, label: formatRef(end && end.chapter === r.chapter ? { ...r, verseEnd: end.verse } : r), text: main.verse(r)?.text ?? "" };
  };

  // Jev reads the top twelve against this verse as soon as the panel opens.
  useEffect(() => {
    setJev(null);
    if (!top.length) return;
    let live = true;
    const src = index.ref(vi);
    setAsking(true);
    rankXrefs(`${main.meta.id}:${vi}`, { ref: formatRef(src), text: main.verse(src)?.text ?? "" }, top.map((l) => ({ ref: item(l).label, text: item(l).text }))).then((r) => {
      if (!live) return;
      setAsking(false);
      setJev(r ? { vi, r } : null);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vi, links, main]);

  const ranked = jev && byJev;
  const levels = new Map(jev?.ranked.map((x) => [x.item, x.level]) ?? []);
  const order = ranked ? [...jev!.ranked.map((x) => top[x.item]).filter((l): l is (typeof links)[number] => !!l), ...links.slice(12)] : links;
  const shown = all ? order : order.slice(0, 8);
  const flip = useFlip(shown.map((l) => `${l.to}-${l.toEnd}`).join());
  if (!links.length) return null;
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <SectionLabel className="flex-1">Cross references · {links.length}</SectionLabel>
        {(jev || asking) && (
          <button
            type="button"
            disabled={!jev}
            onClick={() => setByJev(!byJev)}
            className="rounded-md px-1.5 py-0.5 text-caption text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
            title={byJev ? "Order by reader votes instead" : "Order by closeness to this verse"}
          >
            {asking ? "Ordering…" : byJev ? "Closest first" : "Most voted"}
          </button>
        )}
      </div>
      {shown.map((l) => {
        const { r, label, text } = item(l);
        const i = top.indexOf(l);
        const level = ranked && i >= 0 ? levels.get(i) : undefined;
        return (
          <button key={`${l.to}-${l.toEnd}`} ref={flip(`${l.to}-${l.toEnd}`)} type="button" onClick={() => onNavigate(r)} className="block w-full rounded-md p-1.5 text-left transition-colors hover:bg-foreground/5">
            <span className="flex items-center gap-2">
              <span className="text-xs font-semibold text-brand">{label}</span>
              {ranked && level !== undefined ? (
                <span className="flex gap-0.5" title={level === null ? "Unsure" : XREF_LEVELS[Math.round(level)]}>
                  {[1, 2, 3].map((k) => (
                    <span key={k} className={cn("size-1.5 rounded-full", level !== null && level >= k - 0.5 ? "bg-foreground/70" : "bg-foreground/15")} />
                  ))}
                </span>
              ) : (
                <span className="font-mono text-micro text-muted-foreground">{l.votes}</span>
              )}
            </span>
            {text && <span className="mt-0.5 line-clamp-2 block font-garamond text-sm text-foreground/85">{text}</span>}
          </button>
        );
      })}
      {links.length > 8 && (
        <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setAll(!all)}>
          {all ? "Fewer" : `All ${links.length}`}
        </Button>
      )}
      <p className="text-micro text-muted-foreground">
        References and votes from OpenBible.info readers (CC-BY).{ranked ? " The top twelve are ordered by how closely each speaks to this verse." : ""}
      </p>
    </section>
  );
}

function Topics({ vi, onOpen }: { vi: number; onOpen: (t: Topic) => void }) {
  const [topics, setTopics] = useState<{ topic: Topic; score: number }[] | null>(null);
  useEffect(() => {
    let live = true;
    topicsForVerse(vi).then((t) => live && setTopics(t), () => live && setTopics([]));
    return () => {
      live = false;
    };
  }, [vi]);
  if (!topics?.length) return null;
  return (
    <section className="space-y-2">
      <SectionLabel>Topics</SectionLabel>
      <div className="flex flex-wrap gap-1.5">
        {topics.map(({ topic }) => (
          <button key={topic.name} type="button" onClick={() => onOpen(topic)} className="rounded-full bg-muted px-2.5 py-0.5 text-xs capitalize text-foreground/85 hover:bg-accent">
            {topic.name}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * The verses nearest this one in meaning, found as search finds them, set in
 * full, each a little fainter than the one before: rank as clarity, never a
 * score. Quietly absent when search by meaning cannot load.
 */
function NearInMeaning({ vi, index, main, shelves, onNavigate }: { vi: number; index: VerseIndex; main: Translation; shelves: Shelf[]; onNavigate: (r: Ref) => void }) {
  const [near, setNear] = useState<Ref[] | null>(null);
  useEffect(() => {
    let live = true;
    const here = index.ref(vi);
    moreLikeThis(vi, new Set(shelves), 14).then(
      (hits) =>
        live &&
        setNear(distinctNear(hits.map((h) => index.ref(h.verse)), (r) => { const t = main.verse(r)?.text; return t ? { ...r, text: t } : undefined; }, here, 6)),
      () => live && setNear([]),
    );
    return () => {
      live = false;
    };
  }, [vi, index, main, shelves]);
  if (near && !near.length) return null;
  return (
    <section className="space-y-2" aria-label="Near in meaning">
      <SectionLabel>Near in meaning</SectionLabel>
      {!near && <Spinner />}
      {near?.map((r, n) => (
        <button key={osisOf(r)} type="button" onClick={() => onNavigate(r)} className="block w-full rounded-md p-1.5 text-left hover:bg-muted" style={{ opacity: clarity(n, near.length) }}>
          <span className="text-xs font-semibold text-brand">{formatRef(r)}</span>
          <span className="mt-0.5 block font-garamond text-sm leading-snug text-foreground/85">{main.verse(r)?.text}</span>
        </button>
      ))}
    </section>
  );
}

type Connection = { ref: Ref; text: string; wording?: string; meaning?: boolean; crossReference?: boolean };

function Similar({ vi, index, main, shelves, onNavigate }: { vi: number; index: VerseIndex; main: Translation; shelves: Shelf[]; onNavigate: (r: Ref) => void }) {
  const [result, setResult] = useState<Connection[]>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [compare, setCompare] = useState<string | null>(null);
  const source = main.verse(index.ref(vi))?.text;
  const getConnections = async () => {
    setBusy(true);
    const enabled = new Set(shelves);
    const [meaning, graph] = await Promise.allSettled([moreLikeThis(vi, enabled), loadGraph()]);
    const matches = new Map<number, Connection>();
    const add = (id: number, evidence: Partial<Connection>) => {
      if (id === vi || !index.refs[id]) return;
      const ref = index.ref(id);
      const verse = main.verse(ref);
      if (!verse || !enabled.has(bookOf(ref.book)?.shelf ?? "protestant")) return;
      matches.set(id, { ...matches.get(id), ref, text: verse.text, ...evidence });
    };
    if (meaning.status === "fulfilled") meaning.value.forEach((hit) => add(hit.verse, { meaning: true }));
    if (graph.status === "fulfilled") graph.value.out(vi).slice(0, 12).forEach((link) => add(link.to, { crossReference: true }));
    const source = new Map(phrases(main.verse(index.ref(vi))?.text ?? "").map((phrase) => [phrase.toLowerCase(), phrase]));
    if (source.size) {
      let extra = 0;
      for (const verse of main.onShelves(enabled)) {
        const id = index.of(osisOf(verse));
        if (id === undefined || id === vi || (!matches.has(id) && extra >= 12)) continue;
        const shared = phrases(verse.text).find((phrase) => source.has(phrase.toLowerCase()));
        if (!shared) continue;
        if (!matches.has(id)) extra++;
        add(id, { wording: source.get(shared.toLowerCase()) });
      }
    }
    const count = (c: Connection) => Number(!!c.wording) + Number(!!c.meaning) + Number(!!c.crossReference);
    setResult([...matches.values()].sort((a, b) => count(b) - count(a)));
    const unavailable = [meaning.status === "rejected" && "Similar meaning", graph.status === "rejected" && "cross references"].filter(Boolean);
    setStatus(unavailable.length ? `${unavailable.join(" and ")} could not be loaded.` : "");
    setBusy(false);
  };
  useEffect(() => onPageRequest("biblelm:verse-connections", () => document.getElementById("verse-connections")?.focus()), []);
  return (
    <section className="space-y-2" aria-label="Passage connections">
      <SectionLabel>Passage connections</SectionLabel>
      <Button id="verse-connections" variant="ghost" size="sm" className="-ml-2" disabled={busy} onClick={() => void getConnections()}>
        <Icon name="nodes" /> {busy ? "Finding connections" : "Find passage connections"}
      </Button>
      {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
      {result?.length === 0 && <p className="text-sm text-muted-foreground">No connections found on the enabled shelves.</p>}
      {result?.map(({ ref, text, wording, meaning, crossReference }) => {
        const key = osisOf(ref);
        const open = compare === key;
        return (
          <div key={key} className="rounded-md">
            <button type="button" onClick={() => onNavigate(ref)} className="block w-full rounded-md p-1.5 text-left hover:bg-muted">
              <span className="text-xs font-semibold text-brand">{formatRef(ref)}</span>
              <span className={cn("mt-0.5 block font-garamond text-sm text-foreground/85", !open && "line-clamp-2")}>{text}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {[wording && `Shared wording: “${wording}”`, meaning && "Similar meaning", crossReference && "OpenBible.info cross reference"].filter(Boolean).join(" · ")}
              </span>
            </button>
            <Button variant="ghost" size="sm" className="ml-0.5 h-7 px-1.5 text-xs" aria-expanded={open} onClick={() => setCompare(open ? null : key)}>
              <Icon name="split-vertical" /> {open ? "Close" : "Side by side"}
            </Button>
            {open && source && <SideBySide a={{ ref: index.ref(vi), text: source }} b={{ ref, text }} phrase={wording} />}
          </div>
        );
      })}
    </section>
  );
}

/**
 * Two verses side by side with the words they share marked, so the reader
 * can judge the parallel. A candidate, not a claim: the marks are the wording
 * itself, found by rule (src/lib/parallels.ts).
 */
function SideBySide({ a, b, phrase }: { a: { ref: Ref; text: string }; b: { ref: Ref; text: string }; phrase?: string }) {
  const shared = useMemo(() => sharedStems(a.text, b.text), [a.text, b.text]);
  return (
    <figure className="mb-2 mt-1 rounded-md border border-border p-2.5">
      <div className="grid gap-3 sm:grid-cols-2">
        {[a, b].map((v) => (
          <blockquote key={osisOf(v.ref)}>
            <span className="text-xs font-semibold text-brand">{formatRef(v.ref)}</span>
            <p className="mt-0.5 font-garamond text-sm leading-snug text-foreground">
              {markShared(v.text, shared, phrase).map((run, i) => (run.shared ? <mark key={i} className="rounded-sm bg-brand/15 text-foreground">{run.text}</mark> : <span key={i}>{run.text}</span>))}
            </p>
          </blockquote>
        ))}
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        {phrase ? `“${phrase}” and the other words they share are marked. A possible parallel, not a proven one.` : shared.size ? `${shared.size} shared ${shared.size === 1 ? "word" : "words"} marked. A possible parallel, not a proven one.` : "No words in common: any likeness is in the meaning. A possible parallel, not a proven one."}
      </figcaption>
    </figure>
  );
}

/**
 * Notebook rediscovery: notes you wrote on other passages that bear on this
 * one (near in meaning, or a cross reference either way). Only when asked,
 * on this computer; it reads your notes and never changes them.
 */
function Recall({ vi, index, onNavigate }: { vi: number; index: VerseIndex; onNavigate: (r: Ref) => void }) {
  const { notes, notebooks } = useNotebooks();
  const [found, setFound] = useState<Recalled[]>();
  const [busy, setBusy] = useState(false);
  if (!notes.length) return null;
  const recall = async () => {
    setBusy(true);
    const kin = new Map<number, Set<Kinship>>();
    const add = (id: number, k: Kinship) => id !== vi && kin.set(id, (kin.get(id) ?? new Set()).add(k));
    // Every shelf: a note is yours wherever it sits.
    const [meaning, graph] = await Promise.allSettled([moreLikeThis(vi, new Set<Shelf>(["protestant", "deuterocanon", "apocrypha", "pseudepigrapha"]), 80), loadGraph()]);
    if (graph.status === "fulfilled") {
      graph.value.out(vi).slice(0, 30).forEach((l) => add(l.to, "crossReference"));
      // Links into this verse from the verses your notes sit on.
      for (const n of notes) {
        const from = index.of(n.start);
        if (from !== undefined && graph.value.out(from).some((l) => l.to <= vi && vi <= Math.max(l.to, l.toEnd))) add(from, "crossReference");
      }
    }
    if (meaning.status === "fulfilled") meaning.value.forEach((h) => add(h.verse, "meaning"));
    const neighbours = [...kin].map(([id, k]) => ({ osis: index.refs[id], kinship: [...k] })).filter((n) => n.osis);
    // Found by both first, then cross references, then meaning, keeping each finder's order.
    neighbours.sort((a, b) => b.kinship.length - a.kinship.length);
    setFound(rediscover(notes, index.refs[vi], neighbours));
    setBusy(false);
  };
  return (
    <section className="space-y-2" aria-label="From your notebooks">
      <SectionLabel>From your notebooks</SectionLabel>
      <Button variant="ghost" size="sm" className="-ml-2" disabled={busy} onClick={() => void recall()}>
        <Icon name="document" /> {busy ? "Looking through your notes" : "Recall notes on related passages"}
      </Button>
      {found?.length === 0 && <p className="text-sm text-muted-foreground">None of your notes sit on passages related to this one.</p>}
      {found?.map(({ note, via, kinship }) => {
        const ref = parseOsis(via);
        const book = notebooks.find((b) => b.id === note.notebook);
        return (
          <button key={note.id} type="button" onClick={() => ref && onNavigate(ref)} className="block w-full rounded-md p-1.5 text-left hover:bg-muted">
            <span className="text-xs font-semibold text-brand">{ref ? formatRef(ref) : via}</span>
            {book && <span className="ml-2 text-xs text-muted-foreground">{book.title}</span>}
            <span className="mt-0.5 line-clamp-3 block text-sm text-foreground/85">{note.body.trim() || <span className="italic text-muted-foreground">Saved, no words yet</span>}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{kinship.map((k) => (k === "meaning" ? "Similar meaning" : "Cross reference")).join(" · ")}</span>
          </button>
        );
      })}
    </section>
  );
}

/** The installed works that cite this verse (src/lib/workRefs.ts), each opening the work at that paragraph. */
function InTheLibrary({ refSel }: { refSel: Ref }) {
  const [works] = useWorkCatalogue();
  const installed = useWorks((s) => s.installed);
  const go = useStudy((s) => s.go);
  const [found, setFound] = useState<Citing[] | null>(null);
  const [all, setAll] = useState(false);
  const mine = useMemo(() => (works ?? []).filter((w) => installed.includes(w.id)), [works, installed]);
  useEffect(() => {
    if (!mine.length) return setFound([]);
    let live = true;
    setFound(null);
    void citationIndex(mine, loadPart).then((index) => live && setFound(citingVerse(index, refSel)));
    return () => {
      live = false;
    };
  }, [mine, refSel.book, refSel.chapter, refSel.verse]);
  if (!found?.length) return null;
  const titleOf = (id: string) => mine.find((w) => w.id === id)?.title ?? id;
  const shown = all ? found : found.slice(0, 5);
  return (
    <section className="space-y-2" aria-label="In the Library">
      <SectionLabel>In the Library</SectionLabel>
      {shown.map((c) => (
        <button
          key={`${c.work}/${c.part}/${c.section}/${c.para}`}
          type="button"
          onClick={() => {
            const w = mine.find((x) => x.id === c.work);
            if (!w) return;
            go("library");
            sendToPage("biblelm:work-open", { work: c.work, part: w.parts[c.part]!.id, section: c.section, para: c.para });
          }}
          className="block w-full rounded-md p-1.5 text-left hover:bg-muted"
        >
          <span className="font-garamond text-sm italic text-foreground">{titleOf(c.work)}</span>
          <span className="ml-2 text-xs text-muted-foreground">{c.title}</span>
          <span className="mt-0.5 line-clamp-3 block font-garamond text-sm text-foreground/85">{paraKind(c.text).text}</span>
        </button>
      ))}
      {found.length > 5 && (
        <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setAll(!all)}>
          {all ? "Fewer" : `All ${found.length}`}
        </Button>
      )}
    </section>
  );
}
