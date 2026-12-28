// The vignette at the foot of the sidebar: one dithered plate that follows
// what you are doing. Reading, it is the latest scene of the book so far;
// on Home, the book of the verse of the day; in a notebook, its cover; on the
// other pages, one chosen so it never repeats the page's corner plate. A click
// opens the passage it depicts.

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { BOOKS, GREEK_OF } from "@/lib/canon";
import { PAGE_PLATES, pagePlate, plateUrl, SIDEBAR_PLATES, type Plate } from "@/lib/art";
import { useNotebooks } from "@/store/notebooks";
import { useStudy } from "@/store/study";
import { verseOfTheDay } from "@/features/home/HomeView";
import { cn } from "@nexis/design";
import { Dither, Ornament, usePlates } from "./Art";
import type { OrnamentName } from "./ornaments";
import { READ_CROSSES } from "./crosses";

const ORDER = new Map(BOOKS.map((b, i) => [b.osis, i]));

/**
 * The latest scene so far: the last plate at or before this chapter, reading
 * the Bible in order, so a book with no plate of its own (most epistles) shows
 * the nearest scene before it. Before the first plate, the first. With
 * `before`, only plates of earlier chapters: the reader already sets this
 * chapter's own beside its verses, so the sidebar shows the scene that led here.
 */
export function plateSoFar(plates: Plate[], book: string, chapter: number, before = false): Plate | undefined {
  const at = (p: Plate) => (ORDER.get(p.ref!.book) ?? 999) * 1000 + p.ref!.chapter;
  const here = (ORDER.get(GREEK_OF[book] ?? book) ?? 999) * 1000 + chapter;
  const placed = plates.filter((p) => p.ref).sort((a, b) => at(a) - at(b) || (a.ref!.verse ?? 0) - (b.ref!.verse ?? 0));
  return placed.filter((p) => (before ? at(p) < here : at(p) <= here)).pop() ?? placed[0];
}

function useSidebarPlate(): Plate | undefined {
  const page = useStudy((s) => s.page);
  const location = useStudy((s) => s.location);
  const cover = useNotebooks((s) => s.notebooks.find((b) => b.id === s.active)?.plate);
  const devPlate = useStudy((s) => (s.devMode ? s.devPlate : null));
  const plates = usePlates();
  const inText = useStudy((s) => s.illustrations === "full");
  const rose = useStudy((s) => s.subRosa);
  return useMemo(() => {
    if (!plates.length) return undefined;
    const n = (k: number) => plates.find((p) => p.n === pagePlate(k, rose)) ?? plates.find((p) => p.n === k);
    if (devPlate) return n(devPlate);
    const daily = verseOfTheDay();
    switch (page) {
      case "home":
        return plateSoFar(plates, daily.book, daily.chapter) ?? n(PAGE_PLATES.empty);
      case "read":
        return plateSoFar(plates, location.book, location.chapter, inText) ?? n(PAGE_PLATES.empty);
      case "notebooks":
        return plates.find((p) => p.id === cover) ?? n(SIDEBAR_PLATES.notebooks);
      default:
        return n(SIDEBAR_PLATES[page] ?? PAGE_PLATES.empty);
    }
  }, [plates, page, location.book, location.chapter, cover, devPlate, inText, rose]);
}

/** The vignette's tallest, and the least worth showing, in rem. */
const PLATE_MAX = 16;
const PLATE_MIN = 7;

export function SidebarArt() {
  const plate = useSidebarPlate();
  const pinned = useStudy((s) => s.devMode && s.devPlate !== null);
  const mode = useStudy((s) => s.illustrations);
  const read = useStudy((s) => s.read);
  const ref = useRef<HTMLButtonElement>(null);
  const caption = useRef<HTMLSpanElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  // As tall as the room under the last nav item allows, up to the plate's
  // full height; hidden when that room would show only a sliver. Measured, so
  // a short window or a longer nav never puts the plate over an item.
  useLayoutEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const origin = box.getBoundingClientRect().top;
      const items = box.querySelectorAll("nav button");
      const top = items.length ? items[items.length - 1].getBoundingClientRect().bottom - origin : 0;
      const room = box.clientHeight - top - (caption.current?.offsetHeight ?? 0) - rem;
      setHeight(room >= PLATE_MIN * rem ? Math.min(room, PLATE_MAX * rem) : null);
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(box);
    return () => resized.disconnect();
  }, [plate, mode]);
  if (!plate || mode === "off") return null;
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => plate.ref && read(plate.ref, { select: true })}
      aria-label={`${plate.title}. Open the passage`}
      data-sidebar-art
      className={cn("group absolute inset-x-0 bottom-0 z-20 block text-left outline-none", height === null && "invisible")}
    >
      <Dither
        key={plate.id}
        src={plateUrl(plate.full)}
        algo="floyd"
        dot={1}
        focusY={30}
        edges={{ top: 0.18 }}
        className="w-full text-sidebar-foreground opacity-85 transition-opacity duration-300 group-hover:opacity-100"
        style={{ height: height ?? 0 }}
      />
      <span ref={caption} className="block truncate px-4 pb-3 font-garamond text-xs italic text-muted-foreground transition-colors group-hover:text-foreground group-focus-visible:text-foreground">
        {plate.title}
        {pinned && <span className="not-italic"> · pinned in Developer</span>}
      </span>
    </button>
  );
}

/** Each page's ornament: the mark beside its title and in the sidebar. */
export const PAGE_ORNAMENT: Record<string, OrnamentName> = {
  home: "ihs",
  read: "cross",
  search: "compass",
  topics: "chi-rho",
  atlas: "compass",
  gallery: "fleur-de-lis",
  daily: "sun",
  notebooks: "quill",
  lab: "ophan",
  settings: "urn",
  cabinet: "winged-eye",
  library: "angel",
};

/** The reader's cross for a book: each book keeps its own, the crosses taking turns through the canon. */
export const bookCross = (book: string): OrnamentName => READ_CROSSES[(ORDER.get(GREEK_OF[book] ?? book) ?? 0) % READ_CROSSES.length];

/** Daily is the sun by day and the lamp after five; the reader wears the book's cross. */
const pageOrnament = (page: string, book?: string): OrnamentName =>
  page === "daily" && new Date().getHours() >= 17 ? "lamp" : page === "read" && book ? bookCross(book) : PAGE_ORNAMENT[page] ?? "fleuron";

/**
 * The sidebar's ornament: the current page's mark, dithered large in the open
 * space between the nav and the vignette. Each move to another page dissolves
 * it and resolves the next, dot by dot.
 */
export function SidebarOrnament() {
  const page = useStudy((s) => s.page);
  const book = useStudy((s) => s.location.book);
  const ref = useRef<HTMLDivElement>(null);
  const [mid, setMid] = useState<number | null>(null);
  // Centred in the measured gap between the last nav item and the vignette, so
  // a taller nav or a short screen never puts it over an item; hidden when the
  // gap cannot hold it.
  useLayoutEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const measure = () => {
      const origin = box.getBoundingClientRect().top;
      const items = box.querySelectorAll("nav button");
      const top = items.length ? items[items.length - 1].getBoundingClientRect().bottom - origin : 0;
      const art = box.querySelector("[data-sidebar-art]")?.getBoundingClientRect();
      const bottom = art && art.height > 0 ? art.top - origin : box.clientHeight;
      const room = parseFloat(getComputedStyle(document.documentElement).fontSize) * 7; // the 5rem mark and a rem either side
      setMid(bottom - top >= room ? (top + bottom) / 2 : null);
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(box);
    // The vignette sizes itself to its room, so follow it as well.
    let watched: Element | null = null;
    const watch = () => {
      const art = box.querySelector("[data-sidebar-art]");
      if (art && art !== watched) resized.observe((watched = art));
      measure();
    };
    watch();
    const changed = new MutationObserver(watch);
    changed.observe(box, { childList: true });
    return () => {
      resized.disconnect();
      changed.disconnect();
    };
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("pointer-events-none absolute inset-x-0 flex -translate-y-1/2 justify-center", mid === null && "hidden")}
      style={{ top: mid ?? 0 }}
    >
      <Ornament key={pageOrnament(page, book)} name={pageOrnament(page, book)} className="w-20 text-sidebar-foreground opacity-70" />
    </div>
  );
}

/** A page title's ornament, set before the blackletter. */
export function PageMark({ page, className }: { page: string; className?: string }) {
  const book = useStudy((s) => s.location.book);
  return <Ornament name={pageOrnament(page, book)} className={cn("h-9 text-muted-foreground", className)} />;
}
