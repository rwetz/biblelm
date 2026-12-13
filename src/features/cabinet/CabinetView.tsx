// Sub Rosa, the cabinet: shown only under the rose. Its shelves: the library
// (the Goetia, Dionysius, Dante, Milton and the Masons, read beside the Bible,
// never as it), the dossiers (tagged claims, src/lib/dossiers.ts), the symbols
// (a database, Symbols.tsx), the lodge (Freemasonry, Lodge.tsx), the bestiary
// (Bestiary.tsx), numbers (Numbers.tsx), the quiz (Quiz.tsx) and the books of
// the Pseudepigrapha shelf, which open in the reader. It opens on the front
// room (FrontRoom.tsx), a bento of the day's pieces. See docs/SUBROSA.md.

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, cn, GlassScope, Icon, Spinner } from "@nexis/design";
import { CornerPlate, DitherHero, Fleuron, Ornament, useHeroes, usePagePlate } from "@/art/Art";
import { LeadedWindow } from "@/glass/Leaded";
import { PageMark } from "@/art/SidebarArt";
import { Sections } from "@/app/Sections";
import { PAGE_PLATES } from "@/lib/art";
import { BOOKS, bookName } from "@/lib/canon";
import { curio, DOSSIERS, SYMBOLS, type Curio } from "@/lib/dossiers";
import { byline, headingOf, loadLibrary, loadLibraryText, type LibraryEntry, type LibraryText } from "@/lib/library";
import { useStudy, type CabinetPlace, type CabinetShelf } from "@/store/study";
import { DataMissing } from "@/features/read/ReadView";
import { BestiaryShelf, SpiritView } from "./Bestiary";
import { FrontRoom } from "./FrontRoom";
import { ClaimList, Pictures, ReadOnList, TagCounts, TagKey } from "./Claims";
import { LodgeShelf } from "./Lodge";
import { NumbersShelf } from "./Numbers";
import { QuizShelf } from "./Quiz";
import { SymbolsShelf, SymbolView } from "./Symbols";

/** The books beside the Bible, in the reader: the Pseudepigrapha shelf, with a line on each. */
const BESIDE: Record<string, string> = {
  "1En": "The Watchers who came down on Hermon, and the giants. Quoted in Jude.",
  Jub: "Genesis and Exodus told again by an angel, with Mastema, prince of the spirits.",
  TSol: "Solomon builds the Temple with demons, sealed by Michael's ring, each named and questioned.",
  GosNic: "Pilate's trial, then the Harrowing of Hell: Satan and Hell argue as the gates break.",
  ApPaul: "Paul's third heaven, and the hell that Dante knew of.",
};

/** A shelf's own hero, where it has one; Callot's Saint Anthony otherwise. */
const SHELF_HERO: Partial<Record<CabinetShelf, string>> = { lodge: "hero-masonic-chart-1846", symbols: "hero-khunrath-laboratory" };

export function CabinetView() {
  const place = useStudy((s) => s.cabinet);
  const openCabinet = useStudy((s) => s.openCabinet);
  const [library, setLibrary] = useState<LibraryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadLibrary().then(setLibrary, (e: Error) => setError(e.message));
  }, []);
  if (error) return <DataMissing message={error} />;
  if (!library) return <div className="grid flex-1 place-items-center"><Spinner /></div>;
  const shelf = place.shelf ?? "room";
  // Every move keeps the shelf and the symbol filter, so "back" lands where you were.
  const to = (p: Partial<CabinetPlace>) => openCabinet({ text: null, section: 0, shelf, curio: null, spirit: null, family: place.family ?? null, ...p });
  const entry = place.text ? library.find((t) => t.id === place.text) : undefined;
  if (entry) return <LibraryReader key={entry.id} entry={entry} section={Math.min(place.section, entry.sections.length - 1)} onPlace={(section) => to({ text: entry.id, section, curio: place.curio, spirit: place.spirit })} onClose={() => to({ curio: place.curio, spirit: place.spirit })} />;
  if (place.spirit) return <SpiritView key={place.spirit} n={place.spirit} onSpirit={(n) => to({ spirit: n })} onClose={() => to({})} onRead={(text, section) => to({ text, section, spirit: place.spirit })} />;
  const open = place.curio ? curio(place.curio) : undefined;
  const onRead = (text: string, section: number) => to({ text, section, curio: open?.id });
  if (open?.kind === "symbol")
    return <SymbolView key={open.id} c={open} library={library} back={shelf === "lodge" ? "The lodge" : "Symbols"} onClose={() => to({})} onOpen={(id) => to({ curio: id })} onRead={onRead} />;
  if (open) return <CurioView key={open.id} c={open} library={library} onClose={() => to({})} onRead={onRead} />;
  return (
    <Cabinet
      library={library}
      shelf={shelf}
      place={place}
      onShelf={(s) => to({ shelf: s })}
      onOpen={(text) => to({ text })}
      onCurio={(id) => to({ curio: id })}
      onSpirit={(n) => to({ spirit: n })}
      onFamily={(family) => to({ family })}
    />
  );
}

function Cabinet({
  library,
  shelf,
  place,
  onShelf,
  onOpen,
  onCurio,
  onSpirit,
  onFamily,
}: {
  library: LibraryEntry[];
  shelf: CabinetShelf;
  place: CabinetPlace;
  onShelf: (s: CabinetShelf) => void;
  onOpen: (id: string) => void;
  onCurio: (id: string) => void;
  onSpirit: (n: number) => void;
  onFamily: (f: CabinetPlace["family"]) => void;
}) {
  const heroes = useHeroes();
  const hero = heroes.find((h) => h.id === SHELF_HERO[shelf]) ?? heroes.find((h) => h.id === "hero-callot-anthony");
  const plate = usePagePlate(PAGE_PLATES.cabinet);
  const read = useStudy((s) => s.read);
  const beside = BOOKS.filter((b) => b.shelf === "pseudepigrapha");
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
      <DitherHero
        hero={hero}
        height="clamp(9rem, 24vh, 13rem)"
        clearLeft
        fadeFrom={36}
        caption={false}
        // A leaded window, arched, standing in the plate's right side: the
        // cabinet is a room, and this is its window (docs/GLASS-PLAN.md).
        // Decoration only, the one pane of textured glass, clear of the title.
        inPlate={<LeadedWindow className="absolute right-[10%] top-[8%] hidden h-[84%] w-auto aspect-[5/8] md:block" />}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-1 items-end gap-4 px-(--gutter) pb-4">
          <h1 className="flex items-center gap-3 font-blackletter text-5xl"><PageMark page="cabinet" />Sub Rosa</h1>
        </div>
      </DitherHero>
      <div className="mx-auto w-full max-w-6xl px-(--gutter) pt-2">
        <Sections
          label="Sub Rosa"
          value={shelf}
          onChange={onShelf}
          sections={[
            { id: "room", name: "The room", gist: "the day's pieces", mark: "urn" },
            { id: "library", name: "Library", gist: `${library.length} books`, mark: "quill" },
            { id: "dossiers", name: "Dossiers", gist: `${DOSSIERS.length} questions`, mark: "lamp" },
            { id: "symbols", name: "Symbols", gist: `${SYMBOLS.length} signs`, mark: "eye" },
            { id: "lodge", name: "The lodge", gist: "degrees, officers, numbers", mark: "square-compasses" },
            { id: "bestiary", name: "Bestiary", gist: "72 spirits and their seals", mark: "hexagram" },
            { id: "numbers", name: "Numbers", gist: "gematria and the Bible codes", mark: "pentagram" },
            { id: "quiz", name: "Scripture or myth?", gist: "a quiz", mark: "crucifix" },
            { id: "beside", name: "Beyond the canon", gist: `${beside.length} books`, mark: "seraph" },
          ]}
        />
      </div>
      <div className="mx-auto w-full max-w-6xl px-(--gutter) pb-24 pt-6">
        {shelf === "room" ? (
          <FrontRoom
            library={library}
            beside={beside.map((b) => ({ osis: b.osis, name: bookName(b.osis), line: BESIDE[b.osis] ?? "" })).filter((b) => b.line)}
            onShelf={onShelf}
            onOpen={onOpen}
            onCurio={onCurio}
            onSpirit={onSpirit}
          />
        ) : shelf === "bestiary" ? (
          <BestiaryShelf onSpirit={onSpirit} />
        ) : shelf === "numbers" ? (
          <NumbersShelf />
        ) : shelf === "quiz" ? (
          <QuizShelf />
        ) : shelf === "lodge" ? (
          <LodgeShelf onSymbol={onCurio} />
        ) : shelf === "symbols" ? (
          <SymbolsShelf family={place.family ?? null} onFamily={onFamily} onOpen={onCurio} />
        ) : shelf === "dossiers" ? (
          <>
            <TagKey />
            <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-x-8 gap-y-7">
              {DOSSIERS.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => onCurio(d.id)} className="group block w-full text-left">
                    <span className="block font-garamond text-2xl leading-tight group-hover:underline">{d.title}</span>
                    <span className="mt-1.5 block font-garamond text-[0.9375rem] leading-snug text-foreground/85">{d.lede}</span>
                    <TagCounts c={d} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : shelf === "library" ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-x-8 gap-y-7">
            {library.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => onOpen(t.id)} className="group block w-full text-left">
                  <span className="block font-garamond text-2xl leading-tight group-hover:underline">{t.title}</span>
                  {t.sub && <span className="block font-garamond text-sm italic text-muted-foreground">{t.sub}</span>}
                  <span className="mt-0.5 block text-xs text-muted-foreground">{byline(t)}</span>
                  <span className="mt-2 block font-garamond text-[0.9375rem] leading-snug text-foreground/85">{t.gist}</span>
                  <span className="mt-1.5 block text-caption text-muted-foreground">
                    {t.sections.length} sections{t.excerpt ? ", in part" : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(19rem,1fr))] gap-x-8 gap-y-6">
            {beside.map((b) => (
              <li key={b.osis}>
                <button type="button" onClick={() => read({ book: b.osis, chapter: 1, verse: 0 })} className="group block w-full text-left">
                  <span className="block font-blackletter text-2xl leading-tight group-hover:underline">{bookName(b.osis)}</span>
                  <span className="mt-1 block font-garamond text-[15px] leading-snug text-foreground/85">{BESIDE[b.osis]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <CornerPlate plate={plate} />
    </div>
  );
}

/** A dossier: its claims in order under their tags, then the art and where to read on. */
function CurioView({ c, library, onClose, onRead }: { c: Curio; library: LibraryEntry[]; onClose: () => void; onRead: (text: string, section: number) => void }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {/* Long text stays still under glass (Nexis R6.17). */}
      <GlassScope glass={false}>
      <article className="mx-auto max-w-[44rem] px-(--gutter) pb-24 pt-(--page-top)">
        <Button variant="ghost" size="sm" onClick={onClose} className="mb-4">
          <Icon name="chevron-left" /> Dossiers
        </Button>
        <header className="mb-8 text-center">
          {c.mark && <Ornament name={c.mark} glow algo="floyd" dot={2} className="mx-auto mb-3 h-24" />}
          <h1 className="font-blackletter text-5xl leading-tight">{c.title}</h1>
          <p className="mx-auto mt-3 max-w-xl font-garamond text-lg italic text-muted-foreground">{c.lede}</p>
        </header>
        <TagKey />
        <ClaimList claims={c.claims} className="mt-6" />
        {!!(c.plates?.length || c.paintings?.length) && (
          <section className="mt-12">
            <h2 className="font-garamond text-xl">In the pictures</h2>
            <Pictures plates={c.plates} paintings={c.paintings} className="mt-3" />
          </section>
        )}
        {c.read && c.read.length > 0 && (
          <section className="mt-10">
            <h2 className="font-garamond text-xl">Read on</h2>
            <div className="mt-2">
              <ReadOnList read={c.read} library={library} onRead={onRead} />
            </div>
          </section>
        )}
        <Fleuron />
      </article>
      </GlassScope>
    </div>
  );
}

/** One library text, a section at a time, with its contents beside it. */
function LibraryReader({ entry, section, onPlace, onClose }: { entry: LibraryEntry; section: number; onPlace: (n: number) => void; onClose: () => void }) {
  const [text, setText] = useState<LibraryText | null>(null);
  const [error, setError] = useState<string | null>(null);
  const textSize = useStudy((s) => s.textSize);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    loadLibraryText(entry.id).then(setText, (e: Error) => setError(e.message));
  }, [entry.id]);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [section]);
  const s = text?.sections[section];
  const go = (n: number) => n >= 0 && n < entry.sections.length && onPlace(n);
  const contents = useMemo(
    () =>
      entry.sections.map((x, i) => (
        <li key={i}>
          <button
            type="button"
            aria-current={i === section ? "page" : undefined}
            onClick={() => onPlace(i)}
            className={cn("w-full rounded-md px-2 py-1 text-left font-garamond text-[0.9375rem] leading-snug transition-colors hover:bg-muted/60", i === section ? "bg-muted/70 text-foreground" : "text-foreground/75")}
          >
            {x.title}
          </button>
        </li>
      )),
    [entry.sections, section, onPlace],
  );
  if (error) return <DataMissing message={error} />;
  return (
    <div className="flex min-h-0 flex-1">
      <nav aria-label={`${entry.title}, contents`} className="hidden w-64 shrink-0 overflow-y-auto border-r border-border px-3 pb-10 pt-4 lg:block">
        <Button variant="ghost" size="sm" onClick={onClose} className="mb-3">
          <Icon name="chevron-left" /> The cabinet
        </Button>
        <p className="px-2 font-blackletter text-xl leading-tight">{entry.title}</p>
        <ol className="mt-3 space-y-0.5">{contents}</ol>
      </nav>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        {/* Long text stays still under glass (Nexis R6.17). */}
        <GlassScope glass={false}>
        <article className="mx-auto max-w-[42rem] px-(--gutter) pb-24 pt-(--page-top)" style={{ ["--scripture-size" as string]: `${textSize / 16}rem` }}>
          <Button variant="ghost" size="sm" onClick={onClose} className="mb-4 lg:hidden">
            <Icon name="chevron-left" /> The cabinet
          </Button>
          <header className="mb-8 text-center">
            <h1 className="font-blackletter text-5xl leading-tight">{entry.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{byline(entry)}</p>
            <Ornament name="thorn-bar" className="mx-auto my-5 h-16" />
            <h2 className="font-garamond text-2xl">{entry.sections[section].title}</h2>
            {entry.sections[section].sub && <p className="mt-1 font-garamond text-lg italic text-muted-foreground">{entry.sections[section].sub}</p>}
          </header>
          {!s ? (
            <div className="grid place-items-center py-16"><Spinner /></div>
          ) : (
            <div className={cn("scripture space-y-4", entry.verse && "space-y-5")}>
              {s.paras.map((p, i) => {
                const h = headingOf(p);
                if (h) return <h3 key={i} className="pt-2 text-center font-garamond text-lg italic text-muted-foreground">{h}</h3>;
                return <p key={i} className={cn(entry.verse && "whitespace-pre-line", i === 0 && !entry.verse && "first-letter:float-left first-letter:mr-2 first-letter:font-blackletter first-letter:text-[3.6em] first-letter:leading-[0.85] first-letter:text-brand")}>{p}</p>;
              })}
            </div>
          )}
          {section === entry.sections.length - 1 ? <Ornament name="briar" className="mx-auto my-10 h-20 text-muted-foreground" /> : <Fleuron />}
          <nav className="flex items-center justify-between gap-3 text-sm">
            <Button variant="ghost" size="sm" disabled={section === 0} onClick={() => go(section - 1)}>
              <Icon name="chevron-left" /> Previous
            </Button>
            <span className="truncate text-xs text-muted-foreground">{entry.sections[section].title}</span>
            <Button variant="ghost" size="sm" disabled={section === entry.sections.length - 1} onClick={() => go(section + 1)}>
              Next <Icon name="chevron-right" />
            </Button>
          </nav>
          <footer className="mt-10 space-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
            {entry.excerpt && <p>{entry.excerpt}</p>}
            {entry.note && <p>{entry.note}</p>}
            <p>
              {entry.licence}.{" "}
              <a href={entry.source} target="_blank" rel="noreferrer" className="underline">
                The source
              </a>
            </p>
          </footer>
        </article>
        </GlassScope>
      </div>
    </div>
  );
}
