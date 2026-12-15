// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Library page: every work by tradition on the kit's catalogue shelves,
// each a card with a taste of its text, to install, open or remove (WorkCard),
// with facets and a search beside them; and, once a work is open, its reader
// (WorkReader), with Read's study tools.

import { useEffect, useState } from "react";
import { ActiveFilters, Button, CardTilt, EMPTY_FILTERS, FilterPanel, Icon, Input, Shelf, Spinner, type Facet, type FilterState } from "@nexis/design";
import { Ornament, PlatePage, usePagePlate } from "@/art/Art";
import { ORNAMENTS, type OrnamentName } from "@/art/ornaments";
import { PageMark } from "@/art/SidebarArt";
import { PAGE_PLATES } from "@/lib/art";
import { centuryLabel, centuryOf, loadWorks, matches, searchWorks, size, TRADITIONS, useWorkCatalogue, type TextHit, type Tradition, type Work } from "@/lib/works";
import { onPageRequest, sendToPage } from "@/lib/pageEvents";
import { useWorks } from "@/store/works";
import { DataMissing } from "@/features/read/ReadView";
import { WorkCard, WorkDetails } from "./WorkCard";
import { WorkReader } from "./WorkReader";
import { Compare, comparable } from "./Compare";

/**
 * The cross each tradition's shelf wears (chosen side by side on
 * /compare.html): the nearest of the fourteen where its own mark is not drawn
 * yet (Luther's rose for the Lutherans, the cross and flame for the Methodists).
 */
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

/** The traditions as plaques, each its cross over its name, taking you to its shelf; one with nothing shown is dimmed. */
function Plaques({ shown }: { shown: Work[] }) {
  return (
    <nav aria-label="Traditions" className="grid grid-cols-4 gap-3 @4xl:grid-cols-8">
      {TRADITIONS.map((t) => {
        const n = shown.filter((w) => w.tradition === t.id).length;
        return (
          <button
            key={t.id}
            type="button"
            disabled={!n}
            onClick={() => document.querySelector(`[data-tradition="${t.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="flex flex-col items-center gap-2 rounded-xl bg-card/40 px-2 py-4 text-center ring-1 ring-border/60 transition-colors hover:bg-card hover:ring-border disabled:opacity-40 disabled:hover:bg-card/40"
          >
            <Ornament name={TRADITION_CROSS[t.id]} label={ORNAMENTS[TRADITION_CROSS[t.id]].title} className="h-14 text-foreground" />
            <span className="font-garamond text-base leading-tight">{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/** A request to open a work at a place: from a note or bookmark in Notebooks, or the palette. */
export type WorkPlace = { work: string; part: string; section: number; para?: number };

export function LibraryView() {
  const [works, error] = useWorkCatalogue();
  const place = useWorks((s) => s.place);
  const open = useWorks((s) => s.open);
  const installed = useWorks((s) => s.installed);
  // A paragraph to bring into view once its section is in (a find, a note).
  const [show, setShow] = useState<{ at: string; para: number } | undefined>();
  useEffect(
    () =>
      onPageRequest<WorkPlace>("biblelm:work-open", (to) => {
        loadWorks().then((ws) => {
          const w = ws.find((x) => x.id === to.work);
          const part = w ? Math.max(0, w.parts.findIndex((x) => x.id === to.part)) : 0;
          if (!w) return;
          open({ work: w.id, part, section: to.section });
          if (to.para !== undefined) setShow({ at: `${w.id}/${part}/${to.section}`, para: to.para });
        });
      }),
    [open],
  );
  if (error) return <DataMissing message={error} />;
  if (!works) return <div className="grid flex-1 place-items-center"><Spinner /></div>;
  // Any work in the catalogue opens: a note can lead to one since removed from the shelf.
  const work = place.work ? works.find((w) => w.id === place.work) : undefined;
  if (work) {
    const part = Math.min(place.part, work.parts.length - 1);
    const section = Math.min(place.section, work.parts[part].sections.length - 1);
    const key = `${work.id}/${part}/${section}`;
    return (
      <WorkReader
        key={work.id}
        w={work}
        part={part}
        section={section}
        show={show?.at === key ? show.para : undefined}
        onPlace={(p, s, para) => {
          open({ work: work.id, part: p, section: s });
          setShow(para === undefined ? undefined : { at: `${work.id}/${p}/${s}`, para });
        }}
        onClose={() => open({ work: null, part: 0, section: 0 })}
      />
    );
  }
  if (place.compare) return <Compare works={comparable(works, installed)} topic={place.compare} onClose={() => open({ work: null, part: 0, section: 0 })} />;
  return <Shelves works={works} onOpen={(w) => open({ work: w.id, part: 0, section: 0 })} />;
}

const SHELF = { yes: "Installed", no: "Not installed" } as const;

/**
 * Every work, on a kit Shelf per tradition (yours first on each), with the
 * kit's FilterPanel beside them: tradition, installed or not, and century,
 * each with its count, and a search over titles, authors and translators.
 * The option values are their labels, because ActiveFilters names a chip by
 * its value (a Nexis finding).
 */
function Shelves({ works, onOpen }: { works: Work[]; onOpen: (w: Work) => void }) {
  const plate = usePagePlate(PAGE_PLATES.library);
  const installed = useWorks((s) => s.installed);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [query, setQuery] = useState("");
  const [details, setDetails] = useState<Work | null>(null);
  // The palette's "find words in your works" lands here, in the search box.
  useEffect(
    () =>
      onPageRequest("biblelm:library-find", () => {
        requestAnimationFrame(() => document.getElementById("library-find")?.focus());
      }),
    [],
  );
  const mine = works.filter((w) => installed.includes(w.id));
  const label = (w: Work) => ({
    tradition: TRADITIONS.find((t) => t.id === w.tradition)?.label ?? w.tradition,
    shelf: installed.includes(w.id) ? SHELF.yes : SHELF.no,
    century: centuryLabel(centuryOf(w)),
  });
  // A work passes a facet when the facet is off or holds the work's value.
  const passes = (w: Work, skip?: string) =>
    matches(w, query) && Object.entries(label(w)).every(([k, v]) => k === skip || !(filters.options[k] ?? []).length || filters.options[k].includes(v));
  // Each option counts what it would add, with the other facets as they are.
  const facet = (key: "tradition" | "shelf" | "century", title: string, values: string[]): Facet => ({
    kind: "options",
    key,
    label: title,
    options: values.map((v) => ({ value: v, count: works.filter((w) => passes(w, key) && label(w)[key] === v).length })),
  });
  const centuries = [...new Set(works.map(centuryOf))].sort((a, b) => a - b).map(centuryLabel);
  const facets = [facet("tradition", "Tradition", TRADITIONS.map((t) => t.label)), facet("shelf", "On your shelf", [SHELF.yes, SHELF.no]), facet("century", "Written", centuries)];
  const shown = works.filter((w) => passes(w));
  const open = (w: Work) => {
    setDetails(null);
    onOpen(w);
  };
  return (
    <PlatePage plate={plate} column="80rem">
      <CardTilt />
      <div className="px-(--gutter) pb-24 pt-(--page-top)">
        <header>
          <h1 className="flex items-center gap-3 font-blackletter text-5xl">
            <PageMark page="library" />
            Library
          </h1>
          <p className="mt-2 max-w-xl font-garamond text-lg italic text-muted-foreground">The churches' own books, read beside Scripture: their catechisms, confessions and theology.</p>
          <p className="mt-3 max-w-2xl text-xs text-muted-foreground">
            {mine.length ? `${mine.length} of ${works.length} on your shelf, ${size(mine.reduce((n, w) => n + w.bytes, 0))} in all.` : `${works.length} works, none installed yet.`} Every one is in the
            public domain, from the edition named in its details, and read beside Scripture, never mixed into it.
          </p>
          {comparable(works, installed).length > 1 && (
            <Button className="mt-4" variant="outline" size="sm" onClick={() => useWorks.getState().open({ work: null, part: 0, section: 0, compare: "justification" })}>
              <Icon name="split-vertical" />
              The confessions side by side
            </Button>
          )}
        </header>
        <div className="mt-8 grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <Input id="library-find" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a work or words" aria-label="Find a work, or words in your works" />
            <FilterPanel facets={facets} value={filters} onChange={setFilters} />
          </div>
          {/* The shelves scroll inside the column: the kit lets them run past it, here under the corner plate. */}
          <div className="@container min-w-0 space-y-10 overflow-x-clip">
            <Plaques shown={shown} />
            <ActiveFilters facets={facets} value={filters} onChange={setFilters} />
            <InTheTexts works={mine} query={query} />
            {!shown.length && query.trim().length < 3 && (
              <div className="mx-auto mt-10 max-w-md text-center">
                <Ornament name="quill" className="mx-auto h-20 text-muted-foreground" />
                <p className="mt-4 font-garamond text-xl">No work answers to that</p>
                <Button
                  className="mt-5"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFilters(EMPTY_FILTERS);
                    setQuery("");
                  }}
                >
                  Show every work
                </Button>
              </div>
            )}
            {TRADITIONS.map((t) => {
              const here = shown.filter((w) => w.tradition === t.id).sort((a, b) => Number(installed.includes(b.id)) - Number(installed.includes(a.id)));
              if (!here.length) return null;
              return (
                <div key={t.id} data-tradition={t.id}>
                  <Shelf enter title={<span className="font-garamond text-xl font-normal">{t.label}</span>} meta={here.length}>
                    {here.map((w) => (
                      <WorkCard key={w.id} w={w} onOpen={open} onDetails={setDetails} className="w-60 shrink-0" />
                    ))}
                  </Shelf>
                  <p className="mt-1 font-garamond text-[0.9375rem] italic text-muted-foreground">{t.line}</p>
                  {t.id === "catholic" && (
                    <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
                      The Catechism of the Catholic Church (1992) is under copyright, held by the Libreria Editrice Vaticana, so it cannot be offered here. The Baltimore Catechism is its
                      public-domain forerunner in English.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <WorkDetails w={details} onClose={() => setDetails(null)} onOpen={open} />
    </PlatePage>
  );
}

/** Words found in the installed works' own text, for the Library's search box; a passage opens its work there. */
function InTheTexts({ works, query }: { works: Work[]; query: string }) {
  const [hits, setHits] = useState<TextHit[]>([]);
  const [busy, setBusy] = useState(false);
  const MAX = 120;
  const q = query.trim();
  useEffect(() => {
    if (q.length < 3 || !works.length) {
      setHits([]);
      setBusy(false);
      return;
    }
    setBusy(true);
    let stop = () => {};
    const timer = setTimeout(() => {
      stop = searchWorks(works, q, MAX, (found, done) => {
        setHits(found);
        if (done) setBusy(false);
      });
    }, 300);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [q, works]);
  if (q.length < 3 || !works.length) return null;
  const titleOf = (id: string) => works.find((w) => w.id === id)!;
  const byWork = [...new Set(hits.map((h) => h.work))];
  return (
    <section aria-label="In your works" className="rounded-2xl bg-card/40 p-4 ring-1 ring-border/70">
      <h2 className="flex items-center gap-2 font-garamond text-xl">
        In your works
        {busy && <Spinner className="size-4" />}
      </h2>
      <p className="text-caption text-muted-foreground" aria-live="polite">
        {hits.length
          ? `${hits.length >= MAX ? `The first ${MAX}` : hits.length} ${hits.length === 1 ? "passage" : "passages"} with "${q}", in ${byWork.length} of your ${works.length} ${works.length === 1 ? "work" : "works"}`
          : busy
            ? "Looking through your works"
            : `"${q}" is not in your works`}
      </p>
      {byWork.map((id) => {
        const w = titleOf(id);
        return (
          <div key={id} className="mt-3">
            <p className="font-garamond text-base italic">{w.title}</p>
            <ul className="mt-1 space-y-0.5">
              {hits
                .filter((h) => h.work === id)
                .slice(0, 8)
                .map((h) => (
                  <li key={`${h.part}.${h.section}.${h.para}`}>
                    <button type="button" onClick={() => sendToPage("biblelm:work-open", { work: id, part: w.parts[h.part]!.id, section: h.section, para: h.para })} className="w-full rounded-md px-2 py-1.5 text-left hover:bg-muted/60">
                      <span className="block text-caption text-muted-foreground">
                        {w.parts.length > 1 ? `${w.parts[h.part]?.title}, ` : ""}
                        {w.parts[h.part]?.sections[h.section]?.title}
                      </span>
                      <span className="block font-garamond text-[0.9375rem] leading-snug">
                        {h.before}
                        <mark className="rounded-sm bg-muted px-0.5 text-foreground">{h.match}</mark>
                        {h.after}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
            {hits.filter((h) => h.work === id).length > 8 && (
              <p className="px-2 text-caption text-muted-foreground">and {hits.filter((h) => h.work === id).length - 8} more; Find in the work shows them all</p>
            )}
          </div>
        );
      })}
    </section>
  );
}
