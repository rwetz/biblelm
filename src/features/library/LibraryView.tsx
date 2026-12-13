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
import { ActiveFilters, Button, CardTilt, EMPTY_FILTERS, FilterPanel, Input, Shelf, Spinner, type Facet, type FilterState } from "@nexis/design";
import { Ornament, PlatePage, usePagePlate } from "@/art/Art";
import { PageMark } from "@/art/SidebarArt";
import { PAGE_PLATES } from "@/lib/art";
import { centuryLabel, centuryOf, loadWorks, matches, size, TRADITIONS, useWorkCatalogue, type Work } from "@/lib/works";
import { onPageRequest } from "@/lib/pageEvents";
import { useWorks } from "@/store/works";
import { DataMissing } from "@/features/read/ReadView";
import { WorkCard, WorkDetails } from "./WorkCard";
import { WorkReader } from "./WorkReader";

/** A request to open a work at a place: from a note or bookmark in Notebooks, or the palette. */
export type WorkPlace = { work: string; part: string; section: number; para?: number };

export function LibraryView() {
  const [works, error] = useWorkCatalogue();
  const place = useWorks((s) => s.place);
  const open = useWorks((s) => s.open);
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
        </header>
        <div className="mt-8 grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a work" aria-label="Find a work" />
            <FilterPanel facets={facets} value={filters} onChange={setFilters} />
          </div>
          <div className="min-w-0 space-y-10">
            <ActiveFilters facets={facets} value={filters} onChange={setFilters} />
            {!shown.length && (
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
