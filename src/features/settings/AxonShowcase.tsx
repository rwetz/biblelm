// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Settings, About, Axon: the engine under the Lab, made to sell itself. A
// night stage in gilt and rubric (the same in every scheme, as a lit vitrine
// is), the glass relic turning in it, then the figures, a bento of what it
// does, the path a run takes, and the way to the whitepaper. Every figure is
// Axon's own (its README, Cargo.toml and source) or BibleLM's (AXON-ML-PLAN).
// Cards are double-bezelled (a plate in a tray); everything rises into view
// on a spring curve, and holds still under reduced motion.

import { useEffect, useRef, type ReactNode } from "react";
import { cn, Icon } from "@nexis/design";
import { GlassRelic } from "@/art/GlassRelic";

/** Where the whitepaper will live. Not written yet: the page says so. */
export const AXON_WHITEPAPER = "https://github.com/rwetz/axon/blob/main/docs/WHITEPAPER.md";
const AXON_SOURCE = "https://github.com/rwetz/axon";

const GILT = "#d4a94f";
const RUBRIC = "#c2412a";

/** Rises into view once, on a spring curve (styles.css, .axon-rise). */
function Rise({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") { node.dataset.shown = ""; return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { node.dataset.shown = ""; io.disconnect(); }
    }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return <div ref={el} className={cn("axon-rise", className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/** A plate in a tray: the outer shell, a hairline and a little light; the core inside it. */
function Bezel({ children, className, core }: { children: ReactNode; className?: string; core?: string }) {
  return (
    <div className={cn("h-full rounded-[2rem] bg-white/[0.035] p-1.5 ring-1 ring-white/[0.08]", className)}>
      <div className={cn("relative h-full overflow-hidden rounded-[calc(2rem-0.375rem)] bg-[#16120d] shadow-[inset_0_1px_1px_rgba(255,255,255,0.09)]", core)}>
        {children}
      </div>
    </div>
  );
}

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-3 py-1 text-[0.625rem] font-medium uppercase tracking-[0.22em] text-[#e9dcc0]/80 ring-1 ring-white/10">
    <span className="size-1.5 rounded-full" style={{ background: GILT, boxShadow: `0 0 10px ${GILT}` }} />
    {children}
  </span>
);

/** A pill with its arrow in a pill of its own, which leans out on hover. */
function Pill({ href, children, primary, icon = "arrow-right" }: { href: string; children: ReactNode; primary?: boolean; icon?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "group inline-flex items-center gap-3 rounded-full py-2 pl-6 pr-2 text-sm font-medium transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]",
        primary ? "text-[#1a140b] shadow-[0_10px_40px_-12px_rgba(212,169,79,0.7)]" : "bg-white/[0.06] text-[#efe7d6] ring-1 ring-white/12 hover:bg-white/[0.09]",
      )}
      style={primary ? { background: `linear-gradient(180deg, #f0d48c, ${GILT})` } : undefined}
    >
      {children}
      <span
        className={cn(
          "grid size-8 place-items-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-px group-hover:translate-x-1 group-hover:scale-105",
          primary ? "bg-[#1a140b]/12" : "bg-white/10",
        )}
      >
        <Icon name={icon as "arrow-right"} size="sm" className={icon === "arrow-right" ? "-rotate-45" : undefined} />
      </span>
    </a>
  );
}

const STATS: { value: string; unit: string; note: string }[] = [
  { value: "1", unit: "binary", note: "Trains, serves, inspects and exports. Nothing to install beside it." },
  { value: "0", unit: "lines of Python", note: "No PyTorch, no CUDA toolkit, no vendor SDK." },
  { value: "4", unit: "kinds of model", note: "Networks, boosted trees, image nets and transformers." },
  { value: "5,464", unit: "lines of Rust", note: "The whole engine, small enough to read in a week." },
  { value: "3", unit: "GPU backends", note: "Vulkan, Metal and DirectX 12, through wgpu." },
];

const EVENTS = [
  ["run.started", `"device":"wgpu"`],
  ["metric", `"name":"loss/train"`],
  ["metric", `"name":"loss/val"`],
  ["token", `"text":"I"`],
  ["token", `"text":"n"`],
  ["generation", `"text":"In the…"`],
] as const;

const MODELS = [
  [".csv", "a network"],
  [".csv, kind gbdt", "boosted trees"],
  ["a folder of images", "an image net"],
  [".txt", "a character GPT"],
] as const;

const PATH = [
  { name: "train.toml", note: "the model, described" },
  { name: "axon train", note: "on any GPU, or none" },
  { name: "events", note: "one JSON line each" },
  { name: "axon serve", note: "the checkpoint, live" },
  { name: "tokens", note: "a letter at a time" },
] as const;

/** A loss curve that draws itself when it comes into view. */
function Curve() {
  const train = "M0,8 C40,10 60,62 120,84 S220,112 300,120 S420,128 520,131";
  const val = "M0,14 C46,18 70,70 130,92 S230,118 310,125 S430,131 520,133";
  return (
    <svg viewBox="0 0 520 150" className="axon-curve h-40 w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="axon-curve-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GILT} stopOpacity="0.25" />
          <stop offset="1" stopColor={GILT} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[30, 60, 90, 120].map((y) => <line key={y} x1="0" x2="520" y1={y} y2={y} stroke="white" strokeOpacity="0.05" />)}
      <path d={`${train} L520,150 L0,150 Z`} fill="url(#axon-curve-fill)" />
      <path d={val} fill="none" stroke={RUBRIC} strokeOpacity="0.85" strokeWidth="1.5" pathLength={1} className="axon-draw" />
      <path d={train} fill="none" stroke={GILT} strokeWidth="2.25" pathLength={1} className="axon-draw" />
    </svg>
  );
}

export function AxonShowcase() {
  return (
    <div
      data-setting="Axon"
      className="relative isolate my-4 overflow-hidden rounded-[2.5rem] bg-[#0b0907] px-5 pb-10 pt-6 text-[#efe7d6] ring-1 ring-white/[0.06] md:px-10 md:pb-16 md:pt-10 xl:px-14"
    >
      {/* The stage's light: a gilt bloom behind the relic, rubric low on the left, and grain. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-[10%] -top-[15%] h-[55rem] w-[55rem] rounded-full opacity-35 blur-3xl" style={{ background: `radial-gradient(closest-side, ${GILT}, transparent)` }} />
        <div className="absolute -left-[15%] top-[30%] h-[40rem] w-[40rem] rounded-full opacity-25 blur-3xl" style={{ background: `radial-gradient(closest-side, ${RUBRIC}, transparent)` }} />
        <div className="absolute inset-0 opacity-[0.05] [background-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E&quot;)]" />
      </div>

      {/* ── The hero ── */}
      <section className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="py-8 md:py-16">
          <Rise><Eyebrow>The engine under the Lab · v0.11</Eyebrow></Rise>
          <Rise delay={80}>
            <h2 className="mt-6 font-blackletter text-[clamp(5rem,10vw,10.5rem)] leading-[0.85] tracking-tight">
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(180deg, #fbf1d6 10%, ${GILT} 70%, #8c6a26)` }}>Axon</span>
            </h2>
          </Rise>
          <Rise delay={160}>
            <p className="mt-6 max-w-xl font-garamond text-[clamp(1.4rem,2.2vw,2rem)] italic leading-snug text-[#efe7d6]">
              A whole machine-learning engine in one file, and not a line of Python in it.
            </p>
          </Rise>
          <Rise delay={240}>
            <p className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-[#cdbf9f]/85">
              Axon is a single Rust binary that trains, inspects and serves models on your own machine, on whatever GPU it finds or on none.
              BibleLM is where it learned to read: the Lab's GPT trains on it from the King James, one letter at a time.
            </p>
          </Rise>
          <Rise delay={320} className="mt-9 flex flex-wrap items-center gap-3">
            <Pill href={AXON_WHITEPAPER} primary>Read the whitepaper</Pill>
            <Pill href={AXON_SOURCE} icon="link-external">The source</Pill>
          </Rise>
          <Rise delay={380}>
            <p className="mt-4 pl-1 text-xs text-[#cdbf9f]/60">The whitepaper is being written; the link will open it when it is published.</p>
          </Rise>
        </div>
        <Rise delay={120} className="relative">
          <GlassRelic gilt={GILT} rubric={RUBRIC} className="mx-auto aspect-[4/5] w-full max-w-[34rem]" />
        </Rise>
      </section>

      {/* ── The figures ── */}
      <Rise>
        <Bezel className="mt-6" core="grid sm:grid-cols-2 lg:grid-cols-5">
          {STATS.map((s, i) => (
            <div key={s.unit} className={cn("px-6 py-8", i > 0 && "border-white/[0.06] lg:border-l", i > 0 && "max-lg:border-t")}>
              <p className="font-garamond leading-none [font-variant-numeric:lining-nums]">
                <span className="bg-clip-text text-[3.25rem] text-transparent" style={{ backgroundImage: `linear-gradient(180deg, #fbf1d6, ${GILT})` }}>{s.value}</span>
                <span className="ml-2 text-lg italic text-[#cdbf9f]/80">{s.unit}</span>
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#cdbf9f]/70">{s.note}</p>
            </div>
          ))}
        </Bezel>
      </Rise>

      {/* ── What it does: an asymmetric bento ── */}
      <section className="mt-24 md:mt-32">
        <Rise className="mb-10 max-w-2xl">
          <Eyebrow>What it does</Eyebrow>
          <h3 className="mt-5 font-garamond text-[clamp(2.2rem,4vw,3.5rem)] leading-[1.02]">Small enough to read. Serious enough to trust.</h3>
        </Rise>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:auto-rows-[minmax(13rem,auto)]">
          <Rise className="md:col-span-7 md:row-span-2">
            <Bezel core="flex flex-col p-8 md:p-10">
              <p className="text-xs uppercase tracking-[0.2em] text-[#cdbf9f]/60">Text</p>
              <h4 className="mt-3 font-garamond text-4xl leading-tight">A transformer, from nothing.</h4>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#cdbf9f]/80">
                Give it a .txt and it trains a character-level GPT: it reads a few thousand letters, guesses every next one, and learns from each miss.
                The curve falls as it learns to spell, then to phrase, then to sound like the King James.
              </p>
              <div className="mt-auto pt-8">
                <Curve />
                <div className="mt-3 flex gap-5 text-[0.6875rem] text-[#cdbf9f]/70">
                  <span className="flex items-center gap-2"><span className="h-0.5 w-4 rounded" style={{ background: GILT }} />loss/train</span>
                  <span className="flex items-center gap-2"><span className="h-0.5 w-4 rounded" style={{ background: RUBRIC }} />loss/val</span>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["Pre-norm causal attention", "GELU feed-forward", "Weight-tied head", "One token per letter"].map((c) => (
                    <span key={c} className="rounded-full bg-white/[0.05] px-3 py-1 text-xs text-[#e9dcc0]/85 ring-1 ring-white/10">{c}</span>
                  ))}
                </div>
              </div>
            </Bezel>
          </Rise>

          <Rise className="md:col-span-5" delay={80}>
            <Bezel core="p-8">
              <Icon name="cpu" className="text-[#d4a94f]" />
              <h4 className="mt-4 font-garamond text-2xl">Any GPU, or none.</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#cdbf9f]/80">It looks for a graphics card when it starts and falls back to the processor if there is none. No drivers to match, no toolkit to install.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Vulkan", "Metal", "DirectX 12", "CPU"].map((b, i) => (
                  <span key={b} className={cn("rounded-full px-3 py-1 font-mono text-[0.6875rem] ring-1", i < 3 ? "bg-[#d4a94f]/10 text-[#f0d48c] ring-[#d4a94f]/25" : "bg-white/[0.04] text-[#cdbf9f]/80 ring-white/10")}>{b}</span>
                ))}
              </div>
            </Bezel>
          </Rise>

          <Rise className="md:col-span-5" delay={140}>
            <Bezel core="p-8">
              <Icon name="terminal" className="text-[#d4a94f]" />
              <h4 className="mt-4 font-garamond text-2xl">It speaks in lines of JSON.</h4>
              <pre className="mt-4 overflow-x-auto rounded-2xl bg-black/40 p-4 font-mono text-[0.6875rem] leading-relaxed ring-1 ring-white/[0.06]">
                {EVENTS.map(([ev, rest], i) => (
                  <span key={i} className="block whitespace-pre">
                    <span className="text-[#cdbf9f]/50">{"{"}"ev":</span><span className="text-[#f0d48c]">"{ev}"</span><span className="text-[#cdbf9f]/70">,{rest}{"}"}</span>
                  </span>
                ))}
              </pre>
            </Bezel>
          </Rise>

          <Rise className="md:col-span-4" delay={60}>
            <Bezel core="p-8">
              <p className="font-garamond leading-none">
                <span className="bg-clip-text text-6xl text-transparent" style={{ backgroundImage: `linear-gradient(180deg, #fbf1d6, ${GILT})` }}>19</span>
                <span className="ml-2 text-lg italic text-[#cdbf9f]/80">books held out</span>
              </p>
              <h4 className="mt-5 font-garamond text-2xl">Tested on what it never read.</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#cdbf9f]/80">5.9% of the King James, cut between whole books so no verse is tested beside its own neighbours. Near-repeats are counted and reported, not hidden.</p>
            </Bezel>
          </Rise>

          <Rise className="md:col-span-4" delay={120}>
            <Bezel core="p-8">
              <Icon name="fingerprint" className="text-[#d4a94f]" />
              <h4 className="mt-4 font-garamond text-2xl">Checkpoints that remember.</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#cdbf9f]/80">First, last and best are kept, each signed with the fingerprints of its text and its alphabet, so two can be set side by side on the same phrase.</p>
            </Bezel>
          </Rise>

          <Rise className="md:col-span-4" delay={180}>
            <Bezel core="p-8">
              <Icon name="layers" className="text-[#d4a94f]" />
              <h4 className="mt-4 font-garamond text-2xl">One file, four models.</h4>
              <ul className="mt-4 space-y-2 text-sm">
                {MODELS.map(([given, made]) => (
                  <li key={given} className="flex items-baseline justify-between gap-4 border-t border-white/[0.06] pt-2">
                    <span className="font-mono text-xs text-[#cdbf9f]/70">{given}</span>
                    <span className="text-[#efe7d6]">{made}</span>
                  </li>
                ))}
              </ul>
            </Bezel>
          </Rise>
        </div>
      </section>

      {/* ── The path a run takes ── */}
      <section className="mt-24 md:mt-32">
        <Rise className="mb-10 max-w-2xl">
          <Eyebrow>How a run goes</Eyebrow>
          <h3 className="mt-5 font-garamond text-[clamp(2.2rem,4vw,3.5rem)] leading-[1.02]">From a description to a voice.</h3>
        </Rise>
        <Rise>
          <ol className="relative grid gap-4 md:grid-cols-5">
            <span aria-hidden className="axon-wire absolute left-[10%] right-[10%] top-9 hidden h-px md:block" />
            {PATH.map((s, i) => (
              <li key={s.name} className="relative flex flex-col items-center text-center">
                <span className="relative grid size-[4.5rem] place-items-center rounded-full bg-[#16120d] shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_0_0_6px_rgba(255,255,255,0.03)] ring-1 ring-white/10">
                  <span className="font-garamond text-xl text-[#f0d48c]">{["I", "II", "III", "IV", "V"][i]}</span>
                </span>
                <span className="mt-4 font-mono text-sm text-[#efe7d6]">{s.name}</span>
                <span className="mt-1 text-xs text-[#cdbf9f]/70">{s.note}</span>
              </li>
            ))}
          </ol>
        </Rise>
        <Rise className="mt-12">
          <Bezel core="p-0">
            <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-3">
              {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-white/10" />)}
              <span className="ml-3 font-mono text-[0.6875rem] text-[#cdbf9f]/60">any terminal</span>
            </div>
            <pre className="overflow-x-auto px-6 py-5 font-mono text-[0.8125rem] leading-7">
              {[
                ["axon env", "what this machine can do, in one line"],
                ["axon new text my-run", "a project, ready to train"],
                ["axon train my-run", "and watch it learn"],
                ["axon serve --run <id> my-run", "ask it to write"],
                ["axon export --onnx my-run", "take it elsewhere"],
              ].map(([cmd, note]) => (
                <span key={cmd} className="block whitespace-pre">
                  <span className="text-[#d4a94f]">$ </span><span className="text-[#efe7d6]">{cmd}</span><span className="text-[#cdbf9f]/45">   # {note}</span>
                </span>
              ))}
            </pre>
          </Bezel>
        </Rise>
      </section>

      {/* ── The whitepaper ── */}
      <Rise className="mt-24 md:mt-32">
        <Bezel core="grid items-center gap-8 p-8 md:grid-cols-[auto_minmax(0,1fr)_auto] md:p-12">
          <svg viewBox="0 0 100 140" className="h-28 w-auto" aria-hidden>
            <defs>
              <linearGradient id="axon-paper-cross" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fbf1d6" />
                <stop offset="0.5" stopColor={GILT} />
                <stop offset="1" stopColor={RUBRIC} />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="27" fill="none" stroke={GILT} strokeOpacity="0.5" strokeWidth="2.5" />
            <path d="M43 6h14v36h30v14H57v78H43V56H13V42h30z" fill="url(#axon-paper-cross)" opacity="0.9" />
          </svg>
          <div>
            <Eyebrow>Forthcoming</Eyebrow>
            <h3 className="mt-4 font-garamond text-[clamp(2rem,3.4vw,3rem)] leading-tight">The whitepaper.</h3>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#cdbf9f]/80">
              How one binary trains, inspects and serves a transformer with no Python under it, what holding out whole books does to a model's honesty,
              and what BibleLM taught the engine about reading.
            </p>
          </div>
          <Pill href={AXON_WHITEPAPER} primary>Read it</Pill>
        </Bezel>
      </Rise>
    </div>
  );
}
