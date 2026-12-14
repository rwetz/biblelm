// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Comparative versioning: the task at hand, in two versions side by side,
// the preferred one marked and why. The page is reset for each task, so it
// only ever shows the current pairs; earlier rounds live in git (the glass
// round is commit 2a2a484, heavy chapters the round before the crosses). The versions are the real components, so the one
// chosen goes into the app as it is here.

import { cn, Icon, Segmented, useTheme } from "@nexis/design";
import { useMemo } from "react";
import { Dither } from "@/art/Art";
import { CROSS_INK, crossDrawing, type CrossInk, type CrossName } from "@/art/crosses";
import { drawingSrc } from "@/art/ornaments";
import { CLASSIC, SCHEMES, useScheme } from "@/app/scheme";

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

const ROUND = "Crosses and crucifixes";

/** One cross in one ink, dithered live as an Ornament is, large and at the sizes the app draws it. */
function Cross({ name, ink }: { name: CrossName; ink: CrossInk }) {
  const dark = useTheme().resolvedMode === "dark";
  const d = useMemo(() => crossDrawing(name, ink), [name, ink]);
  const src = useMemo(() => drawingSrc(d, dark), [d, dark]);
  const at = (className: string) => <Dither key={className} src={src} algo="atkinson" dot={1} focusY={50} reveal={false} className={cn("shrink-0 text-foreground", className)} style={{ aspectRatio: `${d.w} / ${d.h}` }} />;
  const wide = d.w > d.h * 1.5;
  return (
    <div className="flex items-end justify-center gap-8 rounded-2xl bg-card/40 px-4 py-6">
      {at(wide ? "w-80" : "h-48")}
      {at(wide ? "w-40" : "h-20")}
      {at(wide ? "w-24" : "h-9")}
      {at(wide ? "w-14" : "h-5")}
    </div>
  );
}

/** Each pair: what it is, where the app puts it, and why the chosen ink. */
const CANDIDATES: { name: CrossName; title: string; where: string; why: string }[] = [
  { name: "cross-calvary", title: "Calvary cross", where: "the Latin cross on three steps; the palette's Scripture group", why: "The steps are solid blocks, and the carved shading keeps them one stair at 20 px, where hatching turns the three into a grey smear." },
  { name: "cross-celtic", title: "Celtic cross", where: "the high cross with its ring; the timeline's eras", why: "Hatched, the ring reads as stone and stays apart from the arms it crosses; carved, ring and arms dither to one dark disc at small sizes." },
  { name: "cross-jerusalem", title: "Jerusalem cross", where: "the cross potent with four crosslets; the palette's Canon group", why: "The four small crosses are thin, and only the carved edge keeps them whole at the palette's 16 px; hatched they drop out." },
  { name: "cross-patriarchal", title: "Patriarchal cross", where: "two bars, the upper for the title; a book's mark in the reader", why: "Close to the sidebar's budded cross in weight and shading, so it sits beside it in the reader's rotation without a change of hand." },
  { name: "cross-orthodox", title: "Orthodox cross", where: "three bars, the footrest slanting; the reader and the timeline", why: "The slanted footrest is what makes it Orthodox, and the carved edge draws that slant crisply; the hatching's own diagonal fights it." },
  { name: "cross-maltese", title: "Maltese cross", where: "eight points; a book's mark in the reader", why: "Its broad arrowheads hold the hatching well, and the lighter fill shows the notches between the points, which carved shading fills in." },
  { name: "cross-flory", title: "Cross flory", where: "lilies at the ends; the end of a study in Topics", why: "The lilies are small curls; carved they keep a dark edge and read as flowers at 40 px, hatched they go to lace." },
  { name: "cross-formee", title: "Cross formée", where: "arms broad at the ends; a book's mark in the reader", why: "A big simple silhouette, the cross most like a printer's mark; carved it has the weight of the sidebar's cross." },
  { name: "cross-crosslet", title: "Cross crosslet", where: "each arm crossed again; a book's mark in the reader", why: "Eight short bars need their edges more than their fill: carved keeps the gaps between the bars open." },
  { name: "cross-tau", title: "Tau with the serpent", where: "Ezekiel's mark and the brazen serpent; the reader and the timeline", why: "The serpent is dark ink over the cross; on a hatched tau it stands out, on a carved one it sinks into the shading." },
  { name: "labarum", title: "Labarum", where: "Chi-Rho with Alpha and Omega in a ring; the reader and the timeline", why: "The letters are small and solid; a carved Chi-Rho behind them stays quieter than the hatching, so Alpha and Omega still read." },
  { name: "crucifix-orthodox", title: "Orthodox crucifix", where: "the body on the three-bar cross, with a nimbus; a book's mark in the reader", why: "The body is drawn pale and needs a dark ground behind it; the carved cross gives one, the hatched cross is too light for the figure to show." },
  { name: "crucifix-rayed", title: "Crucifix on Golgotha", where: "light behind the cross, the skull on the hill; a book's mark in the reader", why: "Same reason as the Orthodox crucifix: the pale body against a dark carved cross, and the rays read as light only against a solid cross." },
  { name: "fleuron-cross", title: "Fleuron with a cross", where: "every other break between sections, beside the plain fleuron", why: "It sits next to the carved fleuron it alternates with, so it should be cut the same way." },
];

export function ComparePage() {
  const [scheme, setScheme] = useScheme();
  const pairs = CANDIDATES.map((c, i) => ({ title: c.title, el: <CrossPair key={c.name} n={i + 1} {...c} /> }));
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-[110rem] space-y-16 px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="font-blackletter text-6xl">Comparative versioning</h1>
            <p className="max-w-3xl font-garamond text-xl leading-snug text-muted-foreground">
              {ROUND}: each drawn in two inks, carved (A, shaded inside a solid edge like the sidebar's budded cross) and engraved (B, hatched inside a heavier edge), dithered live at four sizes. The chosen one is ringed and starred, with why under each pair.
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

function CrossPair({ n, name, title, where, why }: { n: number; name: CrossName; title: string; where: string; why: string }) {
  return (
    <Pair
      n={n}
      title={title}
      where={where}
      a={{ name: "carved", note: "Dotted shading inside a solid edge, lit from the upper left.", render: () => <Cross name={name} ink="carved" /> }}
      b={{ name: "engraved", note: "Diagonal hatching inside a heavier edge, like a line engraving.", render: () => <Cross name={name} ink="engraved" /> }}
      pick={CROSS_INK[name] === "carved" ? "a" : "b"}
      why={why}
    />
  );
}
