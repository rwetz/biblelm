// The Doré plates (scripts/art/dore.mjs), the woodcuts and engravings of
// other masters (scripts/art/woodcuts.mjs: Dürer, Schnorr, Blake, the
// Nuremberg Chronicle, numbered from 1001) and the dithered heroes
// (scripts/art/heroes.mjs). A plate knows the passage it depicts, so the
// reader can set it beside that verse and every page can pick art that fits
// what the page is for (docs/ART.md).

import { now } from "./clock";
import { BOOKS, type Ref } from "./canon";

export interface PlateImage {
  file: string;
  width: number;
  height: number;
  /** Folder under public/art: "dore" when unset, "woodcuts" for the others. */
  dir?: string;
}

export interface Plate {
  n: number;
  id: string;
  title: string;
  alt?: string;
  refText: string;
  ref: Ref | null;
  section: "ot" | "deutero" | "nt";
  source: string;
  full: PlateImage;
  thumb: PlateImage;
  /** Set for every plate not by Doré. */
  artist?: string;
  year?: string;
  licence?: string;
  /** An evangelist's portrait: the Gospel it heads. */
  book?: string;
  /** Where the app uses a woodcut (woodcuts.mjs). */
  role?: string;
  /** Sub Rosa's (scripts/art/curios.mjs): shown only under the rose. */
  rose?: boolean;
}

export interface Hero {
  id: string;
  plate: string;
  title: string;
  file: string;
  /** Grayscale source, dithered live at the drawn size (src/art/dither.ts). */
  tone?: string;
  /** The engraving as printed (no levels or gamma), for partial dithering (src/art/painting.ts). */
  src?: string;
  algo?: "atkinson" | "bayer" | "blue";
  width: number;
  height: number;
  /** The Lab's literary plates: the poem it illustrates and where its weight sits. */
  work?: string;
  focusY?: number;
  /** Folder under public/art: "heroes" when unset. */
  dir?: string;
  /** Who made it, when not Doré (Sub Rosa's). */
  artist?: string;
  rose?: boolean;
}

const BASE = `${import.meta.env.BASE_URL}art`;
export const plateUrl = (img: PlateImage) => `${BASE}/${img.dir ?? "dore"}/${img.file}`;
/** Who a hero is after, for its caption. */
export const heroArtist = (h: Hero) => h.artist ?? "Gustave Doré";
/** Who made a plate, for its caption. */
export const plateCredit = (p: Plate) => (p.artist ? `${p.artist}, ${p.year}` : "Gustave Doré, 1866");
const json = <T,>(url: string): Promise<T[]> =>
  fetch(url)
    .then((r) => (r.ok ? (r.json() as Promise<T[]>) : []))
    .catch(() => []);
export const heroUrl = (h: Hero) => `${BASE}/${h.dir ?? "heroes"}/${h.tone ?? h.file}`;
/** The untouched engraving behind a hero, falling back to the levelled tone. */
export const heroSrcUrl = (h: Hero) => `${BASE}/${h.dir ?? "heroes"}/${h.src ?? h.tone ?? h.file}`;

let plates: Promise<Plate[]> | null = null;
let heroes: Promise<Hero[]> | null = null;

export function loadPlates(): Promise<Plate[]> {
  plates ??= Promise.all([json<Plate>(`${BASE}/dore/plates.json`), json<Plate>(`${BASE}/woodcuts/woodcuts.json`)]).then(([d, w]) => [...d, ...w]);
  return plates;
}

export function loadHeroes(): Promise<Hero[]> {
  heroes ??= fetch(`${BASE}/heroes/heroes.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Hero[]>) : []))
    .catch(() => []);
  return heroes;
}

let literary: Promise<Hero[]> | null = null;

/** The Lab's heroes (scripts/art/literary.mjs): Doré's Milton and Coleridge. */
export function loadLiterary(): Promise<Hero[]> {
  literary ??= fetch(`${BASE}/heroes/literary.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Hero[]>) : []))
    .catch(() => []);
  return literary;
}

// ── Sub Rosa (scripts/art/curios.mjs, docs/SUBROSA.md) ──────────────────
// Its own plates, heroes and paintings, fetched only once the mode is on and
// then mixed in with the rest (usePlates, useHeroes, usePaintings in Art.tsx).

let rosePlates: Promise<Plate[]> | null = null;
let roseHeroes: Promise<Hero[]> | null = null;
let rosePaintings: Promise<Painting[]> | null = null;
export const loadRosePlates = () => (rosePlates ??= json<Plate>(`${BASE}/curios/plates.json`));
export const loadRoseHeroes = () => (roseHeroes ??= json<Hero>(`${BASE}/curios/heroes.json`));
export const loadRosePaintings = () => (rosePaintings ??= json<Painting>(`${BASE}/curios/paintings.json`));

/** Under the rose, each page's plate (PAGE_PLATES, SIDEBAR_PLATES) gives way to one of these. */
export const ROSE_PLATES: Record<number, number> = {
  1001: 2010, // search: Dante lost in the dark wood
  1006: 2040, // topics: Schongauer's Anthony tormented by demons
  1004: 2045, // notebooks: Goya, the sleep of reason at a desk
  140: 2020, // the apocrypha: Asmodeus, Tobit's demon
  10: 2005, // translations: the Titans, Nimrod's tongue confounded
  128: 2002, // training: Charon herds the sinners
  1003: 2051, // the model: Lévi's Baphomet
  1009: 2001, // settings: abandon all hope
  93: 2007, // empty: the wood of the suicides
  1002: 2003, // no results: Minos
  1005: 2028, // empty notebook: Cerberus
  1007: 2006, // error: Lucifer
  205: 2009, // search sidebar: Calcabrina and Alichino
  225: 2046, // topics sidebar: Bruegel's Last Judgment
  157: 2021, // notebooks sidebar: Azazel
  1015: 2043, // lab sidebar: the beast with two horns like a lamb
  1010: 2050, // settings sidebar: Knight, Death and the Devil
  1011: 2061, // library: Khunrath's oratory and laboratory, the scholar at prayer among his books
  1013: 2064, // library sidebar: Khunrath's Emerald Tablet
};

/** A page's plate number, swapped for Sub Rosa's under the rose. */
export const pagePlate = (n: number, rose: boolean) => (rose ? (ROSE_PLATES[n] ?? n) : n);

/** Under the rose, the paintings that set a page's mood. */
export const ROSE_PAGE_PAINTINGS: Record<string, string> = {
  notebooks: "botticelli-map-of-hell", // the scholar's map of the whole of it
  topics: "garden-of-earthly-delights",
  gallery: "fall-of-the-rebel-angels",
  dark: "mouth-of-hell",
};

export const pagePainting = (key: keyof typeof PAGE_PAINTINGS, rose: boolean) => (rose ? ROSE_PAGE_PAINTINGS[key] : PAGE_PAINTINGS[key]);

/** Under the rose, Home's hero turns daily through Sub Rosa's own. */
export function roseHero(heroesList: Hero[], date = now()): Hero | undefined {
  const own = heroesList.filter((h) => h.rose);
  return own.length ? own[((localDay(date) % own.length) + own.length) % own.length] : undefined;
}

/** Which of a rotating set shows now: the same for every view, turning every `ms`. */
export function rotation(n: number, ms: number, now = Date.now()): number {
  return n ? Math.floor(now / ms) % n : 0;
}

/** The evangelist's portrait that heads a Gospel. */
export const evangelistFor = (all: Plate[], book: string) => all.find((p) => p.role === "Gospel head" && p.book === book);

export function platesInChapter(all: Plate[], book: string, chapter: number): Plate[] {
  return all.filter((p) => p.ref?.book === book && p.ref.chapter === chapter).sort((a, b) => (a.ref!.verse ?? 0) - (b.ref!.verse ?? 0));
}

export function plateById(all: Plate[], id: string | undefined): Plate | undefined {
  return id ? all.find((p) => p.id === id) : undefined;
}

/** The plates for a book, for a book's landing or a notebook cover picker. */
export function platesInBook(all: Plate[], book: string): Plate[] {
  return all.filter((p) => p.ref?.book === book);
}

/** Tier 2: the corner plate for each page (docs/ART.md, Placement). */
export const PAGE_PLATES: Record<string, number> = {
  search: 1001, // Schnorr, Jacob's Dream: searching between heaven and earth
  topics: 1006, // Dürer, St John before God and the Elders
  notebooks: 1004, // Dürer, St Jerome in His Study: the scholar translating
  apocrypha: 140, // Tobias and the Angel
  translations: 10, // The Confusion of Tongues
  training: 128, // Ezekiel Prophesying
  model: 1003, // Schnorr, Moses receives the tablets: the artifact you carry down
  settings: 1009, // The Nuremberg Chronicle's creation of the world
  empty: 93, // Elijah nourished by an angel
  noResults: 1002, // Schnorr, Abraham told to count the stars
  notebookEmpty: 1005, // Dürer, Jerome's lion asleep
  error: 1007, // Dürer, St Michael fighting the dragon
  library: 1011, // The evangelist Matthew writing, his angel at his shoulder
  cabinet: 2032, // Sub Rosa only: Le Breton's Byleth, the king who rides a pale horse to trumpets
};

/** The sidebar vignette on pages that already carry a corner plate, so the two never repeat. */
export const SIDEBAR_PLATES: Record<string, number> = {
  search: 205, // The Return of the Prodigal Son: "was lost, and is found"
  topics: 225, // The Apostles Preaching the Gospel
  notebooks: 157, // Baruch
  lab: 1015, // Merian, Ezekiel's vision: the wheels full of eyes, the living creatures
  settings: 1010, // The 1534 Luther Bible's title page, Cranach's workshop
  library: 1013, // The evangelist Luke writing
  cabinet: 2051, // Sub Rosa only: Lévi's Baphomet, the cabinet's best-known stranger
};

export const plateNumber =(all: Plate[], n: number) => all.find((p) => p.n === n);

/**
 * The local calendar date as a day number, so "today" turns over at the
 * reader's midnight, not UTC's (which is 7 pm in Chicago).
 */
export const localDay = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

/** Tier 1: which hero to show on Home, following the church year. */
export function seasonalHero(heroesList: Hero[], date = now()): Hero | undefined {
  const by = (plate: string) => heroesList.find((h) => h.plate === plate);
  const y = date.getFullYear();
  const easter = easterSunday(y);
  const day = localDay;
  const t = day(date);
  const christmas = day(new Date(y, 11, 25));
  const xmasDow = new Date(y, 11, 25).getDay();
  const advent = christmas - (xmasDow === 0 ? 28 : 21 + xmasDow); // fourth Sunday before Christmas
  const ashWednesday = day(easter) - 46;
  const pentecost = day(easter) + 49;
  const pick =
    t >= advent && t < christmas ? "dore-193" // The Annunciation
    : t >= christmas || t <= day(new Date(y, 0, 6)) ? "dore-194" // The Nativity
    : t >= ashWednesday && t < day(easter) ? "dore-196" // The Temptation of Jesus
    : t >= day(easter) && t < pentecost ? "dore-182" // The Resurrection
    : t >= pentecost && t < pentecost + 7 ? "dore-224" // The Descent of the Spirit
    : "dore-001"; // The Creation of Light
  return by(pick) ?? heroesList[0];
}

/** Anonymous Gregorian algorithm (Meeus/Jones/Butcher). */
export function easterSunday(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, dayOfMonth);
}

// ── Paintings (scripts/art/paintings.mjs) ───────────────────────────────

/** An oil painting or etching: Caravaggio, Rembrandt and their followers, John Martin. */
export interface Painting {
  id: string;
  title: string;
  artist: string;
  year: string;
  ref: Ref | null;
  /** For a painting tied to no single verse: what it shows. */
  about?: string;
  medium: string;
  place: string;
  /** In colour (kept as painted) or a print (tinted with the theme). */
  colour: boolean;
  /** Mean brightness 0..255: Caravaggio's are dark. */
  key: number;
  /** Share of the canvas that is near black, 0..1: how tenebrist it is. */
  dark?: number;
  /** Where its light falls, percent: the focus of every crop. */
  focusX: number;
  focusY: number;
  source: string;
  licence: string;
  full: PlateImage;
  thumb: PlateImage;
  rose?: boolean;
}

export const paintingUrl = (img: PlateImage) => `${BASE}/${img.dir ?? "paintings"}/${img.file}`;

let paintings: Promise<Painting[]> | null = null;

export function loadPaintings(): Promise<Painting[]> {
  paintings ??= fetch(`${BASE}/paintings/paintings.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Painting[]>) : []))
    .catch(() => []);
  return paintings;
}

export function paintingsInChapter(all: Painting[], book: string, chapter: number): Painting[] {
  return all.filter((p) => p.ref?.book === book && p.ref.chapter === chapter).sort((a, b) => (a.ref!.verse ?? 0) - (b.ref!.verse ?? 0));
}

/** Does a picture's passage include this verse? */
export function depicts(ref: Ref | null, book: string, chapter: number, verse: number): boolean {
  if (!ref || ref.book !== book || ref.chapter !== chapter) return false;
  return verse >= (ref.verse ?? 0) && verse <= (ref.verseEnd ?? ref.verse ?? 0);
}

/** A painting's credit line: "Caravaggio, 1601". */
export const paintingCredit = (p: Painting) => `${p.artist}, ${p.year}`;

/** Paintings that set a page's mood, by page (docs/ART.md, Paintings). */
export const PAGE_PAINTINGS: Record<string, string> = {
  notebooks: "jerome-writing", // the scholar translating at his desk
  topics: "seven-works-of-mercy", // Matthew 25 acted out in a Naples street
  gallery: "calling-of-matthew",
  dark: "denial-of-peter", // the empty and error states in Tenebrae
};

/** A stretch of one book, from a chapter and verse to a chapter and verse, both inclusive. */
export interface Passage {
  book: string;
  from: { chapter: number; verse: number };
  to: { chapter: number; verse: number };
}

/** Does this passage include the verse a picture shows? */
export function inPassage(ref: Ref | null, p: Passage): boolean {
  if (!ref || ref.book !== p.book) return false;
  const at = ref.chapter * 1000 + ref.verse;
  return at >= p.from.chapter * 1000 + p.from.verse && at <= p.to.chapter * 1000 + p.to.verse;
}

/**
 * The painting for a day. A painting of one of the day's readings comes
 * first (`readings`, the Daily Office's psalms and lessons), so the picture
 * is of what is read; on a day none is painted it follows the church year
 * like the Home hero: the Annunciation's dream in Advent, the Passion in
 * Lent, the risen Christ at Easter, Paul on the road at Pentecost. Within a
 * season it turns daily.
 */
export function paintingForDay(all: Painting[], date = now(), readings: readonly Passage[] = []): Painting | undefined {
  if (!all.length) return undefined;
  const y = date.getFullYear();
  const day = localDay;
  const t = day(date);
  // Under the rose (its paintings are loaded): no church year, one of its own each day.
  const rose = all.filter((p) => p.rose);
  if (rose.length) return rose[((t % rose.length) + rose.length) % rose.length];
  // In the order the Office reads them, so the first lesson's picture leads.
  const read = readings.flatMap((r) => all.filter((p) => inPassage(p.ref, r)));
  if (read.length) return read[0];
  const easter = day(easterSunday(y));
  const christmas = day(new Date(y, 11, 25));
  const xmasDow = new Date(y, 11, 25).getDay();
  const advent = christmas - (xmasDow === 0 ? 28 : 21 + xmasDow);
  const season =
    t >= advent && t < christmas ? ["dream-of-joseph"]
    : t >= christmas || t <= day(new Date(y, 0, 6)) ? ["simeon-in-the-temple", "dream-of-joseph"]
    : t === easter - 2 ? ["three-crosses", "entombment"] // Good Friday
    : t >= easter - 6 && t < easter ? ["taking-of-christ", "denial-of-peter", "christ-before-the-high-priest", "rembrandt-denial-of-peter", "entombment"] // Holy Week
    : t >= easter - 46 && t < easter ? ["sacrifice-of-isaac", "jeremiah-lamenting", "prodigal-son", "taking-of-christ", "seven-works-of-mercy"] // Lent
    : t >= easter && t < easter + 49 ? ["incredulity-of-thomas", "supper-at-emmaus", "raising-of-lazarus"]
    : t >= easter + 49 && t < easter + 56 ? ["conversion-of-paul"]
    : all.map((p) => p.id);
  const pool = season.map((id) => all.find((p) => p.id === id)).filter((p): p is Painting => !!p);
  const list = pool.length ? pool : all;
  return list[((t % list.length) + list.length) % list.length];
}

const BOOK_ORDER = new Map(BOOKS.map((b, i) => [b.osis, i]));

/** Sort pictures by the passage they show, in canonical order; unplaced last. */
export function byBibleOrder<T extends { ref: Ref | null }>(a: T, b: T): number {
  const x = a.ref, y = b.ref;
  if (!x || !y) return x ? -1 : y ? 1 : 0;
  return (BOOK_ORDER.get(x.book) ?? 999) - (BOOK_ORDER.get(y.book) ?? 999) || x.chapter - y.chapter || (x.verse ?? 0) - (y.verse ?? 0);
}
