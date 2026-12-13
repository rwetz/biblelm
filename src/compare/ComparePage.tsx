// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Comparative versioning: the task at hand, in two versions side by side,
// the preferred one marked and why. The page is reset for each task, so it
// only ever shows the current pairs; earlier rounds live in git (the glass
// round is commit 2a2a484). The versions are the real components, so the one
// chosen goes into the app as it is here.

import { cn, Icon, Segmented } from "@nexis/design";
import { SearchField as Field } from "@/app/controls";
import type { SeekKind } from "@/app/Seek";
import { CLASSIC, SCHEMES, useScheme } from "@/app/scheme";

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

/** The current round's pairs, in order, as [anchor title, element]. */
const ROUND = "Search boxes";

export function ComparePage() {
  const [scheme, setScheme] = useScheme();
  const pairs = [
    { title: "Dithered lines", el: <DitherLinePair key="lines" /> },
    { title: "Dithered bursts", el: <DitherBurstPair key="bursts" /> },
  ];
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-[110rem] space-y-16 px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="font-blackletter text-6xl">Comparative versioning</h1>
            <p className="max-w-3xl font-garamond text-xl leading-snug text-muted-foreground">
              {ROUND}: two versions of each, live. The chosen one is ringed and starred, with why under each pair.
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

// ── the pairs ────────────────────────────────────────────────────────────────

/** Three real search boxes, wearing one way of seeking. */
function Fields({ className, seek }: { className?: string; seek?: SeekKind }) {
  return (
    <div className="space-y-4 rounded-2xl bg-background p-5 ring-1 ring-border">
      <p className="font-garamond italic text-muted-foreground">Click a box and type; clear it to see it settle.</p>
      <Field placeholder="Find artwork" className={className} seek={seek} />
      <Field placeholder="Search the Scriptures" size="lg" className={className} seek={seek} />
      <Field placeholder="Find a setting" size="sm" className={cn(className, "max-w-xs")} seek={seek} />
    </div>
  );
}

/** Dots that say how much you have written. */
function DitherLinePair() {
  return (
    <Pair
      n={1}
      title="Dithered lines"
      where="the same boxes, drawn in the plates' own 1-bit dots"
      a={{
        name: "bayer",
        note: "Three rows of dots along the foot fill in with each letter, dense at the left and breaking up toward the right, the way a plate's edge does. Still once you stop.",
        render: () => <Fields seek="bayer" />,
      }}
      b={{
        name: "haze",
        note: "A faint dithered tide rises behind the text from the left and advances as you type; clearing draws it back. Still once you stop.",
        render: () => <Fields seek="haze" />,
      }}
      pick="b"
      why="Your pick: the haze is every search box's now, the command palette and Home's search among them, in the scheme's accent."
    />
  );
}

/** Dots that answer each letter as it lands. */
function DitherBurstPair() {
  return (
    <Pair
      n={2}
      title="Dithered bursts"
      where="the same boxes; each keystroke makes a small event at the caret"
      a={{
        name: "sparks",
        note: "Each letter throws a few dots off the caret that arc, fall and dissolve in Bayer order. Playful; busiest when you type fast.",
        render: () => <Fields seek="sparks" />,
      }}
      b={{
        name: "ripple",
        note: "Each letter sends a dotted ring out from the caret, thinning as it widens, like a drop on still water. Quieter when you type fast, as the rings overlap.",
        render: () => <Fields seek="ripple" />,
      }}
      pick="b"
      why="Your pick for small boxes: the ripple is what the small search boxes wear (Gallery, Notebooks, Settings, the Atlas)."
    />
  );
}
