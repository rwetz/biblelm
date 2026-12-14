// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Comparative versioning: the task at hand, in two versions side by side,
// the preferred one marked and why. The page is reset for each task, so it
// only ever shows the current pairs; earlier rounds live in git (the glass
// round is commit 2a2a484, heavy chapters e91124a, the crosses 04b2031, the printed Bible 5c1b710). The versions are the real components, so the one
// chosen goes into the app as it is here.

import { cn, Icon, Segmented } from "@nexis/design";
import { CLASSIC, SCHEMES, useScheme } from "@/app/scheme";
import { BookChord, FinderBench, FinderStations, MeaningCloud, MeaningMap, WebRing } from "@/features/lab/machine/Rooms";
import { HomeConstellation, HomeRing, KinList, KinRadial, LabCards, LabHero, PaletteList, PalettePreview, PlateBarcode, PlateEncoder, SearchPlaces, SearchRibbon, ThemeColumns, ThemeMap, ThreadArch, ThreadStones, TurnsGutter, TurnsTrace, WakingGrid, WakingLattice } from "./MachineRound";

// ── the page's frame ─────────────────────────────────────────────────────────

type Pick = "a" | "b";
interface Version {
  name: string;
  /** What it is, in a line. */
  note: string;
  render: () => React.ReactNode;
}

function Pair({ n, title, where, a, b, pick, why, stack = false }: { n: number; title: string; where: string; a: Version; b: Version; pick: Pick; why: string; stack?: boolean }) {
  return (
    <section id={`c${n}`} className="scroll-mt-6 space-y-4">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-garamond text-sm tracking-wide text-muted-foreground">{n}</span>
        <h2 className="font-garamond text-3xl">{title}</h2>
        <span className="font-garamond italic text-muted-foreground">{where}</span>
      </header>
      <div className={cn("grid gap-6", !stack && "xl:grid-cols-2")}>
        {(["a", "b"] as const).map((k) => {
          const v = k === "a" ? a : b;
          const chosen = k === pick;
          return (
            <figure key={k} className={cn("min-w-0 space-y-3 rounded-3xl p-3 ring-1", chosen ? "ring-brand/60" : "ring-border")}>
              <figcaption className="flex items-center gap-3 px-1">
                <span className="font-blackletter text-2xl">{k.toUpperCase()}</span>
                <code className="text-ui">{v.name}</code>
                {chosen && (
                  <span className="ml-auto flex items-center gap-1.5 text-ui font-medium text-brand">
                    <Icon name="star" size="sm" /> Chosen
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

// ── the page ─────────────────────────────────────────────────────────────────

const ROUND = "The machine, everywhere";

/** Each pair: what it is, where it goes, both versions and why the chosen one. The three big pages come last. */
const PAIRS: { title: string; where: string; a: Version; b: Version; pick: Pick; why: string; stack?: boolean }[] = [
  {
    title: "The day's verse among its kin",
    where: "Home, under the search",
    a: { name: "constellation", note: "The verse of the day close up in the space of meaning, its nearest verses lit and joined to it, turning slowly. Dithered like every hero, so it reads as a plate, not a chart.", render: () => <HomeConstellation /> },
    b: { name: "ring of references", note: "The verse in the middle, its eight nearest round it by reference, clearer the nearer. Hover a reference to read it.", render: () => <HomeRing /> },
    pick: "a",
    why: "Home is where the app shows what it is, and A shows it: the verse sits among real neighbours you can see. B says the same thing as a list bent into a circle.",
  },
  {
    title: "Where the results fall",
    where: "Search, over the results by meaning",
    a: { name: "canon ribbon", note: "A band across the whole Bible, darker where the results gather, the divisions named under it. One glance says whether the answer is in the Psalms or Paul.", render: () => <SearchRibbon /> },
    b: { name: "a place for each", note: "Beside every result, a small chart of the space of meaning and a ring where that verse lies.", render: () => <SearchPlaces /> },
    pick: "a",
    why: "The ribbon answers a question a reader actually asks (where in the Bible is this?) and costs one line. B's thumbnails are pretty but say little about any one verse.",
  },
  {
    title: "Near in meaning",
    where: "The verse panel",
    a: { name: "radial", note: "The verse in the middle, its kin on spokes, further out as they are less alike. Point to read.", render: () => <KinRadial /> },
    b: { name: "clarity list", note: "Six verses set in full, each a little fainter than the one before: rank as clarity, never a score.", render: () => <KinList /> },
    pick: "b",
    why: "The panel is narrow and for reading; B gives the words themselves, which is the point of a verse panel. A makes you hover to read each one.",
  },
  {
    title: "Where the subject turns",
    where: "Read, in the gutter (a setting, off by default)",
    a: { name: "gutter bars", note: "A bar beside each verse, darker as it moves away from the verse before in meaning; the three sharpest turns get a rubric pilcrow, as an old printer marked a new paragraph.", render: () => <TurnsGutter /> },
    b: { name: "seismograph", note: "One line down the margin that swings out where the subject turns, the three sharpest dotted.", render: () => <TurnsTrace /> },
    pick: "a",
    why: "A pilcrow is a mark readers already know, and the bars sit quietly beside the text. The trace is striking but pulls the eye off the words.",
  },
  {
    title: "The thread between the readings",
    where: "Daily, under the day's readings",
    a: { name: "stepping stones", note: "From the first lesson to the Gospel by verses near in meaning, set down the page, each read in full.", render: () => <ThreadStones /> },
    b: { name: "arch", note: "The same walk as an arch across the page, the stones named on it, the one pointed at read below.", render: () => <ThreadArch /> },
    pick: "a",
    why: "Daily is read top to bottom, and the stones can be read without pointing at anything. The arch is the better picture and is kept for the Lab's bench.",
  },
  {
    title: "What your notes keep returning to",
    where: "Notebooks (sample notes here)",
    a: { name: "theme columns", note: "Your noted verses gathered into three themes by meaning, each named by the topic its verses share most.", render: () => <ThemeColumns /> },
    b: { name: "theme map", note: "The same themes ringed on the chart of meaning, the notes as rubric dots.", render: () => <ThemeMap /> },
    pick: "a",
    why: "Columns read as a table of contents for your own study. The map is more beautiful, so B appears when a notebook is opened in the Lab.",
  },
  {
    title: "Verses like what you typed",
    where: "The command palette",
    a: { name: "a group", note: "Under the commands, verses like what you typed, set fainter as they go.", render: () => <PaletteList /> },
    b: { name: "preview pane", note: "References on the left; on the right the first in full, and how your words were read as a pattern.", render: () => <PalettePreview /> },
    pick: "a",
    why: "The palette is for getting somewhere fast; a group under the commands adds nothing to learn. B's pane slows the palette down to show off.",
  },
  {
    title: "The finder waking",
    where: "Settings, Machine help, Search by meaning",
    a: { name: "384 squares", note: "While it loads the squares fill in; once ready they show John 1:1 as it is read. A real vector, not decoration.", render: () => <WakingGrid /> },
    b: { name: "lattice", note: "Twelve rings of nodes, a pulse climbing them while it loads, turning slowly once ready.", render: () => <WakingLattice /> },
    pick: "a",
    why: "A turns a loading state into a small lesson in what the finder makes. B is cosmetic, and the 3D belongs on the big pages.",
  },
  {
    title: "The plate at the head of Machine help",
    where: "Settings, the chapter head",
    a: { name: "engraved tablets", note: "Twelve tablets in a stack, the pieces of a sentence under them, lit and dithered as a plate.", render: () => <PlateEncoder /> },
    b: { name: "a verse as numbers", note: "John 1:1 engraved as its 384 numbers, with the verse under it.", render: () => <PlateBarcode /> },
    pick: "a",
    why: "A is a picture and sits with the other chapters' engraved plates; B duplicates the finder's own row just below it.",
  },
  {
    title: "The Lab's front page",
    where: "The Lab",
    a: { name: "room cards", note: "Each room a card with a live drawing of its own data: Zipf's curve, a code grid, the space of meaning, ranked bars.", render: () => <LabCards /> },
    b: { name: "the space as hero", note: "The space of meaning, turning, as the front page's plate, the title over its foot.", render: () => <LabHero /> },
    pick: "b",
    why: "The Lab felt thinner than it is; B opens on the thing itself, every verse of the Bible in one drawing, and makes the machine the subject. The cards go below it.",
  },
  {
    title: "The space of meaning",
    where: "A new Lab room",
    a: { name: "the cloud", note: "Every verse of the 66 books as a point in three dimensions, placed by meaning, dithered and turning. Search lights the verses found and draws lines from where your words land; click any point to read it and walk to its kin. A part of the Bible can be lit.", render: () => <MeaningCloud /> },
    b: { name: "the chart", note: "The same space flat, as an engraved density map, the larger books named where their verses gather; search and click as in A.", render: () => <MeaningMap /> },
    pick: "a",
    why: "Turning it is what makes it legible: clusters that overlap flat come apart in depth. B is the fallback where the computer cannot draw 3D.",
    stack: true,
  },
  {
    title: "The web of Scripture",
    where: "A new Lab room (Topics keeps its flat arcs)",
    a: { name: "the ring", note: "The 1,189 chapters in a ring, the 1,800 strongest reader-voted links arching over it, higher as they reach further. Point at the ring to light a book's references.", render: () => <WebRing /> },
    b: { name: "the chord", note: "The 66 books round a circle, a ribbon between each pair as wide as the references joining them.", render: () => <BookChord /> },
    pick: "a",
    why: "The ring keeps chapters, so Isaiah's arches into the Gospels show where, not just that. Topics' links are already a flat arc chart; B is too near it.",
    stack: true,
  },
  {
    title: "How a sentence becomes a place",
    where: "A new Lab room, after Retrieval",
    a: { name: "stations", note: "Your sentence taken through the finder: cut into word pieces, read into 384 numbers, placed among the verses, and the nearest found. Every station is the real thing.", render: () => <FinderStations /> },
    b: { name: "the bench", note: "Two sentences side by side, each read into numbers; how alike they are as a filled band, and the verses that walk from one to the other.", render: () => <FinderBench /> },
    pick: "a",
    why: "A answers what the Axon room used to: what is the machine doing? B is a good toy and becomes the room's last station.",
    stack: true,
  },
];

export function ComparePage() {
  const [scheme, setScheme] = useScheme();
  const pairs = PAIRS.map((p, i) => ({ title: p.title, el: <Pair key={p.title} n={i + 1} {...p} /> }));
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-[110rem] space-y-16 px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="font-blackletter text-6xl">Comparative versioning</h1>
            <p className="max-w-3xl font-garamond text-xl leading-snug text-muted-foreground">
              {ROUND}: the space of meaning search already uses, drawn in every part of the app, and three new rooms for the Lab. Every verse shown is real and every drawing is the real data; nearness is drawn, never printed. Ten smaller pieces, then the three big pages; the chosen version is ringed and starred.
            </p>
          </div>
          <Segmented label="Scheme" size="sm" value={scheme} onChange={setScheme} segments={SCHEMES.filter((s) => CLASSIC.includes(s.id)).map((s) => ({ id: s.id, label: s.label }))} />
        </header>
        {pairs.length > 1 && (
          <nav aria-label="Components" className="flex flex-wrap gap-x-5 gap-y-1 font-garamond text-lg">
            {pairs.map((p, i) => (
              <a key={p.title} href={`#c${i + 1}`} className="text-muted-foreground hover:text-foreground">
                {i + 1}. {p.title}
              </a>
            ))}
          </nav>
        )}
        {pairs.map((p) => p.el)}
      </div>
    </div>
  );
}
