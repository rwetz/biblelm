import { Profiler, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  fmtShortcut,
  GLASS_CHROMES,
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
import { formatRef, SHELVES } from "@/lib/canon";
import { useCatalog } from "@/lib/hooks";
import { refreshGpuInfo } from "@/lib/gpu";
import { toast } from "sonner";
import { useAppStore, type TrainMetric } from "@/store/appStore";
import { lab, listen } from "@/lib/backend";
import { setSaverMode, watchPower } from "@/lib/power";
import { HomeView } from "@/features/home/HomeView";
import { ReadView, chapterStep, toggleVersePanel } from "@/features/read/ReadView";
import { STRUGGLES } from "@/lib/studies";
import { CURIOS } from "@/lib/dossiers";
import { Look } from "@/features/look/Look";
import { ViewBoundary } from "./ViewBoundary";
import type { LabPlace } from "@/features/lab/LabView";
import { churchDay, loadLectionary, officeFor } from "@/lib/lectionary";
import { SETTINGS, SHELF_WORDS } from "@/features/settings/sections";
import { useNotebooks } from "@/store/notebooks";
import { loadPaintings, loadRosePaintings, paintingForDay, paintingUrl, type Painting } from "@/lib/art";
import { QuickActions } from "./QuickActions";
import { lazyPage, PageLoading, preloadWhenIdle } from "./lazyPage";
import { nextScheme, useScheme } from "@/app/scheme";
import { useSubRosa, useSubRosaSync } from "@/app/subrosa";
import { SCHEMES } from "@/app/theme";
import { READING_FACES, useStudy, type Page } from "@/store/study";


const NAV: SidebarNavSection<Page>[] = [
  {
    title: "Study",
    items: [
      { id: "home", label: "Home", icon: "home" },
      { id: "read", label: "Read", icon: "document" },
      { id: "search", label: "Search", icon: "search" },
      { id: "topics", label: "Topics", icon: "nodes" },
      { id: "atlas", label: "Atlas", icon: "map" },
      { id: "gallery", label: "Gallery", icon: "image" },
      { id: "daily", label: "Daily", icon: "calendar" },
      { id: "notebooks", label: "Notebooks", icon: "note" },
      { id: "cabinet", label: "Sub Rosa", icon: "incognito" },
    ],
  },
  { title: "Machine", items: [{ id: "lab", label: "Lab", icon: "brain" }] },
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
      setTimeout(() => window.dispatchEvent(new CustomEvent("biblelm:focus-search")), 60);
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
    void lab.engines().then(({ axonText }) => { if (!axonText) return refreshGpuInfo(); }, () => refreshGpuInfo());
  }, [loadNotes]);

  useEffect(() => {
    const events = [
      listen<{ token: string }>("inference:token", ({ payload }) => useAppStore.getState().appendInferenceOutput(payload.token)),
      listen("inference:complete", () => useAppStore.getState().setIsGenerating(false)),
      listen<TrainMetric>("train:metric", ({ payload }) => useAppStore.getState().addTrainMetric(payload)),
      listen("train:complete", () => useAppStore.getState().setTrainStatus("completed")),
      listen("train:stopped", () => useAppStore.getState().setTrainStatus("idle")),
      listen<{ message: string }>("train:error", ({ payload }) => {
        useAppStore.getState().setTrainStatus("error");
        toast.error("Training failed", { description: payload.message });
      }),
      listen<{ phase: string; device?: string }>("train:status", ({ payload }) => {
        if (payload.phase === "start" && payload.device) useAppStore.getState().setTrainDevice(payload.device);
        if (payload.phase === "paused") useAppStore.getState().setTrainStatus("paused");
        if (payload.phase === "resumed") useAppStore.getState().setTrainStatus("running");
      }),
    ];
    return () => events.forEach((event) => { void event.then((stop) => stop()); });
  }, []);

  return (
    <QuickActions history={history} openPalette={() => setPalette(true)}>
    <div data-app-shell className={`isolate flex h-full flex-col bg-background text-foreground ${redLetter ? "red-letter" : ""}`}>
      <ShellBackdrop subRosa={subRosa} />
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
        <div className="relative flex shrink-0">
          <SidebarNav sections={nav} value={page} onChange={go} label="BibleLM" collapsed={narrow || folded} />
          {!(narrow || folded) && <SidebarOrnament />}
          {!(narrow || folded) && <SidebarArt />}
        </div>
        {/* Under window glass the chrome (title bar, sidebar, status bar) is glass over
            the backdrop, and the page is a paler pane of it, so its text reads (Nexis
            R6.10, R6.11; styles.css, data-study-pane). */}
        <main data-study-pane className="@container/study-pane relative flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
          <ViewEnter replayKey={page} className="flex min-h-0 flex-1 flex-col">
            <ViewBoundary resetKey={page}><Suspense fallback={<PageLoading />}><Profiler id={page} onRender={perfRender}>{VIEWS[page]()}</Profiler></Suspense></ViewBoundary>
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
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let live = true;
    void Promise.all([loadPaintings(), subRosa ? loadRosePaintings() : []]).then(([all, rose]) => {
      const p = paintingForDay([...all, ...rose].filter((x) => x.colour));
      if (live) setSrc(p && paintingUrl(p.thumb));
    });
    return () => { live = false; };
  }, [subRosa]);
  return <GlassBackdrop kind="image" src={src} />;
}

/** Vellum, Nocturne, Tenebrae: one click steps to the next scheme. */
function ModeToggle() {
  const [scheme, setScheme] = useScheme();
  const next = nextScheme(scheme);
  const label = SCHEMES.find((s) => s.id === next)!.label;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Switch to ${label}`} onClick={() => setScheme(next)}>
          <Icon name={scheme === "vellum" ? "theme-dark" : scheme === "nocturne" ? "contrast" : "theme-light"} swap />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}


/**
 * Where today falls in the church year (the Daily Office's calendar, which
 * the Home plate follows too), opening Daily. Nothing until the calendar loads.
 */
function ChurchDay() {
  const go = useStudy((s) => s.go);
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const read = () => loadLectionary().then((l) => live && setLabel(churchDay(officeFor(l).label)), () => {});
    read();
    // Past midnight the day turns over; look again each hour.
    const timer = setInterval(read, 3_600_000);
    return () => { live = false; clearInterval(timer); };
  }, []);
  if (!label) return null;
  return (
    <button type="button" onClick={() => go("daily")} title="Today in the church year: open Daily" className="rounded px-1 hover:bg-muted/60">
      <StatusItem icon="calendar">{label}</StatusItem>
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
              {shelves.length} shelves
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
  const { setGlassChrome } = useTheme();
  const [, setScheme] = useScheme();
  const [subRosa, setSubRosa] = useSubRosa();
  const [catalog] = useCatalog();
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
      { id: "motif-trail", label: "Follow a motif through Scripture", group: "Study", icon: "nodes", keywords: ["trail", "motif", "theme", "wilderness", "covenant", "thread"], run: () => { study.go("topics"); setTimeout(() => window.dispatchEvent(new CustomEvent("biblelm:topics-tab", { detail: "trails" })), 60); } },
      { id: "like-unlike", label: "Search like one verse, unlike another", group: "Study", icon: "sparkle", keywords: ["example", "counterexample", "meaning", "contrast", "semantic"], run: () => { study.openWalk(study.selected ?? study.location); setTimeout(() => document.getElementById("topics-contrast")?.scrollIntoView({ block: "center" }), 120); } },
      ...(study.page === "read" && study.selected ? [{ id: "verse-connections", label: "Show passage connections", group: "Read", icon: "nodes" as const, run: () => setTimeout(() => window.dispatchEvent(new Event("biblelm:verse-connections")), 60) }] : []),
      { id: "interlinear", label: study.interlinear ? "Read without the Hebrew and Greek" : "Read interlinear (Hebrew and Greek)", group: "Read", icon: "text", keywords: ["greek", "hebrew", "original", "strongs"], run: () => { study.set({ interlinear: !study.interlinear }); if (study.page !== "read") study.go("read"); } },
      { id: "look-today", label: "Look: today's painting", group: "Art", icon: "image", keywords: ["caravaggio", "rembrandt", "visio divina", "gallery"], run: async () => { const p = paintingForDay(study.subRosa ? [...paintingsCache, ...(await loadRosePaintings())] : paintingsCache); if (p) study.openLook({ kind: "painting", id: p.id }); } },
      { id: "columns", label: study.columns ? "Read in one column" : "Read in two columns", group: "Read", icon: "split-vertical", run: () => study.set({ columns: !study.columns }) },
      { id: "red-letter", label: study.redLetter ? "Words of Christ in black" : "Words of Christ in red", group: "Read", icon: "quote", keywords: ["red letter", "jesus"], run: () => study.set({ redLetter: !study.redLetter }) },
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
      ...GLASS_CHROMES.map((id): PaletteCommand => ({
        id: `glass-${id}`, label: `Glass: ${id[0].toUpperCase()}${id.slice(1)}`, group: "Appearance",
        icon: "layers", run: () => setGlassChrome(id),
      })),
      ...(perfAvailable ? [{ id: "perf", label: perfOn() ? "Stop printing render timing" : "Print render timing in the terminal", group: "Appearance", icon: "code" as const, keywords: ["debug", "performance", "fps", "lag", "frames", "profile"], run: () => setPerf(!perfOn()) }] : []),
      { id: "dev", label: study.devMode ? "Turn developer mode off" : "Turn developer mode on", group: "Appearance", icon: "code", keywords: ["debug", "art", "hero", "plates"], run: () => { study.set({ devMode: !study.devMode }); if (!study.devMode) study.go("settings"); } },
      ...(subRosa ? [] : SCHEMES).map((sc) => ({ id: `scheme-${sc.id}`, label: `Scheme: ${sc.label}`, group: "Appearance", icon: "contrast" as const, keywords: ["theme", sc.id === "vellum" ? "light mode" : "dark mode", sc.blurb], run: () => setScheme(sc.id) })),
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
      { id: "nb-new", label: "New notebook", group: "Notebooks", icon: "add", run: () => { study.go("notebooks"); window.dispatchEvent(new CustomEvent("biblelm:new-notebook")); } },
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
        setTimeout(() => window.dispatchEvent(new CustomEvent("biblelm:setting", { detail: label })), 120);
      },
    });
    // From the settings tree (src/features/settings/sections.ts), all but
    // the developer's art sheets, which show only in developer mode.
    const settings: PaletteCommand[] = SETTINGS.flatMap((c) =>
      c.groups.filter((g) => g.id !== "art").flatMap((g) => g.settings.map((x) => setting(x.label, [...(x.keywords ?? []), c.label.toLowerCase()]))),
    );
    const lab: PaletteCommand[] = ([["home", "Front page"], ["corpus", "Translations to train on"], ["train", "Training"], ["model", "Model portrait (Axon)"], ["generate", "Generate from the model"], ["inside", "Inside the model"], ["lessons", "Lessons"], ["retrieval", "Retrieval workshop"]] as const satisfies readonly (readonly [LabPlace, string])[]).map(([t, name]) => ({
      id: `lab-${t}`,
      label: `Lab: ${name}`,
      group: "Lab",
      icon: "brain" as const,
      keywords: t === "retrieval" ? ["search", "benchmark", "meaning", "topic", "compare", "recall"] : t === "model" ? ["axon", "showcase", "gpt", "checkpoint", "weights", "run"] : ["gpt", "model", "machine", "train"],
      run: () => { study.go("lab"); setTimeout(() => window.dispatchEvent(new CustomEvent("biblelm:lab-tab", { detail: t })), 60); },
    }));
    const layout: PaletteCommand[] = [
      { id: "back", label: "Back", group: "Navigate", icon: "chevron-left", shortcut: fmtShortcut(MOD_KEY, "["), run: history.back },
      { id: "forward", label: "Forward", group: "Navigate", icon: "chevron-right", shortcut: fmtShortcut(MOD_KEY, "]"), run: history.forward },
      { id: "sidebar", label: study.sidebarFolded ? "Unfold the sidebar" : "Fold the sidebar to icons", group: "Appearance", icon: "sidebar-left", shortcut: fmtShortcut(MOD_KEY, "\\"), keywords: ["collapse", "hide", "nav", "room"], run: () => study.set({ sidebarFolded: !study.sidebarFolded }) },
      { id: "compact", label: study.compact ? "Roomier spacing" : "Compact spacing", group: "Appearance", icon: "zoom-out", keywords: ["density", "small screen", "laptop", "margins", "tight"], run: () => study.set({ compact: !study.compact }) },
    ];
    const labToggle: PaletteCommand = { id: "lab-toggle", label: study.showLab ? "Hide the Lab from the sidebar" : "Show the Lab in the sidebar", group: "Lab", icon: "brain", keywords: ["machine", "gpt", "simpler", "study only"], run: () => study.set({ showLab: !study.showLab }) };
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
    curios.push({ id: "curio-hell", label: "The map of hell (Botticelli)", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "dante", "inferno", "circles", "atlas"], run: () => study.openAtlas("hell", "") });
    curios.push({ id: "curio-quiz", label: "Scripture or myth? A quiz", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "quiz", "myths", "apple", "lucifer", "flashcards"], run: () => study.openCabinet({ text: null, section: 0, shelf: "quiz" }) });
    curios.push({ id: "curio-numbers", label: "Gematria: the number of a name", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "isopsephy", "666", "616", "bible codes", "els"], run: () => study.openCabinet({ text: null, section: 0, shelf: "numbers" }) });
    curios.push({ id: "curio-lodge", label: "The lodge: degrees, officers and numbers", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "freemasonry", "masons", "scottish rite", "york rite", "33rd degree", "worshipful master", "tracing board"], run: () => study.openCabinet({ text: null, section: 0, shelf: "lodge" }) });
    curios.push({ id: "curio-bestiary", label: "The bestiary: the Goetia's 72 spirits", group: "Sub Rosa", icon: "incognito", keywords: ["sub rosa", "goetia", "seals", "demons", "testament of solomon"], run: () => study.openCabinet({ text: null, section: 0, shelf: "bestiary" }) });
    void openPalette;
    return [...nav, ...reading, ...settings, welcome, ...(study.showLab ? lab : []), labToggle, ...layout, ...translations, ...shelves, ...nbs, ...appearance, rose, ...(subRosa ? curios : [])];
  }, [study, setScheme, subRosa, setSubRosa, catalog, notebooks, setActive, openPalette, history]);
}
