// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Comparative versioning: the task at hand, in two versions side by side,
// the preferred one marked and why. The page is reset for each task, so it
// only ever shows the current pairs; earlier rounds live in git (the glass
// round is commit 2a2a484, heavy chapters e91124a, the crosses 04b2031, the printed Bible 5c1b710, the machine round 66a0211). The versions are the real components, so the one
// chosen goes into the app as it is here.

import { cn, Icon, Segmented } from "@nexis/design";
import { CLASSIC, SCHEMES, useScheme } from "@/app/scheme";
import { CodesPages, CodesScrub, SideContents, SideGroups, ZipfStair, ZipfTwo } from "./LabRound";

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

const ROUND = "The Lab's lessons, and the sidebar";

/** Each pair: what it is, where it goes, both versions and why the chosen one. */
const PAIRS: { title: string; where: string; a: Version; b: Version; pick: Pick; why: string; stack?: boolean }[] = [
  {
    title: "The Bible codes, honestly",
    where: "Lab, the Bible codes room",
    a: { name: "facing pages", note: "Run on opening, so the room is never empty. Pick a word from the chips or type one, slide how far apart the letters may be. Genesis and Moby-Dick as two pages, each with its word standing in a column and its count against chance as two bars.", render: () => <CodesPages /> },
    b: { name: "skip by skip", note: "Where the word turns up at every band of skips in both texts, under the line chance draws. Pick a bar to see that band's letters. It shows the look-elsewhere effect itself: hits everywhere chance puts them.", render: () => <CodesScrub /> },
    pick: "a",
    why: "A answers the room's question at a glance, with the classic picture of a word down a column, and the bars make the point without reading a number. B is the stronger argument but asks more of the reader; its histogram could sit under A as a second step.",
    stack: true,
  },
  {
    title: "Zipf's law",
    where: "Lab, the Zipf's law room",
    a: { name: "two texts, one law", note: "The KJV and Moby-Dick on one plot under Zipf's ideal line, as the lede already promises. Point at any dot to see its word, its place and how often it is used; each text's commonest words and slope beside it.", render: () => <ZipfTwo /> },
    b: { name: "the law as type", note: "The thirty commonest words set as large as they are used, so the fall is felt before it is plotted, and a box to find any word's place on the line (love, by default).", render: () => <ZipfStair /> },
    pick: "b",
    why: "B makes the law something you see in words, which is what this app is about, and the find box turns a chart into a question you ask. A is the better science figure; its second text could join B's small plot.",
    stack: true,
  },
  {
    title: "The sidebar",
    where: "The app's navigation",
    a: { name: "named groups", note: "The kit's sidebar as it is, the pages in named groups (Scripture, Study, Shelves, Machine), Home alone at the top and Settings pinned to the foot.", render: () => <SideGroups /> },
    b: { name: "a book's contents", note: "The pages as a book's contents: four parts with rubric numerals, each page in Garamond with its gloss on hover, no icons. The Lab and Settings sit at the foot as tools, apart from the reading.", render: () => <SideContents /> },
    pick: "b",
    why: "B reads as part of the book, as the Lab's room dock and Settings' chapters already do, and it puts the tools apart from the reading. A is the safe fix: grouped and labelled, but still a software sidebar. B needs a folded form (the numerals alone) for a narrow window.",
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
              {ROUND}: the two lesson rooms rebuilt so they open on something, and the sidebar restructured. Every count is the real text, the KJV and Moby-Dick; the chosen version is ringed and starred.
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
