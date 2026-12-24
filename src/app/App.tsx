import { Profiler, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { CONFESSIONS, FAITH_TOPICS } from "@/lib/articles";
import { isoDay, now, shiftDay } from "@/lib/clock";
import { spiritOfTheDay } from "@/lib/omen";
import {
  Button,
  fmtShortcut,
  GlassBackdrop,
  Icon,
  MOD_KEY,
  MOD_PROP,
  SHIFT_KEY,
  SidebarNav,
  StatusBar,
  StatusItem,
  TitleBar,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  stepInterfaceAdjust,
  stepInterfaceScale,
  useCommandPaletteShortcut,
  useTheme,
  ViewEnter,
  WindowResizeEdges,
  type PaletteCommand,
  type SidebarNavSection,
} from "@nexis/design";
import { Heptagram } from "@/art/Art";
import { useTrafficLights } from "./titleBar";
import { Palette } from "./Palette";
import { SpotlightPalette } from "@/glass/SpotlightPalette";
import { perfAvailable, perfOn, perfRender, setPerf } from "@/lib/perfDebug";
import { Welcome } from "./Welcome";
import { SidebarArt, SidebarOrnament } from "@/art/SidebarArt";
import { formatRef, isCatholicCanon, SHELVES } from "@/lib/canon";
import { useCatalog } from "@/lib/hooks";
import { size, useWorkCatalogue } from "@/lib/works";
import type { WorkRequest } from "@/features/library/WorkReader";
import { useWorks } from "@/store/works";
import { listen } from "@/lib/backend";
import { sendToPage } from "@/lib/pageEvents";
import { setSaverMode, watchPower } from "@/lib/power";
import { HomeView } from "@/features/home/HomeView";
import { ReadView, chapterStep, toggleVersePanel } from "@/features/read/ReadView";
import { STRUGGLES } from "@/lib/studies";
import { CURIOS } from "@/lib/dossiers";
import { Look } from "@/features/look/Look";
import { ViewBoundary } from "./ViewBoundary";
import type { LabPlace } from "@/features/lab/LabView";
import { loadLectionary, readingsFor } from "@/lib/lectionary";
import { romanDay } from "@/lib/liturgy";
import { HolyDayFlair, useHolyDay } from "@/art/Flair";
import { SETTINGS, SHELF_WORDS } from "@/features/settings/sections";
import { useNotebooks } from "@/store/notebooks";
import { loadPaintings, loadRosePaintings, paintingForDay, paintingUrl, type Painting } from "@/lib/art";
import { QuickActions } from "./QuickActions";
import { lazyPage, PageLoading, preloadWhenIdle } from "./lazyPage";
import { GLASS_PRESETS, useGlass, useGlassSetups } from "@/app/glass";
import { loadGlassImage } from "@/lib/glassImage";
import { GlassRegions } from "@/app/GlassRegions";
import { nextScheme, SCHEMES, useScheme } from "@/app/scheme";
import { useSubRosa, useSubRosaSync } from "@/app/subrosa";
import { Contents } from "./Contents";
import { READING_FACES, useStudy, type Page } from "@/store/study";


// The pages with their icons: the folded sidebar's rail and the palette's
// page commands (open, the sidebar is Contents.tsx, in parts).
const NAV: SidebarNavSection<Page>[] = [
  {
    items: [
      { id: "home", label: "Home", icon: "home" },
      { id: "read", label: "Read", icon: "document" },
      { id: "search", label: "Search", icon: "search" },
      { id: "daily", label: "Daily", icon: "calendar" },
      { id: "notebooks", label: "Notebooks", icon: "note" },
      { id: "topics", label: "Topics", icon: "nodes" },
      { id: "atlas", label: "Atlas", icon: "map" },
      { id: "gallery", label: "Gallery", icon: "image" },
      { id: "library", label: "Library", icon: "library" },
      { id: "cabinet", label: "Sub Rosa", icon: "incognito" },
    ],
  },
  { items: [{ id: "lab", label: "Lab", icon: "brain" }] },
  { items: [{ id: "settings", label: "Settings", icon: "settings" }] },
];
/** Pages that are there only while a setting is on: the Lab (Settings, Lab in the sidebar) and the cabinet, under the rose. */
const shown = (page: Page, showLab: boolean, subRosa: boolean) => (page !== "lab" || showLab) && (page !== "cabinet" || subRosa);
/** The sidebar as set. */
const navFor = (showLab: boolean, subRosa: boolean) =>
  NAV.map((s) => ({ ...s, items: s.items.filter((i) => shown(i.id, showLab, subRosa)) })).filter((s) => s.items.length);

// The paintings, for commands that open one (loaded once at start).
let paintingsCache: Painting[] = [];
loadPaintings().then((p) => (paintingsCache = p));

// Home and Read are in the first bundle: they are what opens, and the
// commands use Read's helpers. Every other page is its own chunk, loaded when
// first opened and fetched early once the window is idle (lazyPage.tsx).
const LAZY = {
  search: lazyPage(() => import("@/features/search/SearchView"), (m) => m.SearchView),
  topics: lazyPage(() => import("@/features/topics/TopicsView"), (m) => m.TopicsView),
  atlas: lazyPage(() => import("@/features/atlas/AtlasView"), (m) => m.AtlasView),
  gallery: lazyPage(() => import("@/features/gallery/GalleryView"), (m) => m.GalleryView),
  daily: lazyPage(() => import("@/features/daily/DailyView"), (m) => m.DailyView),
  notebooks: lazyPage(() => import("@/features/notebooks/NotebooksView"), (m) => m.NotebooksView),
  lab: lazyPage(() => import("@/features/lab/LabView"), (m) => m.LabView),
  settings: lazyPage(() => import("@/features/settings/SettingsView"), (m) => m.SettingsView),
  cabinet: lazyPage(() => import("@/features/cabinet/CabinetView"), (m) => m.CabinetView),
  library: lazyPage(() => import("@/features/library/LibraryView"), (m) => m.LibraryView),
};

const VIEWS: Record<Page, () => React.ReactNode> = {
  home: () => <HomeView />,
  read: () => <ReadView />,
  ...LAZY,
};

/**
 * Narrower than a small laptop's window (a 1366 or 1280 wide screen with the
 * verse panel open leaves the text little room beside a full sidebar): the
 * sidebar folds to its icons and drops its art, so the page keeps room.
 */
function useNarrow(): boolean {
  const query = "(max-width: 1023px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia?.(query).matches === true);
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return;
    const on = () => setNarrow(m.matches);
    on();
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return narrow;
}

/**
 * Back and forward through the pages visited (the menu, the keyboard and a
 * two-finger swipe), like a browser's, without a router.
 */
function usePageHistory(page: Page, go: (p: Page) => void) {
  const back = useRef<Page[]>([]);
  const ahead = useRef<Page[]>([]);
  const last = useRef(page);
  const stepping = useRef(false);
  useEffect(() => {
    if (page === last.current) return;
    if (!stepping.current) {
      back.current = [...back.current, last.current].slice(-30);
      ahead.current = [];
    }
    stepping.current = false;
    last.current = page;
  }, [page]);
  return useMemo(() => {
    const step = (from: { current: Page[] }, to: { current: Page[] }) => {
      const p = from.current.pop();
      if (!p) return;
      to.current.push(last.current);
      stepping.current = true;
      go(p);
    };
    return { back: () => step(back, ahead), forward: () => step(ahead, back) };
  }, [go]);
}

/**
 * A two-finger swipe across a trackpad turns back or forward, unless the
 * pointer is over something that scrolls sideways or pans (maps, wide
 * tables). One turn per swipe: the gesture must pause before the next.
 */
function useSwipeHistory(history: { back: () => void; forward: () => void }) {
  useEffect(() => {
    let dx = 0;
    let spent = false;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const sideways = (el: Element | null): boolean => {
      for (; el && el !== document.body; el = el.parentElement) {
        if (el instanceof HTMLCanvasElement || el instanceof SVGSVGElement) return true;
        const ox = getComputedStyle(el).overflowX;
        if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth) return true;
      }
      return false;
    };
    const onWheel = (e: WheelEvent) => {
      clearTimeout(quiet);
      quiet = setTimeout(() => ((dx = 0), (spent = false)), 220);
      if (spent || e.ctrlKey || Math.abs(e.deltaX) < 2 * Math.abs(e.deltaY)) return;
      if (sideways(e.target as Element)) return;
      dx += e.deltaX;
      if (Math.abs(dx) < 140) return;
      spent = true;
      if (dx < 0) history.back();
      else history.forward();
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [history]);
}

export default function App() {
  const page = useStudy((s) => s.page);
  // Developer mode's pretend day: the open page is drawn again for it (src/lib/clock.ts),
  // except Settings, where it is chosen (a page opened later reads it anyway).
  const day = useStudy((s) => (s.devMode && s.page !== "settings" ? `${s.devDate ?? ""}|${s.devSpirit ?? ""}` : ""));
  const outlines = useStudy((s) => s.devMode && s.devOutlines);
  useEffect(() => {
    document.documentElement.classList.toggle("dev-outlines", outlines);
  }, [outlines]);
  const showLab = useStudy((s) => s.showLab);
  const compact = useStudy((s) => s.compact);
  const saver = useStudy((s) => s.saver);
  const folded = useStudy((s) => s.sidebarFolded);
  const setStudy = useStudy((s) => s.set);
  const redLetter = useStudy((s) => s.redLetter);
  const go = useStudy((s) => s.go);
  const subRosa = useStudy((s) => s.subRosa);
  const [palette, setPalette] = useState(false);
  const { glassChrome } = useTheme();
  useEffect(() => preloadWhenIdle(Object.values(LAZY)), []);
  const narrow = useNarrow();
  const trafficLights = useTrafficLights();
  const nav = useMemo(() => navFor(showLab, subRosa), [showLab, subRosa]);
  const history = usePageHistory(page, go);
  useSwipeHistory(history);
  const commands = useCommands(() => setPalette(true), history);
  useSubRosaSync();

  useEffect(() => {
    document.documentElement.toggleAttribute("data-compact", compact);
  }, [compact]);
  useEffect(() => {
    watchPower();
    setSaverMode(saver);
  }, [saver]);

  // The shortcuts a Mac app is expected to have (Ctrl elsewhere); also the menu bar's.
  useEffect(() => {
    const find = () => {
      go("search");
      sendToPage("biblelm:focus-search");
    };
    const run: Record<string, () => void> = {
      settings: () => go("settings"),
      find,
      palette: () => setPalette(true),
      sidebar: () => setStudy({ sidebarFolded: !useStudy.getState().sidebarFolded }),
      back: history.back,
      forward: history.forward,
    };
    const keys: Record<string, string> = { ",": "settings", f: "find", "\\": "sidebar", "[": "back", "]": "forward" };
    const onKey = (e: KeyboardEvent) => {
      if (!e[`${MOD_PROP}Key`] || e.altKey || e.shiftKey) return;
      const name = keys[e.key.toLowerCase()];
      if (!name) return;
      e.preventDefault();
      run[name]();
    };
    window.addEventListener("keydown", onKey);
    const off = listen<string>("menu", (e) => {
      if (e.payload.startsWith("go-")) go(e.payload.slice(3) as Page);
      else run[e.payload]?.();
    });
    return () => {
      window.removeEventListener("keydown", onKey);
      off.then((f) => f());
    };
  }, [go, history, setStudy]);
  useCommandPaletteShortcut(() => setPalette((o) => !o));
  const loadNotes = useNotebooks((s) => s.load);

  // Hiding the Lab, or coming out from under the rose, while on its page leaves for Home rather than a page with no nav item.
  useEffect(() => {
    if (!shown(page, showLab, subRosa)) go("home");
  }, [showLab, subRosa, page, go]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);


  return (
    <QuickActions history={history} openPalette={() => setPalette(true)}>
    <div data-app-shell className={`isolate flex h-full flex-col bg-background text-foreground ${redLetter ? "red-letter" : ""}`}>
      <ShellBackdrop subRosa={subRosa} />
      <GlassRegions />
      <WindowResizeEdges />
      <TitleBar
        className={trafficLights ? "pl-[88px]" : "pl-gutter"}
        brand={<Heptagram className="size-[18px] text-brand" />}
        title={<span className="font-blackletter text-[1.0625rem] tracking-wide">BibleLM</span>}
        center={
          <button
            type="button"
            onClick={() => setPalette(true)}
            className="group flex h-7 w-80 max-w-[40vw] items-center gap-2 rounded-md bg-muted/60 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted"
          >
            <Icon name="search" size="xs" />
            <span className="flex-1 truncate text-left transition-colors group-hover:text-foreground">Find a page, setting or command</span>
            <kbd className="hidden font-mono text-micro opacity-70 md:inline">{fmtShortcut(MOD_KEY, SHIFT_KEY, "P")}</kbd>
          </button>
        }
        actions={subRosa ? undefined : <ModeToggle />}
      />
      <div className="nexis-shell-body flex min-h-0 flex-1">
        <div data-glass-region="side" className="relative flex shrink-0">
          {/* Open, the sidebar is a book's contents (Contents.tsx); folded, the kit's icon rail. */}
          {narrow || folded ? (
            <SidebarNav sections={nav} value={page} onChange={go} label="BibleLM" collapsed />
          ) : (
            <Contents value={page} onChange={go} shown={(p) => shown(p, showLab, subRosa)} label="BibleLM" />
          )}
          {!(narrow || folded) && <SidebarOrnament />}
          {!(narrow || folded) && <SidebarArt />}
        </div>
        {/* Under window glass the chrome (title bar, sidebar, status bar) is glass over
            the backdrop, and the page is a paler pane of it, so its text reads (Nexis
            R6.10, R6.11; styles.css, data-study-pane). */}
        <main data-study-pane className="@container/study-pane relative flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
          <ViewEnter replayKey={page} className="flex min-h-0 flex-1 flex-col">
            <ViewBoundary key={day} resetKey={page}><Suspense fallback={<PageLoading />}><Profiler id={page} onRender={perfRender}>{VIEWS[page]()}</Profiler></Suspense></ViewBoundary>
          </ViewEnter>
        </main>
      </div>
      <Status />
      <Look />
      {/* Under window glass the palette is the kit's Spotlight, one pane of liquid glass;
          without it, BibleLM's own (docs/GLASS-PLAN.md, comparative versioning 8). */}
      {glassChrome === "off" ? (
        <Palette open={palette} onOpenChange={setPalette} commands={commands} />
      ) : (
        <SpotlightPalette open={palette} onOpenChange={setPalette} commands={commands} />
      )}
      <Welcome />
      <HolyDayFlair />
    </div>
    </QuickActions>
  );
}

/**
 * What window glass is glass over: the painting of the day (the one Look
 * opens), blurred (how far depends on the glass level, styles.css), so the chrome takes the
 * church year's own warmth instead of the kit's six-hue mesh. Nothing while
 * glass is off (GlassBackdrop draws nothing then).
 */
function ShellBackdrop({ subRosa }: { subRosa: boolean }) {
  const behind = useStudy((s) => s.glassBehind);
  const imageAt = useStudy((s) => s.glassImageAt);
  const own = useMemo(() => (behind === "image" ? loadGlassImage() : null), [behind, imageAt]);
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let live = true;
    void Promise.all([loadPaintings(), subRosa ? loadRosePaintings() : []]).then(([all, rose]) => {
      const p = paintingForDay([...all, ...rose].filter((x) => x.colour));
      if (live) setSrc(p && paintingUrl(p.thumb));
    });
    return () => { live = false; };
  }, [subRosa]);
  if (behind === "image") return <GlassBackdrop kind="image" src={own ?? src} />;
  return behind === "painting" ? <GlassBackdrop kind="image" src={src} /> : <GlassBackdrop kind={behind} />;
}

/** One click turns the scheme to its other side: Vellum to Nocturne, Gesso to Tenebrae, and back. */
function ModeToggle() {
  const [scheme, setScheme] = useScheme();
  const next = nextScheme(scheme);
  const label = SCHEMES.find((s) => s.id === next)!.label;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Switch to ${label}`} onClick={() => setScheme(next)}>
          <Icon name={SCHEMES.find((s) => s.id === scheme)?.mode === "light" ? "theme-dark" : "theme-light"} swap />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}


/**
 * Where today falls in the church year (the Roman calendar, src/lib/liturgy.ts,
 * which the Home plate follows too), opening Daily.
 */
function ChurchDay() {
  const go = useStudy((s) => s.go);
  const pretend = useStudy((s) => (s.devMode ? s.devDate : null));
  const holy = useHolyDay();
  const [day, setDay] = useState(() => romanDay());
  useEffect(() => {
    setDay(romanDay());
    // Past midnight the day turns over; look again each hour.
    const timer = setInterval(() => setDay(romanDay()), 3_600_000);
    return () => clearInterval(timer);
  }, [pretend]);
  return (
    <button type="button" onClick={() => go("daily")} title="Today in the church year: open Daily" className="rounded px-1 hover:bg-muted/60">
      {/* A holy day by the name people use ("All Hallows' Eve"), else the shorter of the day's names: "Gaudete Sunday", "Christmas". */}
      <StatusItem icon="calendar">{holy && holy.id !== "rose-sunday" ? holy.name : day.also && day.also.length < day.name.length ? day.also : day.name}</StatusItem>
    </button>
  );
}

function Status() {
  const { translation, location, shelves, page } = useStudy();
  const [catalog] = useCatalog();
  const companion = page === "read" ? catalog?.find((t) => t.companion && t.books.includes(location.book)) : undefined;
  const abbr = companion?.abbr ?? catalog?.find((t) => t.id === translation)?.abbr ?? translation.toUpperCase();
  const notebook = useNotebooks((s) => s.notebooks.find((b) => b.id === s.active));
  return (
    <StatusBar
      left={
        <>
          <StatusItem icon="document">{abbr}</StatusItem>
          {page === "read" && <StatusItem>{formatRef(location)}</StatusItem>}
          {notebook && <StatusItem icon="note">{notebook.title}</StatusItem>}
        </>
      }
      right={
        <>
          {shelves.length > 1 && (
            <StatusItem icon="layers" title={shelves.map((s) => SHELVES.find((x) => x.id === s)?.label).join(", ")}>
              {isCatholicCanon(shelves) ? "Catholic canon" : `${shelves.length} shelves`}
            </StatusItem>
          )}
          <ChurchDay />
        </>
      }
    />
  );
}

function useCommands(openPalette: () => void, history: { back: () => void; forward: () => void }): PaletteCommand[] {
  const study = useStudy();
  const glass = useGlass();
  const glassSetups = useGlassSetups();
  const [, setScheme] = useScheme();
  const [subRosa, setSubRosa] = useSubRosa();
  const [catalog] = useCatalog();
  const [works] = useWorkCatalogue();
  const library = useWorks();
  const { notebooks, setActive } = useNotebooks();
  const { interfaceSize, interfaceAdjust, setInterfaceSize, setInterfaceAdjust } = useTheme();
  return useMemo(() => {
    const stepInterface = (direction: 1 | -1) => {
      if (interfaceSize === "auto") setInterfaceAdjust(stepInterfaceAdjust(interfaceAdjust, direction));
      else setInterfaceSize(stepInterfaceScale(interfaceSize, direction));
    };
    const resetInterface = () => {
      setInterfaceSize("auto");
      setInterfaceAdjust(1);
    };
    const nav = NAV.flatMap((s) => s.items).filter((i) => shown(i.id, study.showLab, subRosa)).map<PaletteCommand>((i) => ({
      id: `go-${i.id}`,
      label: `Go to ${i.label}`,
      group: "Navigate",
      icon: i.icon,
      run: () => study.go(i.id),
    }));
    const reading: PaletteCommand[] = [
      { id: "studies", label: "Studies for young men", group: "Study", icon: "document", keywords: ["temptation", "struggle", "men's group", "bible study"], run: () => study.openStudies() },
      ...STRUGGLES.map((s) => ({ id: `study-${s.id}`, label: `Study: ${s.title}`, group: "Study", icon: "document" as const, keywords: ["temptation", "young men", ...s.topics], run: () => study.openStudies(s.id) })),
      { id: "next-ch", label: "Next chapter", group: "Read", icon: "chevron-right", shortcut: "]", run: () => chapterStep(1) },
      { id: "prev-ch", label: "Previous chapter", group: "Read", icon: "chevron-left", shortcut: "[", run: () => chapterStep(-1) },
      { id: "verse-panel", label: study.selected ? "Hide the verse panel" : "Show the verse panel", group: "Read", icon: "info", shortcut: "P", keywords: ["notes", "cross references", "sidebar"], run: () => { if (study.page !== "read") study.go("read"); toggleVersePanel(); } },
      { id: "motif-trail", label: "Follow a motif through Scripture", group: "Study", icon: "nodes", keywords: ["trail", "motif", "theme", "wilderness", "covenant", "thread"], run: () => { study.go("topics"); sendToPage("biblelm:topics-tab", "trails"); } },
      { id: "like-unlike", label: "Search like one verse, unlike another", group: "Study", icon: "sparkle", keywords: ["example", "counterexample", "meaning", "contrast", "semantic"], run: () => { study.openWalk(study.selected ?? study.location); setTimeout(() => document.getElementById("topics-contrast")?.scrollIntoView({ block: "center" }), 120); } },
      ...(study.page === "read" && study.selected ? [{ id: "verse-connections", label: "Show passage connections", group: "Read", icon: "nodes" as const, run: () => sendToPage("biblelm:verse-connections") }] : []),
      { id: "interlinear", label: study.interlinear ? "Read without the Hebrew and Greek" : "Read interlinear (Hebrew and Greek)", group: "Read", icon: "text", keywords: ["greek", "hebrew", "original", "strongs"], run: () => { study.set({ interlinear: !study.interlinear }); if (study.page !== "read") study.go("read"); } },
      { id: "look-today", label: "Look: today's painting", group: "Art", icon: "image", keywords: ["caravaggio", "rembrandt", "visio divina", "gallery"], run: async () => { const lect = await loadLectionary().catch(() => null); const p = paintingForDay(study.subRosa ? [...paintingsCache, ...(await loadRosePaintings())] : paintingsCache, now(), lect ? readingsFor(lect) : []); if (p) study.openLook({ kind: "painting", id: p.id }); } },
      { id: "columns", label: study.columns ? "Read in one column" : "Read in two columns", group: "Read", icon: "split-vertical", run: () => study.set({ columns: !study.columns }) },
      { id: "turns", label: study.turns ? "Hide where the subject turns" : "Mark where the subject turns", group: "Read", icon: "text", keywords: ["pilcrow", "paragraph", "meaning", "sections"], run: () => study.set({ turns: !study.turns }) },
      { id: "holy-days", label: study.flair ? "Turn off holiday decorations" : "Turn on holiday decorations", group: "Appearance", icon: "calendar", keywords: ["holy days", "holiday ui", "holidays", "flair", "christmas", "easter", "halloween", "snow", "feast"], run: () => study.set({ flair: !study.flair }) },
      { id: "red-letter", label: study.redLetter ? "Words of Christ in black" : "Words of Christ in red", group: "Read", icon: "quote", keywords: ["red letter", "jesus"], run: () => study.set({ redLetter: !study.redLetter }) },
      { id: "ask-passage", label: "Ask about this passage", group: "Read", icon: "search", keywords: ["context", "speaker", "question", "verse"], run: () => {
        study.go("read");
        if (!study.selected) toggleVersePanel();
        useStudy.setState({ passageQuestionRequested: true });
      } },
      { id: "bigger", label: "Larger text", group: "Read", icon: "zoom-in", run: () => study.set({ textSize: Math.min(28, study.textSize + 1) }) },
      { id: "smaller", label: "Smaller text", group: "Read", icon: "zoom-out", run: () => study.set({ textSize: Math.max(14, study.textSize - 1) }) },
      { id: "ui-bigger", label: "Larger interface", group: "Appearance", icon: "zoom-in", shortcut: fmtShortcut(MOD_KEY, "="), keywords: ["interface size", "scale", "zoom", "4k"], run: () => stepInterface(1) },
      { id: "ui-smaller", label: "Smaller interface", group: "Appearance", icon: "zoom-out", shortcut: fmtShortcut(MOD_KEY, "-"), keywords: ["interface size", "scale", "zoom"], run: () => stepInterface(-1) },
      { id: "ui-auto", label: "Reset interface size", group: "Appearance", icon: "refresh", shortcut: fmtShortcut(MOD_KEY, "0"), keywords: ["interface size", "scale", "zoom", "reset", "auto"], run: resetInterface },
      ...READING_FACES.map(({ id, label }) => ({
        id: `face-${id}`,
        label: `Reading face: ${label}`,
        group: "Read",
        icon: "text" as const,
        run: () => study.set({ face: id }),
      })),
    ];
    const translations = (catalog ?? []).map<PaletteCommand>((t) => ({
      id: `tr-${t.id}`,
      label: `Translation: ${t.name}`,
      group: "Translation",
      icon: "globe",
      keywords: [t.abbr, t.language],
      run: () => study.set({ translation: t.id }),
    }));
    const shelves = SHELVES.filter((s) => s.id !== "protestant").map<PaletteCommand>((s) => {
      const on = study.shelves.includes(s.id);
      return {
        id: `shelf-${s.id}`,
        label: `${on ? "Hide" : "Show"} the ${s.label}`,
        group: "Canon",
        icon: "layers",
        keywords: SHELF_WORDS[s.id],
        run: () => study.set({ shelves: on ? study.shelves.filter((x) => x !== s.id) : [...study.shelves, s.id] }),
      };
    });
    const art: PaletteCommand[] = (["full", "margins", "off"] as const).map((m) => ({
      id: `art-${m}`,
      label: `Illustrations: ${{ full: "full", margins: "margins only", off: "off" }[m]}`,
      group: "Appearance",
      icon: "image",
      run: () => study.set({ illustrations: m }),
    }));
    const appearance: PaletteCommand[] = [
      ...art,
      // Glass is the package's window glass (Nexis design R6.10, R6.17).
      ...GLASS_PRESETS.map((p): PaletteCommand => ({
        id: `glass-${p.id}`, label: `Glass: ${p.label}`, group: "Appearance", keywords: ["window glass", p.blurb],
        icon: "layers", run: () => glass.choose(p.id),
      })),
      ...(perfAvailable ? [{ id: "perf", label: perfOn() ? "Stop printing render timing" : "Print render timing in the terminal", group: "Appearance", icon: "code" as const, keywords: ["debug", "performance", "fps", "lag", "frames", "profile"], run: () => setPerf(!perfOn()) }] : []),
      { id: "dev", label: study.devMode ? "Turn developer mode off" : "Turn developer mode on", group: "Appearance", icon: "code", keywords: ["debug", "art", "hero", "plates"], run: () => { study.set({ devMode: !study.devMode }); if (!study.devMode) study.go("settings"); } },
      ...(study.devMode
        ? [
            { id: "dev-day-on", label: "Developer: pretend it is the next day", group: "Appearance", icon: "calendar" as const, keywords: ["date", "tomorrow", "church year"], run: () => study.set({ devDate: shiftDay(study.devDate ?? isoDay(new Date()), 1) }) },
            { id: "dev-day-back", label: "Developer: pretend it is the day before", group: "Appearance", icon: "calendar" as const, keywords: ["date", "yesterday", "church year"], run: () => study.set({ devDate: shiftDay(study.devDate ?? isoDay(new Date()), -1) }) },
            ...(study.devDate ? [{ id: "dev-day-today", label: "Developer: back to today", group: "Appearance", icon: "calendar" as const, keywords: ["date", "real"], run: () => study.set({ devDate: null }) }] : []),
            { id: "dev-spirit-next", label: "Developer: the next spirit of the day", group: "Appearance", icon: "code" as const, keywords: ["seal", "goetia", "sigil"], run: () => study.set({ devSpirit: (spiritOfTheDay() % 72) + 1 }) },
            ...(study.devSpirit ? [{ id: "dev-spirit-date", label: "Developer: the spirit follows the date again", group: "Appearance", icon: "code" as const, keywords: ["seal", "goetia"], run: () => study.set({ devSpirit: null }) }] : []),
            { id: "dev-outlines", label: study.devOutlines ? "Developer: hide box outlines" : "Developer: outline every box", group: "Appearance", icon: "code" as const, keywords: ["layout", "debug"], run: () => study.set({ devOutlines: !study.devOutlines }) },
          ]
        : []),
      ...(subRosa ? [] : SCHEMES).map((sc) => ({ id: `scheme-${sc.id}`, label: `Scheme: ${sc.label}`, group: "Appearance", icon: "contrast" as const, keywords: ["theme", "paper", sc.mode === "light" ? "light mode" : "dark mode", sc.blurb], run: () => setScheme(sc.id) })),
    ];
    const nbs: PaletteCommand[] = [
      { id: "new-study-sheet", label: "Create study sheet", group: "Notebooks", icon: "document", keywords: ["print", "pdf", "worksheet"], run: () => study.openStudySheet() },
      ...(study.page === "read" && study.selected ? [{
        id: "passage-study-sheet", label: "Create study sheet from this passage", group: "Read", icon: "document" as const,
        run: () => study.openStudySheet({ translation: study.translation, ref: study.selected!, verses: study.selection }),
      }] : []),
      ...(study.page === "notebooks" && study.studySheet ? [{
        id: "print-study-sheet", label: "Print or save study sheet as PDF", group: "Notebooks", icon: "document" as const,
        run: () => { window.dispatchEvent(new Event("biblelm:print-study-sheet")); },
      }] : []),
      { id: "nb-new", label: "New notebook", group: "Notebooks", icon: "add", run: () => { study.go("notebooks"); sendToPage("biblelm:new-notebook"); } },
      ...notebooks.map((b) => ({ id: `nb-${b.id}`, label: `Open notebook: ${b.title}`, group: "Notebooks", icon: "note" as const, run: () => { setActive(b.id); study.go("notebooks"); } })),
    ];
    // Every setting, by its label on the Settings page: the palette opens the
    // page there and the row flashes (SettingsView listens for biblelm:setting).
    const setting = (label: string, keywords: string[] = []): PaletteCommand => ({
      id: `set-${label}`,
      label: `Settings: ${label}`,
      group: "Settings",
      icon: "settings",
      keywords,
      run: () => {
        study.go("settings");
        sendToPage("biblelm:setting", label);
      },
    });
    // From the settings tree (src/features/settings/sections.ts), all but
    // the developer's art sheets, which show only in developer mode.
    const settings: PaletteCommand[] = SETTINGS.flatMap((c) =>
      c.groups.filter((g) => g.id !== "art").flatMap((g) => g.settings.map((x) => setting(x.label, [...(x.keywords ?? []), c.label.toLowerCase()]))),
    );
    const lab: PaletteCommand[] = ([["home", "Front page"], ["meaning", "The space of meaning"], ["web", "The web of Scripture"], ["zipf", "Zipf's law"], ["codes", "The Bible codes, honestly"], ["retrieval", "Retrieval workshop"], ["sentence", "How a sentence becomes a place"]] as const satisfies readonly (readonly [LabPlace, string])[]).map(([t, name]) => ({
      id: `lab-${t}`,
      label: `Lab: ${name}`,
      group: "Lab",
      icon: "brain" as const,
      keywords: t === "meaning" ? ["embedding", "cloud", "3d", "map", "nearest", "clusters"] : t === "web" ? ["cross references", "ring", "arcs", "graph", "links"] : t === "sentence" ? ["tokens", "embedding", "vector", "encoder", "how search works", "between"] : t === "retrieval" ? ["search", "benchmark", "meaning", "topic", "compare", "recall"] : t === "codes" ? ["els", "equidistant", "moby-dick", "chance"] : t === "zipf" ? ["word frequency", "rank", "statistics"] : ["lessons", "machine"],
      run: () => { study.go("lab"); sendToPage("biblelm:lab-tab", t); },
    }));
    const layout: PaletteCommand[] = [
      { id: "back", label: "Back", group: "Navigate", icon: "chevron-left", shortcut: fmtShortcut(MOD_KEY, "["), run: history.back },
      { id: "forward", label: "Forward", group: "Navigate", icon: "chevron-right", shortcut: fmtShortcut(MOD_KEY, "]"), run: history.forward },
      { id: "sidebar", label: study.sidebarFolded ? "Unfold the sidebar" : "Fold the sidebar to icons", group: "Appearance", icon: "sidebar-left", shortcut: fmtShortcut(MOD_KEY, "\\"), keywords: ["collapse", "hide", "nav", "room"], run: () => study.set({ sidebarFolded: !study.sidebarFolded }) },
      { id: "compact", label: study.compact ? "Roomier spacing" : "Compact spacing", group: "Appearance", icon: "zoom-out", keywords: ["density", "small screen", "laptop", "margins", "tight"], run: () => study.set({ compact: !study.compact }) },
    ];
    const labToggle: PaletteCommand = { id: "lab-toggle", label: study.showLab ? "Hide the Lab from the sidebar" : "Show the Lab in the sidebar", group: "Lab", icon: "brain", keywords: ["machine", "lessons", "simpler", "study only"], run: () => study.set({ showLab: !study.showLab }) };
    const welcome: PaletteCommand = { id: "welcome", label: "Show the welcome again", group: "Settings", icon: "info", keywords: ["name", "first start", "intro"], run: () => study.set({ welcomed: false }) };
    const rose: PaletteCommand = subRosa
      ? { id: "subrosa-off", label: "Come out from under the rose", group: "Appearance", icon: "contrast", keywords: ["sub rosa", "leave", "normal", "light"], run: () => setSubRosa(false) }
      : { id: "subrosa-on", label: "Go under the rose", group: "Appearance", icon: "incognito", keywords: ["sub rosa", "curiosities", "cabinet", "dark"], run: () => setSubRosa(true) };
    // Each dossier and symbol, under the rose only.
    const curios: PaletteCommand[] = CURIOS.map((c) => ({
      id: `curio-${c.id}`,
      label: `${c.kind === "symbol" ? "Symbol" : "Dossier"}: ${c.title}`,
      group: "Sub Rosa",
      icon: "incognito",
      keywords: ["sub rosa", c.lede],
      run: () => study.openCabinet({ text: null, section: 0, shelf: c.kind === "symbol" ? "symbols" : "dossiers", curio: c.id }),
    }));
    curios.push({ id: "curio-hell-map", label: "The map of hell (Botticelli)", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "dante", "inferno", "circles", "atlas"], run: () => study.openAtlas("hell", "") });
    curios.push({ id: "curio-room", label: "The cabinet's front room: the day's pieces", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "spirit of the day", "seal", "today", "bento"], run: () => study.openCabinet({ text: null, section: 0, shelf: "room" }) });
    curios.push({ id: "curio-quiz", label: "Scripture or myth? A quiz", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "quiz", "myths", "apple", "lucifer", "flashcards"], run: () => study.openCabinet({ text: null, section: 0, shelf: "quiz" }) });
    curios.push({ id: "curio-numbers", label: "Gematria: the number of a name", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "isopsephy", "666", "616", "bible codes", "els"], run: () => study.openCabinet({ text: null, section: 0, shelf: "numbers" }) });
    curios.push({ id: "curio-lodge", label: "The lodge: degrees, officers and numbers", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "freemasonry", "masons", "scottish rite", "york rite", "33rd degree", "worshipful master", "tracing board"], run: () => study.openCabinet({ text: null, section: 0, shelf: "lodge" }) });
    curios.push({ id: "curio-bestiary", label: "The bestiary: the Goetia's 72 spirits", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "goetia", "seals", "demons", "testament of solomon"], run: () => study.openCabinet({ text: null, section: 0, shelf: "bestiary" }) });
    // Glass setups by name (Settings, Glass).
    const glassSetupCommands: PaletteCommand[] = glassSetups.all.map((g) => ({
      id: `glass-setup-${g.name}`,
      label: `Glass: ${g.name}`,
      group: "Appearance",
      icon: "sparkle",
      keywords: ["glass", "setup", "preset", "look", "effects", g.chrome],
      run: () => glassSetups.apply(g),
    }));
    // The Library (Settings, Library): open an installed work, install or remove one.
    const libraryCommands: PaletteCommand[] = (works ?? []).flatMap((w): PaletteCommand[] => {
      const keywords = ["library", w.tradition, w.author ?? "", w.sub ?? ""];
      if (!library.installed.includes(w.id))
        return [{ id: `work-install-${w.id}`, label: `Library: install ${w.title} (${size(w.bytes)})`, group: "Library", icon: "download", keywords: [...keywords, "download", "add"], run: () => { void library.install(w); } }];
      return [
        { id: `work-open-${w.id}`, label: `Library: read ${w.title}`, group: "Library", icon: "library", keywords: [...keywords, "open"], run: () => { library.open({ work: w.id, part: 0, section: 0 }); study.go("library"); } },
        { id: `work-remove-${w.id}`, label: `Library: remove ${w.title}`, group: "Library", icon: "delete", keywords: [...keywords, "uninstall", "delete"], run: () => library.remove(w.id) },
      ];
    });
    if (library.installed.length)
      libraryCommands.push({
        id: "library-find-words",
        label: "Library: find words in your works",
        group: "Library",
        icon: "search",
        keywords: ["library", "search", "find", "texts", "confessions", "catechisms", "summa"],
        run: () => {
          library.open({ work: null, part: 0, section: 0 });
          study.go("library");
          sendToPage("biblelm:library-find");
        },
      });
    if ((works ?? []).filter((w) => library.installed.includes(w.id) && CONFESSIONS.some((c) => c.work === w.id)).length > 1)
      for (const t of FAITH_TOPICS)
        libraryCommands.push({
          id: `library-compare-${t.id}`,
          label: `Library: the confessions side by side, ${t.label}`,
          group: "Library",
          icon: "split-vertical",
          keywords: ["library", "compare", "confessions", "catechisms", "side by side", t.id],
          run: () => {
            library.open({ work: null, part: 0, section: 0, compare: t.id });
            study.go("library");
          },
        });
    // The open work's study tools, as Read's are (WorkReader takes them as "biblelm:work" requests).
    const inWork = study.page === "library" && !!library.place.work;
    const toWork = (r: WorkRequest) => () => sendToPage("biblelm:work", r);
    const workTools: PaletteCommand[] = inWork
      ? [
          { id: "work-find", label: "Library: find in this work", group: "Library", icon: "search", keywords: ["search", "look for"], run: toWork({ kind: "find" }) },
          { id: "work-bookmark", label: "Library: bookmark this section", group: "Library", icon: "bookmark-add", keywords: ["bookmark", "keep my place"], run: toWork({ kind: "bookmark" }) },
          { id: "work-highlight", label: "Library: highlight the picked passage", group: "Library", icon: "format-highlight", keywords: ["mark"], run: toWork({ kind: "highlight" }) },
          { id: "work-note", label: "Library: write a note on the picked passage", group: "Library", icon: "note", keywords: ["annotate", "comment"], run: toWork({ kind: "note" }) },
          { id: "work-copy", label: "Library: copy the picked passage with its place", group: "Library", icon: "copy", keywords: ["clipboard", "quote", "cite"], run: toWork({ kind: "copy" }) },
          { id: "work-next", label: "Library: next section", group: "Library", icon: "chevron-right", run: toWork({ kind: "step", by: 1 }) },
          { id: "work-prev", label: "Library: previous section", group: "Library", icon: "chevron-left", run: toWork({ kind: "step", by: -1 }) },
        ]
      : [];
    void openPalette;
    return [...nav, ...workTools, ...reading, ...settings, welcome, ...(study.showLab ? lab : []), labToggle, ...layout, ...translations, ...shelves, ...nbs, ...libraryCommands, ...appearance, ...glassSetupCommands, rose, ...(subRosa ? curios : [])];
  }, [study, setScheme, glass.active, glassSetups, subRosa, setSubRosa, catalog, works, library, notebooks, setActive, openPalette, history]);
}
