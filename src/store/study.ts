// Study preferences and place: where you are reading, which translations and
// shelves are on, how much art to show. Persisted in localStorage; notebooks
// (your own words) live in store/notebooks.ts and are saved through Rust.

import { create } from "zustand";
import type { StudySheetSeed } from "@/features/notebooks/studySheet";
import { CATHOLIC_SHELVES, setReading, SHELVES, shownRef, type Ref, type Shelf } from "@/lib/canon";
import type { SaverMode } from "@/lib/power";
import { DEFAULT_PLACES, type GlassBehind, type GlassPlaces, type GlassSetup, type GlassSize } from "@/app/glass";
import { setPretend } from "@/lib/clock";
import { answer, type Question, type QuizCards } from "@/lib/quiz";
import type { SymbolFamily } from "@/lib/symbols";

export type Page = "home" | "read" | "search" | "topics" | "atlas" | "gallery" | "daily" | "notebooks" | "lab" | "settings" | "cabinet" | "library";
/** A picture opened to look at: a painting or a Doré plate, by id. */
export type LookTarget = { kind: "painting" | "plate"; id: string };
export type Illustrations = "full" | "margins" | "off";
export const READING_FACES = [
  { id: "garamond", label: "EB Garamond" },
  { id: "crimson", label: "Crimson Pro" },
  { id: "source-serif", label: "Source Serif 4" },
  { id: "fell", label: "Fell English" },
  { id: "gothic", label: "Gothic" },
] as const;
export type BookEnd = "finis" | "taper";
export type NotesAt = "margin" | "foot";
export type ReadingFace = (typeof READING_FACES)[number]["id"];


interface StudyState {
  page: Page;
  translation: string;
  /** Extra translations shown side by side in the reader. */
  parallel: string[];
  shelves: Shelf[];
  illustrations: Illustrations;
  face: ReadingFace;
  textSize: number;
  columns: boolean;
  /** In two columns, the cross references in a column between them, as a reference Bible prints them. */
  refsColumn: boolean;
  /** How a book's last chapter closes: the cross and Finis, or its last verses narrowing to a point. */
  bookEnd: BookEnd;
  /** Where your notes show in the chapter: beside their verses in the margin, or gathered at its foot. */
  notesAt: NotesAt;
  /** Words of Christ in red, where the translation marks them. */
  redLetter: boolean;
  /** In the reader, a rubric pilcrow where the subject turns most sharply, found by meaning (src/lib/turns.ts). */
  turns: boolean;
  /** The hand-drawn dithered ornaments (headpieces, page marks, the sidebar's). */
  ornaments: boolean;
  /** Dress the app for the holy days: Christmas, Easter, All Hallows' Eve and the rest (src/art/Flair.tsx). */
  flair: boolean;
  /** Tighter margins and spacing, for a small screen or a preference for more on it. */
  compact: boolean;
  /** Folded to its icons by choice (it also folds on a narrow window). */
  sidebarFolded: boolean;
  /** Save the battery: the art holds still and glass loses its blur. Auto: on battery power. */
  saver: SaverMode;
  /** The Lab in the sidebar and the palette; off gives a study-only app and a shorter nav. */
  showLab: boolean;
  /** Your name, for the title page of a printed notebook. Empty: not given. */
  name: string;
  /** Whether the first-start welcome (which asks the name) has been seen. */
  welcomed: boolean;
  location: Ref;
  /** Sub Rosa: the curiosities mode, its own theme and every shelf (src/app/subrosa.ts). */
  subRosa: boolean;
  /** What Sub Rosa changed, to put back when it ends: the shelves and the scheme. */
  beforeSubRosa: BeforeSubRosa | null;
  /** Where you are in the Sub Rosa library: a text (by id) and its section, or the cabinet's shelves. */
  cabinet: CabinetPlace;
  /** Sub Rosa's quiz, "Scripture or myth?": a scheduler card per question answered (src/lib/quiz.ts). */
  quiz: QuizCards;
  /** Developer mode: preview any hero or plate to hunt for art bugs (Settings). */
  devMode: boolean;
  /** Developer override for the Home hero (a hero id), else the church year picks. */
  devHero: string | null;
  /** Developer override for the sidebar vignette (a plate number). */
  devPlate: number | null;
  /** Developer mode's pretend date (yyyy-mm-dd), for everything fixed by the day (src/lib/clock.ts). */
  devDate: string | null;
  /** Developer mode's pinned spirit of the day, 1 to 72. */
  devSpirit: number | null;
  /** Developer mode: outline every box on the page, to find layout bugs. */
  devOutlines: boolean;
  /** Place by place: glass or not, and which effect (src/app/glass.ts). */
  glassPlaces: GlassPlaces;
  /** Tinted glass's colour, or null for the page's own. */
  glassTintColor: string | null;
  /** When your own picture behind the glass last changed (it is kept apart, under biblelm:glass-image). */
  glassImageAt: number;
  /** Rib and block size for reeded glass and glass block. */
  glassSize: GlassSize;
  /** What window glass is glass over. */
  glassBehind: GlassBehind;
  /** Glass setups you saved under a name (Settings, Glass). */
  glassSetups: GlassSetup[];
  /** The verse the verse panel is open on, and the anchor of a shift-click. */
  selected: Ref | null;
  /** Verse numbers picked in the selected verse's chapter (ctrl and shift click); one when a single verse is open. */
  selection: number[];
  studySheet: StudySheetSeed | null;
  openStudySheet: (seed?: StudySheetSeed) => void;
  passageQuestionRequested: boolean;
  history: Ref[];
  /** Reading with the Hebrew and Greek under each verse. */
  interlinear: boolean;
  /** The picture open in Look (full window), or none. */
  look: LookTarget | null;
  /** Hand-offs between pages (not persisted). */
  topic: string | null;
  /** A person or place to open in the Atlas. */
  /** What the Atlas opens on: a place, a person, or (under the rose) the map of hell. */
  atlas: { kind: "place" | "person" | "hell"; id: string } | null;
  walk: Ref | null;
  /** A struggle to open in Topics, Studies (src/lib/studies.ts). */
  studies: string | null;
  query: string;

  go: (page: Page) => void;
  read: (ref: Ref, opts?: { select?: boolean }) => void;
  select: (ref: Ref | null) => void;
  /** Click on a verse as in a file list: alone, ctrl toggles it, shift takes the run from the anchor, ctrl+shift adds that run. */
  pick: (ref: Ref, how: { ctrl: boolean; shift: boolean }) => void;
  openTopic: (name: string) => void;
  openWalk: (ref: Ref) => void;
  openStudies: (id?: string) => void;
  searchFor: (q: string) => void;
  openLook: (t: LookTarget | null) => void;
  openAtlas: (kind: "place" | "person" | "hell", id: string) => void;
  /** Open the cabinet, at a library text and section, or at its shelves (text null). */
  openCabinet: (place: CabinetPlace) => void;
  /** Record an answer to a quiz question: wrong brings it back soon, right later. */
  answerQuiz: (q: Question, right: boolean) => void;
  /** Go under the rose (every shelf comes on, silently) or come back out (the shelves you had). */
  setSubRosa: (on: boolean, theme?: { themeId: string; mode: string }) => BeforeSubRosa | null;
  set: (patch: Partial<Pick<StudyState, "translation" | "parallel" | "shelves" | "illustrations" | "face" | "textSize" | "columns" | "refsColumn" | "bookEnd" | "notesAt" | "redLetter" | "turns" | "ornaments" | "flair" | "compact" | "sidebarFolded" | "saver" | "showLab" | "name" | "welcomed" | "interlinear" | "devMode" | "devHero" | "devPlate" | "devDate" | "devSpirit" | "devOutlines" | "quiz" | "glassPlaces" | "glassTintColor" | "glassImageAt" | "glassSize" | "glassBehind" | "glassSetups">>) => void;
}

export type CabinetShelf = "room" | "library" | "dossiers" | "symbols" | "lodge" | "bestiary" | "numbers" | "quiz" | "beside";

export interface CabinetPlace {
  /** A library text open in the reader (by id), at its section; or null for the shelves. */
  text: string | null;
  section: number;
  /** The shelf showing, and a dossier or symbol open on it (src/lib/dossiers.ts). */
  shelf?: CabinetShelf;
  curio?: string | null;
  /** A Goetia spirit open in the bestiary, by number (src/lib/bestiary.ts). */
  spirit?: number | null;
  /** The symbols shown, by family (src/lib/symbols.ts); all when unset. */
  family?: SymbolFamily | null;
}

export interface BeforeSubRosa {
  shelves: Shelf[];
  themeId: string;
  mode: string;
}

/** Every shelf, in canon order: what Sub Rosa reads from. */
export const ALL_SHELVES: Shelf[] = SHELVES.map((s) => s.id);

/** What the defaults were before the Catholic canon (2.6): settings saved without a choice keep them. */
const BEFORE_CATHOLIC = { translation: "kjv", shelves: ["protestant"] as Shelf[] };

const KEY = "biblelm:study";
/** Set once two columns have been turned on for settings saved before they were the default. */
const COLUMNS_ONCE = "biblelm:columns-default";
/**
 * A new reader opens a Catholic Bible: the 73 books, in the World English
 * Bible. It is the one translation here with all of them, the longer Esther
 * and Daniel included, whose verse numbers are the ones cross references,
 * topics and search by meaning use; the Douay-Rheims numbers the Psalms,
 * Tobit, Judith and Sirach differently.
 */
const DEFAULTS = {
  page: "home" as Page,
  translation: "web",
  parallel: [] as string[],
  shelves: [...CATHOLIC_SHELVES] as Shelf[],
  illustrations: "full" as Illustrations,
  face: "garamond" as ReadingFace,
  textSize: 18,
  columns: true,
  refsColumn: true,
  bookEnd: "finis" as BookEnd,
  notesAt: "margin" as NotesAt,
  redLetter: true,
  turns: false,
  ornaments: true,
  flair: true,
  compact: false,
  sidebarFolded: false,
  saver: "auto" as SaverMode,
  showLab: true,
  name: "",
  welcomed: false,
  interlinear: false,
  location: { book: "John", chapter: 1, verse: 0 } as Ref,
  history: [] as Ref[],
  subRosa: false,
  beforeSubRosa: null as BeforeSubRosa | null,
  cabinet: { text: null, section: 0 } as CabinetPlace,
  quiz: {} as QuizCards,
  devMode: false,
  devHero: null as string | null,
  devPlate: null as number | null,
  devDate: null as string | null,
  devSpirit: null as number | null,
  devOutlines: false,
  glassPlaces: DEFAULT_PLACES as GlassPlaces,
  glassTintColor: null as string | null,
  glassImageAt: 0,
  glassSize: "medium" as GlassSize,
  glassBehind: "painting" as GlassBehind,
  glassSetups: [] as GlassSetup[],
};

/**
 * Glass is the package's window glass now (Nexis design 0.7, RULES R6.17), kept
 * by its ThemeProvider under `biblelm:glass-chrome`. BibleLM's own glass
 * (coverage, style, colour, opacity) carries over once: on with any coverage
 * becomes window glass in the same style, custom becomes tinted. Runs before
 * the ThemeProvider reads the key, since this module loads first.
 */
function migrateGlass(saved: { glassScope?: string; glassStyle?: string }) {
  const style = saved.glassStyle === "custom" ? "tinted" : saved.glassStyle;
  const chrome = saved.glassScope === "off" ? "off" : ["clear", "regular", "frosted", "tinted"].includes(style ?? "") ? style! : "regular";
  localStorage.setItem("biblelm:glass-chrome", chrome);
}

function load(): typeof DEFAULTS {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : {};
    const { glassScope: _scope, glassStyle: _style, glassColor: _color, glassOpacity: _opacity, ...rest } = saved;
    // Two columns became the default (2026-12); turn them on once for
    // settings saved before, then leave the choice to the reader.
    if (raw && !localStorage.getItem(COLUMNS_ONCE)) rest.columns = true;
    localStorage.setItem(COLUMNS_ONCE, "1");
    if (_scope !== undefined) {
      migrateGlass(saved);
      // Once: drop the old fields so a later launch doesn't migrate again.
      localStorage.setItem(KEY, JSON.stringify(rest));
    }
    return {
      ...DEFAULTS,
      ...(raw && BEFORE_CATHOLIC),
      ...rest,
      glassPlaces: { ...DEFAULT_PLACES, ...(rest.glassPlaces ?? {}) },
      glassSetups: Array.isArray(rest.glassSetups) ? rest.glassSetups.filter((x: unknown) => !!x && typeof (x as GlassSetup).name === "string") : [],
      page: "home",
    };
  } catch {
    return DEFAULTS;
  }
}

function save(s: StudyState) {
  try {
    const { translation, parallel, shelves, illustrations, face, textSize, columns, refsColumn, bookEnd, notesAt, redLetter, turns, ornaments, flair, compact, sidebarFolded, saver, showLab, name, welcomed, interlinear, location, history, subRosa, beforeSubRosa, cabinet, quiz, devMode, devHero, devPlate, devDate, devSpirit, devOutlines, glassPlaces, glassTintColor, glassImageAt, glassSize, glassBehind, glassSetups } = s;
    localStorage.setItem(KEY, JSON.stringify({ translation, parallel, shelves, illustrations, face, textSize, columns, refsColumn, bookEnd, notesAt, redLetter, turns, ornaments, flair, compact, sidebarFolded, saver, showLab, name, welcomed, interlinear, location, history, subRosa, beforeSubRosa, cabinet, quiz, devMode, devHero, devPlate, devDate, devSpirit, devOutlines, glassPlaces, glassTintColor, glassImageAt, glassSize, glassBehind, glassSetups }));
  } catch {
    // Storage blocked: preferences just won't persist.
  }
}

export const useStudy = create<StudyState>((set, get) => ({
  ...load(),
  selected: null,
  selection: [],
  studySheet: null,
  openStudySheet: (seed) => set({ page: "notebooks", studySheet: seed ?? { translation: get().translation, ref: get().location } }),
  passageQuestionRequested: false,
  look: null,
  atlas: null,
  topic: null,
  walk: null,
  studies: null,
  query: "",
  go: (page) => set({ page, ...(page === "notebooks" && { studySheet: null }) }),
  openTopic: (topic) => set({ page: "topics", topic, walk: null, studies: null }),
  openWalk: (walk) => set({ page: "topics", walk, topic: null, studies: null }),
  openStudies: (id) => set({ page: "topics", studies: id ?? "", walk: null, topic: null }),
  searchFor: (query) => set({ page: "search", query }),
  openLook: (look) => set({ look }),
  openAtlas: (kind, id) => set({ page: "atlas", atlas: { kind, id } }),
  answerQuiz: (q, right) => {
    set({ quiz: answer(get().quiz, q, right) });
    save(get());
  },
  openCabinet: (cabinet) => {
    set({ page: "cabinet", cabinet });
    save(get());
  },
  read: (at, opts) => {
    const ref = shownRef(at);
    const chapter = { book: ref.book, chapter: ref.chapter, verse: 0 };
    const history = [chapter, ...get().history.filter((h) => h.book !== ref.book || h.chapter !== ref.chapter)].slice(0, 12);
    const pick = opts?.select && ref.verse;
    // The verse panel belongs to its chapter: turning to another closes it.
    const prev = get().selected;
    const keep = prev && prev.book === ref.book && prev.chapter === ref.chapter;
    set({
      page: "read",
      location: ref,
      history,
      selected: pick ? ref : keep ? prev : null,
      selection: pick ? [ref.verse] : keep ? get().selection : [],
    });
    save(get());
  },
  select: (selected) => set({ selected, selection: selected?.verse ? [selected.verse] : [] }),
  pick: (ref, { ctrl, shift }) => {
    const { selected, selection } = get();
    const v = ref.verse;
    if (!selected || selected.book !== ref.book || selected.chapter !== ref.chapter || (!ctrl && !shift)) return get().select(ref);
    if (shift) {
      // The anchor stays where it was, as in a file list.
      const [lo, hi] = [Math.min(selected.verse, v), Math.max(selected.verse, v)];
      const run = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
      return set({ selection: [...new Set([...(ctrl ? selection : []), ...run])].sort((a, b) => a - b) });
    }
    const next = selection.includes(v) ? selection.filter((x) => x !== v) : [...selection, v].sort((a, b) => a - b);
    if (!next.length) return set({ selected: null, selection: [] });
    set({ selected: { ...ref, verseEnd: undefined }, selection: next });
  },
  setSubRosa: (on, theme) => {
    const { subRosa, shelves, beforeSubRosa } = get();
    if (on === subRosa) return null;
    if (on) {
      const before = { shelves, themeId: theme?.themeId ?? "", mode: theme?.mode ?? "" };
      set({ subRosa: true, beforeSubRosa: before, shelves: ALL_SHELVES });
      save(get());
      return before;
    }
    set({ subRosa: false, beforeSubRosa: null, shelves: beforeSubRosa?.shelves ?? shelves });
    save(get());
    return beforeSubRosa;
  },
  set: (patch) => {
    set(patch);
    save(get());
  },
}));

export const shelfSet = (shelves: Shelf[]) => new Set<Shelf>(shelves);

// The pretend date and pinned spirit hold only while developer mode is on.
// Set before React renders the change, so every page reads the new day.
const syncClock = (s: StudyState) => setPretend(s.devMode ? s.devDate : null, s.devMode ? s.devSpirit : null);
// Likewise which form of Esther and Daniel is read, and so what they are called.
const syncReading = (s: StudyState) => setReading(s.translation, s.shelves);
syncReading(useStudy.getState());
useStudy.subscribe(syncReading);
syncClock(useStudy.getState());
useStudy.subscribe(syncClock);
