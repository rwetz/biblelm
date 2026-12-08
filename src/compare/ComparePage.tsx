// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Comparative versioning for glass in BibleLM (docs/GLASS-PLAN.md): every
// component the plan puts in, in two versions side by side over the app's own
// art (the paintings, the dithered heroes, the engraved map, today's Office),
// the preferred one marked and why. The versions are the real components in
// src/glass, so the one chosen goes into its page as it is here.

import { useEffect, useMemo, useState } from "react";
import { cn, GlassButton, Icon, Segmented, type PaletteCommand } from "@nexis/design";
import { Dither } from "@/art/Art";
import { Palette } from "@/app/Palette";
import { useScheme } from "@/app/scheme";
import { SCHEMES } from "@/app/theme";
import { EngravedMap } from "@/features/atlas/AtlasView";
import { BOOKS } from "@/lib/canon";
import { heroUrl, loadHeroes, loadPaintings, paintingForDay, paintingUrl, type Hero, type Painting } from "@/lib/art";
import { loadLand, loadPlaces, type Land, type Place } from "@/lib/atlas";
import { loadLectionary, officeFor } from "@/lib/lectionary";
import { formatRef } from "@/lib/canon";
import { useIndex } from "@/lib/hooks";
import { AtlasFloat, AtlasShelf, type AtlasToolsProps } from "@/glass/AtlasTools";
import { GalleryCard, GalleryDots, GalleryPager, GalleryPlain } from "@/glass/GalleryTile";
import { SearchField, SearchPane } from "@/glass/HomeSearch";
import { LeadedWindow, ReededWindow } from "@/glass/Leaded";
import { LookCapsule, LookEdges } from "@/glass/LookChrome";
import { OfficeAccordion, OfficeList, type OfficePart } from "@/glass/OfficeParts";
import { ReadCrumbs, ReadPill } from "@/glass/ReadHeader";
import { RunCard, RunPill } from "@/glass/RunProgress";
import { SizeSlider, SizeStepper } from "@/glass/TextSize";
import { SpotlightPalette } from "@/glass/SpotlightPalette";

// ── the page's frame ─────────────────────────────────────────────────────────

type Pick = "a" | "b";
interface Version {
  name: string;
  /** What it is, in a line. */
  note: string;
  render: () => React.ReactNode;
}

function Pair({ n, title, where, a, b, pick, why }: { n: number; title: string; where: string; a: Version; b: Version; pick: Pick; why: string }) {
  return (
    <section id={`c${n}`} className="scroll-mt-6 space-y-4">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-garamond text-sm tracking-wide text-muted-foreground">{n}</span>
        <h2 className="font-garamond text-3xl">{title}</h2>
        <span className="font-garamond italic text-muted-foreground">{where}</span>
      </header>
      <div className="grid gap-6 xl:grid-cols-2">
        {(["a", "b"] as const).map((k) => {
          const v = k === "a" ? a : b;
          const chosen = k === pick;
          return (
            <figure key={k} className={cn("space-y-3 rounded-3xl p-3 ring-1", chosen ? "ring-brand/60" : "ring-border")}>
              <figcaption className="flex items-center gap-3 px-1">
                <span className="font-blackletter text-2xl">{k.toUpperCase()}</span>
                <code className="text-ui">{v.name}</code>
                {chosen && (
                  <span className="ml-auto flex items-center gap-1.5 text-ui font-medium text-brand">
                    <Icon name="star" size="sm" /> My pick
                  </span>
                )}
              </figcaption>
              {v.render()}
              <p className="px-1 font-garamond text-base leading-snug text-muted-foreground">{v.note}</p>
            </figure>
          );
        })}
      </div>
      <p className="max-w-4xl font-garamond text-lg leading-snug">
        <span className="text-brand">Why {pick.toUpperCase()}.</span> {why}
      </p>
    </section>
  );
}

/** A picture to set glass over: a painting as painted, or a hero dithered live. */
function Stage({ painting, hero, className, children }: { painting?: Painting; hero?: Hero; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("relative isolate overflow-hidden rounded-2xl bg-background", className)}>
      {painting && (
        <img
          src={paintingUrl(painting.full)}
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover"
          style={{ objectPosition: `${painting.focusX}% ${painting.focusY}%` }}
        />
      )}
      {hero && <Dither src={heroUrl(hero)} algo={hero.algo === "bayer" ? "bayer" : "atkinson"} reveal={false} className="absolute inset-0 -z-10 size-full text-foreground" />}
      {children}
    </div>
  );
}

/** What a control did, said under its stage (these are live, not pictures). */
function useSaid() {
  const [said, setSaid] = useState("");
  return [said, (s: string) => setSaid(s)] as const;
}
const Said = ({ text }: { text: string }) => <p className="h-5 px-1 text-ui text-muted-foreground">{text}</p>;

// ── the data ─────────────────────────────────────────────────────────────────

function useArt() {
  const [paintings, setPaintings] = useState<Painting[]>([]);
  const [heroes, setHeroes] = useState<Hero[]>([]);
  const [land, setLand] = useState<Land>();
  const [places, setPlaces] = useState<Place[]>([]);
  const [office, setOffice] = useState<OfficePart[]>([]);
  useEffect(() => {
    void loadPaintings().then((p) => setPaintings(p.filter((x) => x.colour)));
    void loadHeroes().then(setHeroes);
    void loadLand().then(setLand, () => {});
    void loadPlaces().then(setPlaces, () => {});
    void loadLectionary().then((l) => {
      const day = officeFor(l).day;
      if (!day) return;
      const parts: OfficePart[] = [{ id: "psalms", name: "Psalms", passages: day.psalms.morning.map((p) => `Psalm ${p}`) }];
      for (const [k, ref] of Object.entries(day.lessons)) parts.push({ id: k, name: k === "gospel" ? "The Gospel" : k === "first" ? "The first lesson" : k === "second" ? "The second lesson" : k, passages: [ref] });
      setOffice(parts);
    }, () => {});
  }, []);
  return { paintings, heroes, land, places, office };
}

const GENESIS =
  "In the beginning God created the heaven and the earth. And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters. And God said, Let there be light: and there was light.";

// ── the page ─────────────────────────────────────────────────────────────────

export function ComparePage() {
  const [scheme, setScheme] = useScheme();
  const art = useArt();
  const today = useMemo(() => paintingForDay(art.paintings), [art.paintings]);
  const pick = (i: number) => art.paintings[i % Math.max(1, art.paintings.length)];
  const hero = (i: number) => art.heroes[i % Math.max(1, art.heroes.length)];

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-[110rem] space-y-16 px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="font-blackletter text-6xl">Comparative versioning</h1>
            <p className="max-w-3xl font-garamond text-xl leading-snug text-muted-foreground">
              Glass in BibleLM, every component the plan puts in, in two versions over the app's own art. My pick is ringed and starred, with why under
              each pair. Everything here is live: hover, click, type, drag.
            </p>
          </div>
          <Segmented label="Scheme" size="sm" value={scheme} onChange={setScheme} segments={SCHEMES.map((s) => ({ id: s.id, label: s.label }))} />
        </header>

        <nav aria-label="Components" className="flex flex-wrap gap-x-5 gap-y-1 font-garamond text-lg">
          {["Look", "Home search", "Gallery tiles", "Gallery pages", "Where you are", "Text size", "Atlas tools", "The palette", "A run in progress", "Textured glass", "The Office"].map((t, i) => (
            <a key={t} href={`#c${i + 1}`} className="text-muted-foreground hover:text-foreground">
              {i + 1}. {t}
            </a>
          ))}
        </nav>

        <LookPair paintings={art.paintings.slice(3, 12)} />
        <HomePair hero={hero(0)} />
        <GalleryTiles paintings={art.paintings.slice(10, 13)} />
        <GalleryPages />
        <PlacePair painting={pick(7)} />
        <SizePair painting={pick(11)} />
        <AtlasPair land={art.land} places={art.places} />
        <PalettePair hero={hero(2)} />
        <RunPair hero={hero(4)} />
        <TexturePair hero={hero(1)} />
        <OfficePair painting={today} parts={art.office} />

        <footer className="max-w-4xl space-y-2 border-t border-border pt-6 font-garamond text-lg text-muted-foreground">
          <p>
            Not compared here, and why: <code className="text-ui">GlassSheetContent</code> for the verse panel needs the panel itself, so it is
            compared in place when we reach it; <code className="text-ui">GlassNotification</code> waits for BibleLM to have notices. The rest the kit
            does on its own under window glass, or is not for BibleLM (docs/GLASS-PLAN.md has the reasons).
          </p>
        </footer>
      </div>
    </div>
  );
}

// ── the pairs ────────────────────────────────────────────────────────────────

function LookPair({ paintings }: { paintings: Painting[] }) {
  const [i, setI] = useState(0);
  const count = paintings.length;
  const painting = paintings[i];
  const [said, say] = useSaid();
  const props = {
    title: painting?.title ?? "",
    byline: painting ? `${painting.artist}, ${painting.year}` : "",
    passage: painting?.ref ? formatRef(painting.ref) : undefined,
    index: i,
    count: Math.max(1, count),
    onIndex: (n: number) => {
      setI(n);
      say(`Painting ${n + 1} of ${count}`);
    },
    onOpenPassage: () => say("Opens the passage in Read"),
    onClose: () => say("Closes Look"),
  };
  return (
    <Pair
      n={1}
      title="Look"
      where="the painting whole, its furniture over it"
      pick="a"
      a={{ name: "LookCapsule", note: "Caption on a regular pane at the left; dots and one toolbar at the centre of the foot.", render: () => (<><Stage painting={painting} className="h-[30rem]"><LookCapsule {...props} /></Stage><Said text={said} /></>) }}
      b={{ name: "LookEdges", note: "Previous and next at the edges, close at the corner, caption and open in one pill at the foot.", render: () => (<><Stage painting={painting} className="h-[30rem]"><LookEdges {...props} /></Stage><Said text={said} /></>) }}
      why="The picture is what Look is for. A keeps its middle and both edges clear and puts every control in one place for the hand; B lays glass over the parts of a painting where its figures often stand."
    />
  );
}

function HomePair({ hero }: { hero?: Hero }) {
  const [said, say] = useSaid();
  const reading: [string, number] = ["theme", 0.8];
  const stage = (node: React.ReactNode) => (
    <>
      <Stage hero={hero} className="flex h-[26rem] items-end justify-center p-6">
        {node}
      </Stage>
      <Said text={said} />
    </>
  );
  return (
    <Pair
      n={2}
      title="Home search"
      where="over the day's hero; shown reading as a theme"
      pick="a"
      a={{ name: "SearchField", note: "A glass field with the go button inside it; the four readings as glass chips, each with its sigil.", render: () => stage(<SearchField reading={reading} translation="KJV" onSearch={(q) => say(`Searches for “${q}”`)} />) }}
      b={{ name: "SearchPane", note: "One heavier pane holding the field and the readings, as the solid card does today.", render: () => stage(<SearchPane reading={reading} translation="KJV" onSearch={(q) => say(`Searches for “${q}”`)} />) }}
      why="A lets the engraving show between the field and the chips, and the chosen reading reads as a lit piece of glass. B is safer for reading on a busy plate, but it is the solid card again with the colour taken out."
    />
  );
}

function GalleryTiles({ paintings }: { paintings: Painting[] }) {
  const [said, say] = useSaid();
  const tiles = (Tile: typeof GalleryCard) => (
    <>
      <div className="grid grid-cols-3 gap-3">
        {paintings.map((p) => (
          <Tile
            key={p.id}
            src={paintingUrl(p.thumb)}
            title={p.title}
            byline={p.artist}
            passage={p.ref ? formatRef(p.ref) : undefined}
            focus={[p.focusX, p.focusY]}
            onLook={() => say(`Opens ${p.title} in Look`)}
          />
        ))}
      </div>
      <Said text={said} />
    </>
  );
  return (
    <Pair
      n={3}
      title="Gallery tiles"
      where="a painting with its title"
      pick="a"
      a={{ name: "GalleryCard", note: "The kit's glass card: title and artist on its glass foot, the passage as a badge, a button to look.", render: () => tiles(GalleryCard) }}
      b={{ name: "GalleryPlain", note: "The painting bare to its edges; a clear glass band with its title rises only on hover or focus.", render: () => tiles(GalleryPlain) }}
      why="A gallery is browsed by title as much as by picture. A names every painting without a hover; B is the purer wall, but makes you sweep the pointer to read it."
    />
  );
}

function GalleryPages() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(2);
  const pages = 14;
  const stage = (node: React.ReactNode) => (
    <Stage className="grid h-28 place-items-center bg-muted/40">
      {node}
    </Stage>
  );
  return (
    <Pair
      n={4}
      title="Gallery pages"
      where={`fourteen pages, as the Gallery has`}
      pick="b"
      a={{ name: "GalleryDots", note: "The kit's page dots.", render: () => stage(<GalleryDots page={a} pages={pages} onPage={setA} />) }}
      b={{ name: "GalleryPager", note: "Previous, the page in words, next, on one small toolbar.", render: () => stage(<GalleryPager page={b} pages={pages} onPage={setB} />) }}
      why="Dots are for a handful. Past a dozen they cannot be counted, and the Gallery has more pages than that; B says where you are."
    />
  );
}

function PlacePair({ painting }: { painting?: Painting }) {
  const [said, say] = useSaid();
  const props = { translation: "KJV", book: "Genesis", chapter: 22, onPick: (w: string) => say(`Opens the ${w} picker`) };
  const stage = (node: React.ReactNode) => (
    <>
      <Stage painting={painting} className="h-64 p-4">
        {node}
      </Stage>
      <Said text={said} />
    </>
  );
  return (
    <Pair
      n={5}
      title="Where you are"
      where="over a chapter's frontispiece in Read"
      pick="a"
      a={{ name: "ReadCrumbs", note: "Translation, book, chapter as glass crumbs; each opens its picker.", render: () => stage(<ReadCrumbs {...props} />) }}
      b={{ name: "ReadPill", note: "The place as one glass button that opens the book picker; the translation as a badge.", render: () => stage(<ReadPill {...props} />) }}
      why="All three are places you move between often, and A gives each its own door. B is tidier but the translation becomes a badge you cannot press."
    />
  );
}

function SizePair({ painting }: { painting?: Painting }) {
  const [a, setA] = useState(18);
  const [b, setB] = useState(18);
  const stage = (node: React.ReactNode, size: number) => (
    <Stage className="h-[22rem] bg-card">
      <Stage painting={painting} className="relative h-36 rounded-b-none">
        <div className="absolute right-3 top-3">{node}</div>
      </Stage>
      <p className="p-5 font-garamond leading-relaxed" style={{ fontSize: size }}>
        {GENESIS}
      </p>
    </Stage>
  );
  return (
    <Pair
      n={6}
      title="Text size"
      where="in Read's glass toolbar; the verses below follow it"
      pick="a"
      a={{ name: "SizeStepper", note: "A step smaller or larger, the size between; a glass HUD over the page while it changes.", render: () => stage(<SizeStepper value={a} onChange={setA} hudClassName="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />, a) }}
      b={{ name: "SizeSlider", note: "A glass slider between a small and a large letter; its thumb swells into a lens while held.", render: () => stage(<SizeSlider value={b} onChange={setB} />, b) }}
      why="Text size is set once and nudged; steps land on sizes the type was set for, and the HUD shows the change where your eyes are. A slider invites dragging through every size between."
    />
  );
}

function AtlasPair({ land, places }: { land?: Land; places: Place[] }) {
  const [q, setQ] = useState("");
  const [book, setBook] = useState("");
  const [ix] = useIndex();
  // As the Atlas filters: a place's verses, and the book each is in.
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();

    return places.filter((p) => (!s || p.name.toLowerCase().includes(s)) && (!book || (ix && p.verses.some((v) => ix.ref(v).book === book))));
  }, [places, q, book, ix]);
  const props: AtlasToolsProps = { query: q, onQuery: setQ, book, onBook: setBook, books: BOOKS.filter((b) => b.shelf === "protestant").map((b) => ({ osis: b.osis, name: b.name })) };
  const stage = (node: React.ReactNode) => (
    <Stage className="h-[28rem] bg-card [container-type:size]">
      {land ? <EngravedMap land={land} places={shown} onSelect={() => {}} /> : <p className="grid h-full place-items-center text-muted-foreground">The map needs pnpm data:study</p>}
      <div className="absolute left-4 top-4">{node}</div>
    </Stage>
  );
  return (
    <Pair
      n={7}
      title="Atlas tools"
      where="over the engraved map (both share the search)"
      pick="b"
      a={{ name: "AtlasFloat", note: "A glass field and a glass button for the books, each its own piece on the map.", render: () => stage(<AtlasFloat {...props} />) }}
      b={{ name: "AtlasShelf", note: "The same two on one glass shelf in the map's corner.", render: () => stage(<AtlasShelf {...props} />) }}
      why="The engraving is fine line work and every piece of glass on it bends some of it. One shelf is one object to read past; two pieces make two."
    />
  );
}

function PalettePair({ hero }: { hero?: Hero }) {
  const [open, setOpen] = useState<Pick | null>(null);
  const [said, say] = useSaid();
  const commands: PaletteCommand[] = [
    ["home", "Home", "Go to", "home"],
    ["read", "Read", "Go to", "text"],
    ["search", "Search", "Go to", "search"],
    ["atlas", "Atlas", "Go to", "map"],
    ["gallery", "Gallery", "Go to", "image"],
    ["lab", "Lab: Front page", "Go to", "sparkle"],
    ["settings", "Settings", "Go to", "settings"],
    ["vellum", "Scheme: Vellum", "Appearance", "layers"],
    ["nocturne", "Scheme: Nocturne", "Appearance", "layers"],
    ["glass", "Glass: Regular", "Appearance", "layers"],
  ].map(([id, label, group, icon]) => ({ id, label, group, icon: icon as PaletteCommand["icon"], run: () => say(`Runs “${label}”`) }));
  const stage = (k: Pick) => (
    <>
      <Stage hero={hero} className="grid h-56 place-items-center">
        <GlassButton icon="search" onClick={() => setOpen(k)}>
          Find a page, setting or command
        </GlassButton>
      </Stage>
      <Said text={said} />
    </>
  );
  return (
    <>
      <Pair
        n={8}
        title="The palette"
        where="press the button; under window glass"
        pick="b"
        a={{ name: "SpotlightPalette", note: "The kit's glass Spotlight: the same commands, grouped, on one pane of liquid glass.", render: () => stage("a") }}
        b={{ name: "Palette (today's)", note: "BibleLM's own palette, which already turns to glass with the window: matched letters marked, its own motion.", render: () => stage("b") }}
        why="Today's palette is already glass under window glass and does more: it marks the letters that matched, ranks by use and says where a command lives. Spotlight would be a step back for the same look."
      />
      <SpotlightPalette open={open === "a"} onOpenChange={(o) => setOpen(o ? "a" : null)} commands={commands} />
      <Palette open={open === "b"} onOpenChange={(o) => setOpen(o ? "b" : null)} commands={commands} />
    </>
  );
}

function RunPair({ hero }: { hero?: Hero }) {
  const [said, say] = useSaid();
  const run = { text: "the King James Version", epoch: 3, epochs: 10, percent: 42, onOpen: () => say("Opens the Training room") };
  const stage = (node: React.ReactNode) => (
    <>
      <Stage hero={hero} className="flex h-72 items-end justify-center p-6">
        {node}
      </Stage>
      <Said text={said} />
    </>
  );
  return (
    <Pair
      n={9}
      title="A run in progress"
      where="on the Lab's front page, over the plate"
      pick="b"
      a={{ name: "RunCard", note: "A small regular pane: what it learns, which pass, a glass bar, the way to its room.", render: () => stage(<RunCard {...run} />) }}
      b={{ name: "RunPill", note: "One glass pill with a thin bar along its foot; the whole pill opens the room.", render: () => stage(<RunPill {...run} />) }}
      why="The front page is the plate. A run is something to glance at on the way past, and the Training room has the whole story; B says enough and covers the least."
    />
  );
}

function TexturePair({ hero }: { hero?: Hero }) {
  const stage = (node: React.ReactNode) => (
    <Stage hero={hero} className="h-[26rem]">
      <div className="absolute inset-y-8 right-10 w-36">{node}</div>
    </Stage>
  );
  return (
    <Pair
      n={10}
      title="Textured glass"
      where="one window set in the side of a plate, decoration only"
      pick="a"
      a={{ name: "LeadedWindow", note: "The kit's glass block: pillowed squares in a lead grid, arched at the top.", render: () => stage(<LeadedWindow className="size-full" />) }}
      b={{ name: "ReededWindow", note: "Reeded glass: upright ribs, each a squeezed slice of the plate behind.", render: () => stage(<ReededWindow className="size-full" />) }}
      why="A leaded, arched window is the Scriptorium's own glass; reeding reads as a modern office door."
    />
  );
}

function OfficePair({ painting, parts }: { painting?: Painting; parts: OfficePart[] }) {
  const [said, say] = useSaid();
  const stage = (node: React.ReactNode) => (
    <>
      <Stage painting={painting} className="flex h-[26rem] items-start p-5">
        {parts.length ? node : <p className="text-muted-foreground">The Office needs pnpm data:study</p>}
      </Stage>
      <Said text={said} />
    </>
  );
  return (
    <Pair
      n={11}
      title="The Office"
      where="today's psalms and lessons, over today's painting"
      pick="b"
      a={{ name: "OfficeAccordion", note: "The kit's glass accordion: one part open at a time, its passages as glass buttons.", render: () => stage(<OfficeAccordion parts={parts} onRead={(r) => say(`Opens ${r} in Read`)} />) }}
      b={{ name: "OfficeList", note: "Every part at once on one regular pane, a line each, the passages as links.", render: () => stage(<OfficeList parts={parts} onRead={(r) => say(`Opens ${r} in Read`)} />) }}
      why="The Office is a day's plan, read top to bottom. Its parts are a line each, so hiding three to show one saves nothing and costs a click."
    />
  );
}
