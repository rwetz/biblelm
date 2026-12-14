// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Comparative versioning: the task at hand, in two versions side by side,
// the preferred one marked and why. The page is reset for each task, so it
// only ever shows the current pairs; earlier rounds live in git (the glass
// round is commit 2a2a484, heavy chapters e91124a, the crosses 04b2031). The versions are the real components, so the one
// chosen goes into the app as it is here.

import { cn, Icon, Segmented } from "@nexis/design";
import { CLASSIC, SCHEMES, useScheme } from "@/app/scheme";
import { BookSetting, Catchword, CentreRefs, ChapterTurn, Initial, Marginalia, ShelfCrosses, Tailpiece } from "./PrintedBible";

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
            <figure key={k} className={cn("space-y-3 rounded-3xl p-3 ring-1", chosen ? "ring-brand/60" : "ring-border")}>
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

const ROUND = "The printed Bible";

/** Each pair: what it is, where it goes, both versions and why the chosen one. */
const PAIRS: { title: string; where: string; a: Version; b: Version; pick: Pick; why: string }[] = [
  {
    title: "Centre-column references",
    where: "Read, two columns: the cross references beside their verses",
    a: { name: "centre column", note: "A narrow column between the two of text, ruled on both sides, the book's cross at its head. Three references a verse, each level with its verse and pushed down only when the one above needs the room.", render: () => <CentreRefs rails="centre" /> },
    b: { name: "outer margins", note: "Each column's references in its own outer margin, two a verse. The text keeps its full gutter, and a reference is always on the side of its verse.", render: () => <CentreRefs rails="outer" /> },
    pick: "a",
    why: "It is the reference Bible's own page, and one column serves both, so the text gives up one narrow strip instead of two margins. B reads more easily on a narrow window and is the fallback there; A wants about 70 rem.",
  },
  {
    title: "Catchwords and folios",
    where: "Read: the foot of every chapter",
    a: { name: "catchword", note: "The next chapter's first word at the bottom right, in italic, as the printers set it; it is the link to turn. A folio in small capitals in the middle: St John · i.", render: () => <Catchword kind="catchword" /> },
    b: { name: "preview", note: "The next chapter's first verses, fading out under a small-capital label, the whole a link.", render: () => <Catchword kind="preview" /> },
    pick: "a",
    why: "One word says enough to want the next page, and it does not compete with the chapter just ended. B reads as a feed teaser, and it puts more Scripture on the page than the chapter you are in.",
  },
  {
    title: "Tailpieces",
    where: "Read: the last chapter of each book",
    a: { name: "taper", note: "The book's last paragraph narrows to a point (two floats cut on the slant), then the book's cross and \u201cThe end of the Gospel according to St John\u201d in small capitals.", render: () => <Tailpiece kind="taper" /> },
    b: { name: "finis", note: "The paragraph set as usual, then the cross large between hairlines and Finis in blackletter.", render: () => <Tailpiece kind="finis" /> },
    pick: "a",
    why: "The cul-de-lampe is the moment a printed book says it is ending, and it ends on the words, not after them. B is handsome but louder than the last verse; Finis is also Latin the KJV never uses.",
  },
  {
    title: "Initials for chapters without a picture",
    where: "Read: the drop cap where a chapter has no plate or painting",
    a: { name: "woodcut block", note: "The letter cut out of a black block, ringed, the evangelist's beast dithered in the ground behind it. Ink only, never the accent.", render: () => <Initial kind="block" /> },
    b: { name: "open frame", note: "The rubricated blackletter capital in a ruled square, the same beast faint behind it: today's cap, framed.", render: () => <Initial kind="open" /> },
    pick: "a",
    why: "A chapter without art gets a picture of its own in the one place it costs no text, and the block reads at a glance as a different kind of chapter opening from the rubric cap over a plate. B stays closer to today's page, but beside a chapter that opens with a plate it reads as the same cap with a box round it.",
  },
  {
    title: "One setting for Read and the Library",
    where: "Read: running head, figures and justification from the Library's reader",
    a: { name: "printed", note: "Scroll it. A running head in small capitals over a rule once the masthead has gone by, verse numbers in old-style Garamond italic, the columns justified and hyphenated.", render: () => <BookSetting kind="printed" /> },
    b: { name: "screen", note: "Today's Read: ragged columns, sans verse numbers, and a short centred label once the masthead has gone.", render: () => <BookSetting kind="screen" /> },
    pick: "a",
    why: "Read and the Library then look like two books from one press. The Garamond figures stop the verse numbers shouting in the middle of a line, which matters more now there are two columns of them.",
  },
  {
    title: "A cross for each tradition",
    where: "Library: the shelves, and later the reader's masthead",
    a: { name: "beside the name", note: "Each shelf's cross small beside its heading and line. Labarum for the early Church, the rayed crucifix for Catholic, formée for Lutheran, the plain Calvary cross for Reformed, Celtic for Anglican, the Orthodox crucifix, the budded cross for Baptist, flory for Methodist.", render: () => <ShelfCrosses kind="beside" /> },
    b: { name: "plaques", note: "The same crosses large, each over its tradition's name on a card of its own.", render: () => <ShelfCrosses kind="plaque" /> },
    pick: "a",
    why: "A marks a shelf without becoming another set of cards on a page already made of cards. Lutheran and Methodist have marks of their own (Luther's rose, the cross and flame) that are worth drawing; formée and flory stand in.",
  },
  {
    title: "Turning a chapter",
    where: "Read: moving to the next or previous chapter",
    a: { name: "inked in", note: "The new chapter appears under dots of paper that thin out from the top over 0.65 s, the dither's own language. Fixed in place, so nothing moves under your eye.", render: () => <ChapterTurn kind="ink" /> },
    b: { name: "fade", note: "A quarter-second crossfade with a small rise, the kit's ordinary page change.", render: () => <ChapterTurn kind="fade" /> },
    pick: "a",
    why: "It is the same gesture as the search haze and the plates resolving, so the app moves in one way. Under reduced motion or the battery saver it should fall back to B's crossfade without the rise.",
  },
  {
    title: "Marginalia",
    where: "Read, two columns: your notes and highlights beside their verses",
    a: { name: "in the margin", note: "Each note in the outer margin of its column, level with its verse, in italic after a small pointing hand in rubric; the highlight stays in the text.", render: () => <Marginalia kind="margin" /> },
    b: { name: "at the foot", note: "A rubric letter in the text where each note is, and the notes gathered under the chapter in two columns, like footnotes.", render: () => <Marginalia kind="foot" /> },
    pick: "a",
    why: "Notes beside the words are how people annotate a real Bible, and you see them without leaving the line. B is the narrow-window fallback, and the one to print.",
  },
];

export function ComparePage() {
  const [scheme, setScheme] = useScheme();
  const pairs = PAIRS.map((p, i) => ({ title: p.title, el: <Pair key={p.title} n={i + 1} {...p} stack /> }));
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-[110rem] space-y-16 px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="font-blackletter text-6xl">Comparative versioning</h1>
            <p className="max-w-3xl font-garamond text-xl leading-snug text-muted-foreground">
              {ROUND}: what the two-column chapters have room for now, taken from the reference Bibles printers made. Two versions of each on the real text, references and art; the chosen one is ringed and starred, with why under each pair.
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
