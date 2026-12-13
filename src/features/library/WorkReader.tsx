// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Library's reader: one work, a section at a time, with its parts and
// sections beside it, and Read's study tools. A paragraph is picked as a
// verse is (click; shift-click for a run), and the panel beside it, built
// like the verse panel, highlights it, notes on it in the open notebook, and
// copies it with its place. A section can be bookmarked; the work can be
// searched through every part; the text size and reading face are Read's own.
//
// Notes and marks are anchored to the work, part, section and paragraph, with
// the paragraph's opening words, so a rebuild that moves the text leaves them
// on the words they were written about (WorkAnchor, src/store/notebooks.ts).
// The palette reaches every tool here through "biblelm:work" requests.

import { Cited } from "./Cited";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  GlassScope,
  Icon,
  Input,
  ScrollArea,
  SectionLabel,
  Spinner,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nexis/design";
import { Fleuron, Ornament } from "@/art/Art";
import { copyText } from "@/lib/clipboard";
import { onPageRequest } from "@/lib/pageEvents";
import { loadPart, paraKind, searchWorks, size, step, workByline, type PartText, type TextHit, type Work } from "@/lib/works";
import { quoteOf, resolveAnchor, useNotebooks, type WorkAnchor, type WorkNote } from "@/store/notebooks";
import { READING_FACES, useStudy } from "@/store/study";
import { SizeStepper } from "@/glass/TextSize";
import { NoteBody } from "@/features/notebooks/NoteBody";
import { DataMissing } from "@/features/read/ReadView";
import { PANEL } from "@/features/read/VersePanel";

/** What the palette can ask the open reader to do. */
export type WorkRequest =
  | { kind: "find" }
  | { kind: "bookmark" }
  | { kind: "highlight" }
  | { kind: "note" }
  | { kind: "copy" }
  | { kind: "step"; by: 1 | -1 }
  | { kind: "show"; para: number };

/** A run of picked paragraphs, by index in the section named by `at` ("part/section"). */
type Pick = { at: string; from: number; to: number };

/** Shift-click would otherwise drag a text selection across the paragraphs. */
const noTextSelect = (e: MouseEvent) => {
  if (e.shiftKey) e.preventDefault();
};

/** The paragraphs a note or mark covers here, once found again in this section's text. */
function coveredBy(paras: string[], at: WorkAnchor): [number, number] {
  const from = resolveAnchor(paras, at);
  return [from, from + Math.max(0, (at.end ?? at.para) - at.para)];
}

export function WorkReader({
  w,
  part,
  section,
  show,
  onPlace,
  onClose,
}: {
  w: Work;
  part: number;
  section: number;
  /** A paragraph to bring into view and pick once this section's text is in. */
  show?: number;
  onPlace: (part: number, section: number, para?: number) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState<{ part: number; text: PartText } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { face, textSize, set } = useStudy();
  const scroller = useRef<HTMLDivElement>(null);
  const finder = useRef<HTMLInputElement>(null);
  const [picked0, setPick] = useState<Pick | null>(null);
  const here0 = `${part}/${section}`;
  // A pick belongs to its section: once the reader moves on it is gone, even
  // for the one render before the effect below clears it.
  const pick = picked0?.at === here0 ? picked0 : null;
  const [finding, setFinding] = useState(false);
  const [draftFocus, setDraftFocus] = useState(0);
  const notebook = useNotebooks((s) => s.active);
  const notebooks = useNotebooks((s) => s.notebooks);
  const workNotes = useNotebooks((s) => s.workNotes);
  const workMarks = useNotebooks((s) => s.workMarks);
  const toggleWorkMark = useNotebooks((s) => s.toggleWorkMark);
  const p = w.parts[part];
  const head = p.sections[section];

  useEffect(() => {
    let live = true;
    loadPart(w.id, p.id).then((t) => live && setText({ part, text: t }), (e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [w.id, p.id, part]);
  const s = text?.part === part ? text.text.sections[section] : undefined;
  const paras = useMemo(() => s?.paras ?? [], [s]);

  // A new section starts at its top with nothing picked, unless a find or a
  // note asked for one paragraph, which is brought into view and picked.
  useEffect(() => {
    setPick(null);
    scroller.current?.scrollTo({ top: 0 });
  }, [part, section]);
  useEffect(() => {
    if (show === undefined || !s) return;
    const at = Math.min(show, s.paras.length - 1);
    setPick({ at: here0, from: at, to: at });
    requestAnimationFrame(() => scroller.current?.querySelector(`[data-p="${at}"]`)?.scrollIntoView({ block: "center" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, s]);
  // Keep the contents' current section in view.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [part, section]);

  const here = (x: { notebook: string; at: WorkAnchor }) => x.notebook === notebook && x.at?.work === w.id && x.at.part === p.id && x.at.section === section;
  const lit = useMemo(() => {
    const out = new Set<number>();
    if (s) for (const m of workMarks) if (m.kind === "highlight" && here(m)) out.add(coveredBy(s.paras, m.at)[0]);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workMarks, notebook, s, w.id, p.id, section]);
  const notesHere = useMemo(() => (s ? workNotes.filter(here).map((n) => ({ n, span: coveredBy(s.paras, n.at) })) : []), [workNotes, notebook, s, w.id, p.id, section]); // eslint-disable-line react-hooks/exhaustive-deps
  const marked = useMemo(() => new Set(notesHere.map((x) => x.span[1])), [notesHere]);
  const bookmark = workMarks.find((m) => m.kind === "bookmark" && here(m));
  const bookmarks = useMemo(() => workMarks.filter((m) => m.kind === "bookmark" && m.notebook === notebook && m.at?.work === w.id), [workMarks, notebook, w.id]);

  const where = `${w.title}${w.parts.length > 1 ? `, ${p.title}` : ""}, ${head.title}`;
  const anchorOf = (from: number, to = from): WorkAnchor => ({ work: w.id, part: p.id, section, para: from, ...(to > from ? { end: to } : {}), quote: quoteOf(paras[from] ?? ""), label: where });
  const prose = (i: number) => paraKind(paras[i]).text;
  // The drop cap opens the first paragraph of prose, after any heading.
  const firstProse = s?.paras.findIndex((x) => paraKind(x).kind === "prose" && !/^Proofs?:/.test(x)) ?? -1;
  // The running head comes in once the section's own title has gone by.
  const headRef = useRef<HTMLElement>(null);
  const [headInView, setHeadInView] = useState(true);
  useEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHeadInView(!!e?.isIntersecting), { root: scroller.current, threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [section, part]);
  const picked = pick && s ? Array.from({ length: pick.to - pick.from + 1 }, (_, k) => pick.from + k).filter((i) => i < paras.length && !paras[i].startsWith("## ")) : [];

  const toggleBookmark = () => notebook && toggleWorkMark(notebook, "bookmark", anchorOf(0));
  const highlight = () => {
    if (!notebook || !picked.length) return;
    const allLit = picked.every((i) => lit.has(i));
    for (const i of picked) if (lit.has(i) === allLit) toggleWorkMark(notebook, "highlight", anchorOf(i));
  };
  const copy = () => picked.length && void copyText(`${picked.map(prose).join(" ")} (${where})`);

  // The palette's requests.
  const act = useRef<(r: WorkRequest) => void>(() => {});
  act.current = (r) => {
    if (r.kind === "find") {
      setFinding(true);
      requestAnimationFrame(() => finder.current?.focus());
    } else if (r.kind === "bookmark") toggleBookmark();
    else if (r.kind === "highlight") highlight();
    else if (r.kind === "copy") copy();
    else if (r.kind === "note") {
      if (!pick && paras.length) setPick({ at: here0, from: 0, to: 0 });
      setDraftFocus((n) => n + 1);
    } else if (r.kind === "step") {
      const to = step(w, part, section, r.by);
      if (to) onPlace(...to);
    }
  };
  useEffect(() => onPageRequest<WorkRequest>("biblelm:work", (r) => act.current(r)), []);

  const onPara = (i: number, e: MouseEvent) => {
    if (e.shiftKey && pick) setPick({ at: here0, from: Math.min(pick.from, i), to: Math.max(pick.to, i) });
    else if (pick && pick.from === i && pick.to === i) setPick(null);
    else setPick({ at: here0, from: i, to: i });
  };

  if (error) return <DataMissing message={error} />;
  const prev = step(w, part, section, -1);
  const next = step(w, part, section, 1);
  return (
    <div className="@container/reader relative flex min-h-0 flex-1" data-reading-face={face} style={{ ["--scripture-size" as string]: `${textSize / 16}rem` }}>
      <nav ref={nav} aria-label={`${w.title}, contents`} className="hidden w-72 shrink-0 overflow-y-auto border-r border-border px-3 pb-10 pt-4 lg:block">
        <Button variant="ghost" size="sm" onClick={onClose} className="mb-3">
          <Icon name="chevron-left" /> The Library
        </Button>
        <p className="px-2 font-blackletter text-xl leading-tight">{w.title}</p>
        {bookmarks.length > 0 && (
          <div className="mt-4">
            <SectionLabel className="px-2">Bookmarks</SectionLabel>
            <ul className="mt-1">
              {bookmarks.map((m) => {
                const pi = w.parts.findIndex((x) => x.id === m.at.part);
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      disabled={pi < 0}
                      onClick={() => onPlace(pi, m.at.section)}
                      className="flex w-full items-start gap-1.5 rounded-md px-2 py-1 text-left font-garamond text-[0.9375rem] leading-snug text-foreground/80 hover:bg-muted/60"
                    >
                      <Icon name="bookmark-add" size="sm" className="mt-0.5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0">{m.at.label.replace(`${w.title}, `, "")}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <ol className="mt-3">
          {w.parts.map((x, i) => (
            <li key={x.id}>
              {w.parts.length > 1 && (
                <button
                  type="button"
                  aria-expanded={i === part}
                  onClick={() => onPlace(i, 0)}
                  className={cn("mt-2 flex w-full items-start gap-1 rounded-md px-2 py-1 text-left font-garamond text-[0.9375rem] font-medium leading-snug transition-colors hover:bg-muted/60", i === part ? "text-foreground" : "text-foreground/75")}
                >
                  <Icon name={i === part ? "chevron-down" : "chevron-right"} size="sm" className="mt-1 shrink-0 text-muted-foreground" />
                  <span>
                    {x.title}
                    {x.sub && <span className="block text-xs font-normal text-muted-foreground">{x.sub}</span>}
                  </span>
                </button>
              )}
              {(i === part || w.parts.length === 1) && (
                <ol className={cn("space-y-0.5", w.parts.length > 1 && "ml-4 mt-0.5")}>
                  {x.sections.map((y, k) => (
                    <li key={k}>
                      <button
                        type="button"
                        aria-current={i === part && k === section ? "page" : undefined}
                        onClick={() => onPlace(i, k)}
                        className={cn("w-full rounded-md px-2 py-1 text-left font-garamond text-[0.9375rem] leading-snug transition-colors hover:bg-muted/60", i === part && k === section ? "bg-muted/70 text-foreground" : "text-foreground/75")}
                      >
                        {y.title}
                        {y.sub && x.sections.length < 100 && <span className="block truncate text-xs text-muted-foreground">{y.sub}</span>}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex min-h-11 shrink-0 items-center gap-1 border-b border-border/60 px-3">
          <Button variant="ghost" size="sm" onClick={onClose} className="lg:hidden">
            <Icon name="chevron-left" /> Library
          </Button>
          <p className="min-w-0 flex-1 truncate px-1 font-garamond text-[0.9375rem] text-muted-foreground">{where}</p>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant={finding ? "secondary" : "ghost"} size="icon-sm" aria-label="Find in this work" aria-pressed={finding} onClick={() => act.current({ kind: "find" })}>
                <Icon name="search" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Find in this work</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={notebook ? -1 : 0}>
                <Button variant={bookmark ? "secondary" : "ghost"} size="icon-sm" aria-label="Bookmark this section" aria-pressed={!!bookmark} disabled={!notebook} onClick={toggleBookmark}>
                  <Icon name={bookmark ? "bookmark-remove" : "bookmark-add"} />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>{notebook ? (bookmark ? "Remove the bookmark" : "Bookmark this section in this notebook") : "Open a notebook to bookmark"}</TooltipContent>
          </Tooltip>
          <div className="hidden @3xl/reader:flex">
            <SizeStepper value={textSize} onChange={(px) => set({ textSize: px })} hud={false} />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Reading face">
                <Icon name="text" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Reading face</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={face} onValueChange={(v) => set({ face: v as typeof face })}>
                {READING_FACES.map((f) => (
                  <DropdownMenuRadioItem key={f.id} value={f.id}>
                    {f.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {finding && (
          <Finder
            w={w}
            inputRef={finder}
            onClose={() => setFinding(false)}
            onGo={(pi, si, k) => {
              onPlace(pi, si, k);
            }}
          />
        )}
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
          {/* Long text stays still under glass (Nexis R6.17). */}
          <GlassScope glass={false}>
            <RunningHead show={!headInView} left={w.parts.length > 1 ? p.title : w.title} right={head.title} />
            <article className="mx-auto max-w-[42rem] px-(--gutter) pb-24 pt-(--page-top) [font-variant-numeric:oldstyle-nums]">
              <header ref={headRef} className="mb-8 text-center">
                <h1 className="font-blackletter text-5xl leading-tight">{w.title}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{workByline(w)}</p>
                {w.parts.length > 1 && (
                  <p className="mt-3 font-garamond text-lg">
                    {p.title}
                    {p.sub && <span className="block text-sm italic text-muted-foreground">{p.sub}</span>}
                  </p>
                )}
                <Ornament name="vine" className="mx-auto my-5 h-14 text-muted-foreground" />
                <h2 className="font-blackletter text-3xl">{head.title}</h2>
                {head.sub && <p className="mt-1 font-garamond text-lg italic text-muted-foreground">{head.sub}</p>}
              </header>
              {!s ? (
                <div className="grid place-items-center py-16">
                  <Spinner />
                </div>
              ) : (
                <div className="scripture space-y-4" lang="en">
                  {s.paras.map((para, i) => {
                    const { kind, text: t } = paraKind(para);
                    if (kind === "heading")
                      return (
                        <h3 key={i} data-p={i} className="pt-3 text-center font-garamond text-lg italic text-muted-foreground">
                          {t}
                        </h3>
                      );
                    const on = !!pick && i >= pick.from && i <= pick.to;
                    return (
                      <p
                        key={i}
                        data-p={i}
                        data-active={on}
                        data-hl={lit.has(i)}
                        onMouseDown={noTextSelect}
                        onClick={(e) => onPara(i, e)}
                        className={cn(
                          "cursor-pointer",
                          kind === "question" && "pt-2 font-medium",
                          kind === "answer" && "border-l-2 border-border pl-4",
                          /^Proofs: /.test(t) && "pl-4 text-sm text-muted-foreground",
                          kind === "prose" && !/^Proofs?:/.test(t) && "text-justify hyphens-auto",
                          kind === "prose" && i === firstProse && "first-letter:float-left first-letter:mr-2 first-letter:font-blackletter first-letter:text-[3.6em] first-letter:leading-[0.85] first-letter:text-brand",
                        )}
                      >
                        {kind === "question" && /^\d+\.\s/.test(t) ? (
                          <>
                            <span className="text-brand">{t.match(/^\d+\./)![0]}</span>
                            <Cited text={t.replace(/^\d+\./, "")} />
                          </>
                        ) : (
                          <Cited text={t} />
                        )}
                        {marked.has(i) && <Icon name="note" size="xs" className="mx-0.5 inline align-baseline text-brand" />}
                      </p>
                    );
                  })}
                </div>
              )}
              {!next ? <Ornament name="fleuron" className="mx-auto my-10 h-16 text-muted-foreground" /> : <Fleuron />}
              <nav className="flex items-center justify-between gap-3 text-sm">
                <Button variant="ghost" size="sm" disabled={!prev} onClick={() => prev && onPlace(...prev)}>
                  <Icon name="chevron-left" /> Previous
                </Button>
                <span className="truncate text-xs text-muted-foreground">{head.title}</span>
                <Button variant="ghost" size="sm" disabled={!next} onClick={() => next && onPlace(...next)}>
                  Next <Icon name="chevron-right" />
                </Button>
              </nav>
              <footer className="mt-10 space-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
                {w.excerpt && <p>{w.excerpt}</p>}
                {w.note && <p>{w.note}</p>}
                <p>
                  {w.licence}, {size(w.bytes)}. From{" "}
                  {w.sources.map((src, i) => (
                    <span key={src.url}>
                      {i > 0 && (i === w.sources.length - 1 ? " and " : ", ")}
                      <a href={src.url} target="_blank" rel="noreferrer" className="underline">
                        {src.label}
                      </a>
                    </span>
                  ))}
                  .
                </p>
              </footer>
            </article>
          </GlassScope>
        </div>
      </div>

      {pick && s && picked.length > 0 && (
        <PassagePanel
          where={where}
          paras={picked.map((i) => paras[i])}
          allLit={!!notebook && picked.every((i) => lit.has(i))}
          notes={notesHere.filter(({ span }) => span[0] <= pick.to && span[1] >= pick.from).map((x) => x.n)}
          anchor={anchorOf(picked[0], picked[picked.length - 1])}
          canMark={!!notebook}
          notebookTitle={notebooks.find((b) => b.id === notebook)?.title}
          focusDraft={draftFocus}
          onHighlight={highlight}
          onCopy={copy}
          onClose={() => setPick(null)}
        />
      )}
    </div>
  );
}

/** Find in every part of a work, loading each as it goes; a hit opens its section with the paragraph picked. */
function Finder({ w, inputRef, onGo, onClose }: { w: Work; inputRef: React.RefObject<HTMLInputElement | null>; onGo: (part: number, section: number, para: number) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<TextHit[]>([]);
  const [busy, setBusy] = useState(false);
  const MAX = 200;
  useEffect(() => {
    const query = q.trim().toLowerCase();
    if (query.length < 3) {
      setHits([]);
      setBusy(false);
      return;
    }
    setBusy(true);
    let stop = () => {};
    const timer = setTimeout(() => {
      stop = searchWorks([w], query, MAX, (found, done) => {
        setHits(found);
        if (done) setBusy(false);
      });
    }, 250);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [q, w]);
  return (
    <div className="shrink-0 border-b border-border/60 bg-card/40 px-3 py-2">
      <div className="flex items-center gap-2">
        <Input
          ref={inputRef}
          autoFocus
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          placeholder={`Find in ${w.title}`}
          aria-label="Find in this work"
          className="h-8"
        />
        {busy && <Spinner className="size-4" />}
        <Button variant="ghost" size="icon-sm" aria-label="Close find" onClick={onClose}>
          <Icon name="close" />
        </Button>
      </div>
      {q.trim().length >= 3 && (
        <>
          <p className="mt-1.5 text-caption text-muted-foreground" aria-live="polite">
            {hits.length ? `${hits.length >= MAX ? `The first ${MAX}` : hits.length} ${hits.length === 1 ? "passage" : "passages"}` : busy ? "Looking through every part" : "Not found in this work"}
          </p>
          {hits.length > 0 && (
            <ScrollArea className="mt-1 max-h-72">
              <ul className="space-y-0.5 pr-3">
                {hits.map((h) => {
                  const part = w.parts[h.part];
                  return (
                    <li key={`${h.part}.${h.section}.${h.para}`}>
                      <button type="button" onClick={() => onGo(h.part, h.section, h.para)} className="w-full rounded-md px-2 py-1.5 text-left hover:bg-muted/60">
                        <span className="block text-caption text-muted-foreground">
                          {w.parts.length > 1 ? `${part.title}, ` : ""}
                          {part.sections[h.section]?.title}
                        </span>
                        <span className="block font-garamond text-[0.9375rem] leading-snug">
                          {h.before}
                          <mark className="rounded-sm bg-muted px-0.5 text-foreground">{h.match}</mark>
                          {h.after}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </ScrollArea>
          )}
        </>
      )}
    </div>
  );
}

/** The picked paragraphs, as the verse panel shows picked verses: highlight, copy, and notes in the open notebook. */
function PassagePanel({
  where,
  paras,
  allLit,
  notes,
  anchor,
  canMark,
  notebookTitle,
  focusDraft,
  onHighlight,
  onCopy,
  onClose,
}: {
  where: string;
  paras: string[];
  allLit: boolean;
  notes: WorkNote[];
  anchor: WorkAnchor;
  canMark: boolean;
  notebookTitle?: string;
  focusDraft: number;
  onHighlight: () => void;
  onCopy: () => void;
  onClose: () => void;
}) {
  return (
    <aside data-glass-place="cards" className={PANEL}>
      <header className="flex min-h-11 shrink-0 items-center gap-1 border-b border-border/60 px-4 py-1.5">
        <h2 className="min-w-0 flex-1 text-balance font-garamond text-lg leading-tight">{paras.length > 1 ? `${paras.length} paragraphs` : "The passage"}</h2>
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={canMark ? -1 : 0}>
              <Button variant={allLit ? "secondary" : "ghost"} size="icon-sm" aria-label="Highlight" aria-pressed={allLit} disabled={!canMark} onClick={onHighlight}>
                <Icon name="format-highlight" />
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>{canMark ? (allLit ? "Remove the highlight" : "Highlight in this notebook") : "Open a notebook to highlight"}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Copy passage" onClick={onCopy}>
              <Icon name="copy" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy with its place</TooltipContent>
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
              <p className="small-head text-muted-foreground">{where}</p>
              <div className="scripture mt-1 space-y-2 text-[0.95em]">
                {paras.map((p, i) => {
                  const { kind, text } = paraKind(p);
                  return (
                    <p key={i} className={cn(kind === "question" && "font-medium", kind === "answer" && "border-l-2 border-border pl-3")}>
                      {text}
                    </p>
                  );
                })}
              </div>
            </section>
            <WorkNotes notes={notes} anchor={anchor} notebookTitle={notebookTitle} focus={focusDraft} many={paras.length > 1} />
            <p className="text-caption leading-relaxed text-muted-foreground">Shift-click a paragraph to take every one from the last clicked. Click a picked paragraph again to let it go.</p>
          </div>
        </ScrollArea>
      </GlassScope>
    </aside>
  );
}

/** Notes on the picked passage in the open notebook, and a new one on all of it: the verse panel's notes, for a work. */
function WorkNotes({ notes, anchor, notebookTitle, focus, many }: { notes: WorkNote[]; anchor: WorkAnchor; notebookTitle?: string; focus: number; many: boolean }) {
  const { active, addWorkNote, updateWorkNote, deleteWorkNote, createNotebook } = useNotebooks();
  const study = useStudy();
  const [draft, setDraft] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (focus) box.current?.focus();
  }, [focus]);
  const add = () => {
    if (!active || !draft.trim()) return;
    addWorkNote({ notebook: active, at: anchor, body: draft.trim() });
    setDraft("");
  };
  if (!active)
    return (
      <section className="space-y-2">
        <SectionLabel>Notes</SectionLabel>
        <p className="text-xs text-muted-foreground">Notes live in a notebook, one per study.</p>
        <Button size="sm" variant="outline" onClick={() => createNotebook({ title: "My study", description: "", translations: [study.translation, ...study.parallel], shelves: study.shelves })}>
          <Icon name="add" /> Start a notebook
        </Button>
      </section>
    );
  return (
    <section className="space-y-2">
      <SectionLabel>Notes in {notebookTitle}</SectionLabel>
      {notes.map((n) => (
        <div key={n.id} className="group border-l-2 border-brand/40 bg-muted/30 py-1.5 pl-3 pr-2 transition-colors focus-within:border-brand focus-within:bg-muted/50">
          <NoteBody
            value={n.body}
            onChange={(body) => updateWorkNote(n.id, { body })}
            className="p-1 font-garamond text-[0.9375rem] leading-relaxed"
            editClassName="min-h-16 resize-y rounded-none border-none bg-transparent p-1 font-garamond text-[0.9375rem] leading-relaxed shadow-none focus-visible:border-none focus-visible:ring-0"
          />
          <div className="flex items-center gap-2 px-1 text-caption text-muted-foreground">
            <span className="min-w-0 flex-1 truncate font-garamond text-xs italic">{n.at.quote}...</span>
            <button type="button" className="opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100" onClick={() => deleteWorkNote(n.id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
      <Textarea
        ref={box}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={many ? "Write a note on these paragraphs. Markdown is fine." : "Write a note on this paragraph. Markdown is fine."}
        className="min-h-20 font-garamond text-[0.9375rem] focus-visible:border-foreground/30 focus-visible:ring-0"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add();
        }}
      />
      <Button size="sm" variant="brand" disabled={!draft.trim()} onClick={add}>
        Add note
      </Button>
    </section>
  );
}

/** A printed book's running head: the part on the left, the section on the right, in small capitals over a rule. */
function RunningHead({ show, left, right }: { show: boolean; left: string; right: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none sticky top-0 z-10 h-0 transition-opacity duration-300", show ? "opacity-100" : "opacity-0")}>
      <div className="mx-auto flex max-w-[42rem] items-baseline justify-between gap-4 border-b border-border/70 bg-background/90 px-(--gutter) pb-1 pt-2 font-garamond text-xs uppercase tracking-[0.18em] text-muted-foreground backdrop-blur-sm">
        <span className="truncate">{left}</span>
        <span className="truncate text-right">{right}</span>
      </div>
    </div>
  );
}
