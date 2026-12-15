// The Gallery: every picture in the app, in Bible order, each opening in Look
// beside the passage it shows. Paintings appear as painted (thumbnails, no
// dots); Doré's plates as engravings. Each sits in a glass card, its title on
// the glass at its foot; the pages turn on a glass toolbar that says where you
// are in words.

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@nexis/design";
import { DitherHero, Engraving, usePaintings, usePlates } from "@/art/Art";
import { byBibleOrder, pagePainting, paintingCredit, paintingUrl, plateCredit, type Painting, type Plate } from "@/lib/art";
import { bookName, formatRef } from "@/lib/canon";
import { useStudy } from "@/store/study";
import { PageMark } from "@/art/SidebarArt";
import { Sections } from "@/app/Sections";
import { Choice, SearchField } from "@/app/controls";
import { GalleryCard } from "@/glass/GalleryTile";
import { useStuck } from "@/glass/PaneBar";

type Show = "paintings" | "plates";
/** Cards drawn at first, and added each time the foot of the grid comes near. */
const PAGE_SIZE = 24;
const DETAILS = new Set(["empty notebook", "ophan", "living creature"]);

export function GalleryView() {
  const paintings = usePaintings();
  const plates = usePlates();
  const [show, setShow] = useState<Show>("paintings");
  const rose = useStudy((s) => s.subRosa);
  const hero = paintings.find((p) => p.id === pagePainting("gallery", rose));
  const galleryPlates = useMemo(() => plates.filter((p) => !DETAILS.has(p.role ?? "")).sort(byBibleOrder), [plates]);
  const galleryPaintings = useMemo(() => [...paintings].sort(byBibleOrder), [paintings]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <DitherHero hero={hero} height="clamp(7rem, 17vh, 10rem)" clearLeft minShown={0.3} fadeFrom={36} caption={false}>
        <div className="mx-auto flex w-full max-w-6xl flex-1 items-end gap-4 px-(--gutter) pb-4">
          <div className="art-words">
            <h1 className="flex items-center gap-3 font-blackletter text-5xl"><PageMark page="gallery" />Gallery</h1>
          </div>
        </div>
      </DitherHero>
      <div className="mx-auto w-full max-w-6xl px-(--gutter) pt-2">
        <Sections
          label="Gallery"
          value={show}
          onChange={setShow}
          sections={[
            { id: "paintings", name: "Paintings", gist: `${paintings.length} canvases and book illustrations`, mark: "lamp" },
            { id: "plates", name: "Engravings", gist: `${galleryPlates.length} plates and woodcuts`, mark: "fleuron" },
          ]}
        />
      </div>
      <GalleryCollection key={show} items={show === "paintings" ? galleryPaintings : galleryPlates} label={show === "paintings" ? "paintings" : "engravings"} />
    </div>
  );
}

function GalleryCollection({ items, label }: { items: (Painting | Plate)[]; label: string }) {
  const openLook = useStudy((s) => s.openLook);
  const top = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [book, setBook] = useState("");
  const [artist, setArtist] = useState("");
  const [page, setPage] = useState(1);

  const collection = useMemo(() => {
    const books = [...new Set(items.map((it) => it.ref?.book ?? "unlinked"))];
    const artists = [...new Set(items.map((it) => it.artist ?? "Gustave Doré"))].sort((a, b) => a.localeCompare(b));
    return {
      books: books.map((value) => ({ value, label: value === "unlinked" ? "Beside the Scriptures" : bookName(value) })),
      artists: artists.map((value) => ({ value, label: value })),
    };
  }, [items]);
  const search = query.trim().toLocaleLowerCase();
  const filtered = useMemo(() => items.filter((it) => {
    const maker = it.artist ?? "Gustave Doré";
    const match = `${it.title} ${maker} ${it.ref ? formatRef(it.ref) : ""}`.toLocaleLowerCase();
    return (!book || book === (it.ref?.book ?? "unlinked")) && (!artist || artist === maker) && (!search || match.includes(search));
  }), [items, book, artist, search]);
  // One scrolling wall rather than pages: more cards come as its foot nears.
  const count = Math.min(filtered.length, page * PAGE_SIZE);
  const [mark, stuck] = useStuck();
  const foot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = foot.current;
    if (!el || count >= filtered.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setPage((p) => p + 1), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [count, filtered.length, setPage]);

  return (
    <div ref={top} className="mx-auto w-full max-w-6xl px-(--gutter) pb-12">
      <div ref={mark} aria-hidden className="h-px" />
      <div data-pane-bar data-stuck={stuck ? "" : undefined} className="sticky top-0 z-10 space-y-2 border-b border-border bg-background py-3">
        <div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <SearchField size="sm" aria-label="Find artwork" placeholder="Find artwork" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
          <Choice size="sm" className="w-full" label="Filter by book" value={book} options={[{ value: "", label: "All books" }, ...collection.books]} onChange={(value) => { setBook(value); setPage(1); }} />
          <Choice size="sm" className="w-full" label="Filter by artist" value={artist} options={[{ value: "", label: "All artists" }, ...collection.artists]} onChange={(value) => { setArtist(value); setPage(1); }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-ui text-muted-foreground" aria-live="polite">
            {filtered.length ? `${filtered.length} ${filtered.length === 1 ? label.slice(0, -1) : label}` : `No ${label} found`}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-4 pt-4">
        {filtered.slice(0, count).map((it) => {
          const painting = "medium" in it ? it : null;
          return (
            <GalleryCard
              key={it.id}
              className="h-64"
              src={painting ? paintingUrl(painting.thumb) : undefined}
              focus={painting ? [painting.focusX, painting.focusY] : undefined}
              media={
                !painting ? (
                  <Engraving plate={it as Plate} size="thumb" className="size-full object-cover" />
                ) : painting.colour ? undefined : (
                  // A print among the paintings is tinted with the theme, as an engraving is.
                  <img src={paintingUrl(painting.thumb)} alt="" loading="lazy" decoding="async" className="engraving size-full object-cover" style={{ objectPosition: `${painting.focusX}% ${painting.focusY}%` }} />
                )
              }
              title={it.title}
              byline={painting ? paintingCredit(painting) : plateCredit(it as Plate)}
              passage={it.ref ? formatRef(it.ref) : undefined}
              onLook={() => openLook({ kind: painting ? "painting" : "plate", id: it.id })}
            />
          );
        })}
      </div>
      {count < filtered.length && (
        <div ref={foot} className="flex justify-center pt-6">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)}>Show more</Button>
        </div>
      )}
    </div>
  );
}
