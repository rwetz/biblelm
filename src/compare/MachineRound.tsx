// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The machine round's ten smaller pieces, each in two versions, one for each
// part of the app: Home, Search, the verse panel, Read, Daily, Notebooks, the
// palette, two in Settings and the Lab's front page. Each draws on the same
// embeddings search uses, and shows only real verses with references; how
// near is drawn as clarity, never printed.

import { useEffect, useMemo, useState } from "react";
import { Button, cn, Icon } from "@nexis/design";
import { RoseMark } from "@/art/RoseMark";
import { lettersOf } from "@/lib/els";
import { loadLectionary, readingsFor } from "@/lib/lectionary";
import type { Shelf } from "@/lib/canon";
import { between, embedText, initSemantic, semanticSearch } from "@/lib/semantic";
import { loadTopics, topicsForVerse } from "@/lib/topics";

/** One letter added, dropped or changed. */
function oneEditApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
import { zipf } from "@/lib/words";
import { DitherGL } from "@/art/DitherGL";
import { Barcode, clarity, cloudWorld, InkCanvas, mark, VerseCard } from "@/art/ml";
import { cosine, nearest, useBible, useCanon, useLoaded, usePartsSpace, useVectors, vectorOf, type Bible } from "@/lib/space";

const CANON = new Set<Shelf>(["protestant"]);

function Waiting({ what, className }: { what: string; className?: string }) {
  return <div className={cn("grid h-72 place-items-center rounded-2xl font-garamond italic text-muted-foreground ring-1 ring-border", className)}>{what}</div>;
}

/** A frame that says which page a piece sits on. */
function Frame({ page, children, className }: { page: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl bg-background ring-1 ring-border", className)}>
      <p className="border-b border-border/60 px-4 py-1.5 font-garamond text-xs uppercase tracking-[0.18em] text-muted-foreground">{page}</p>
      <div className="p-5">{children}</div>
    </div>
  );
}

const at = (bible: Bible, osis: string) => bible.index.of(osis) ?? 0;
const snippet = (s: string, n = 110) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s);

/** The day's first lesson's first verse, as Daily reads it; Psalm 23 if the lectionary is not built. */
function useDaySeed(bible: Bible | undefined): { seed: number; gospel: number } | undefined {
  const lect = useLoaded(() => loadLectionary().catch(() => null));
  return useMemo(() => {
    if (!bible || lect === undefined) return undefined;
    const ps = lect ? readingsFor(lect) : [];
    const first = ps[0];
    const gospel = ps.find((p) => ["Matt", "Mark", "Luke", "John"].includes(p.book));
    const of = (p?: { book: string; from: { chapter: number; verse: number } }) => (p ? bible.index.of(`${p.book}.${p.from.chapter}.${Math.max(1, p.from.verse)}`) : undefined);
    return { seed: of(first) ?? at(bible, "Ps.23.1"), gospel: of(gospel) ?? at(bible, "John.10.11") };
  }, [bible, lect]);
}

function useKin(i: number | undefined, k = 8) {
  const x = useVectors();
  const canon = useCanon();
  return useMemo(() => (x && canon && i !== undefined ? nearest(x, i, k, (j) => !!canon[j]) : []), [x, canon, i, k]);
}

// ── 1. Home: the day's verse among its kin ───────────────────────────────────

const FakeSearch = () => (
  <div className="mx-auto mb-5 flex max-w-md items-center gap-2 rounded-full bg-card/60 px-4 py-2 text-muted-foreground ring-1 ring-border">
    <Icon name="search" size="sm" />
    <span className="font-garamond italic">Search the Scriptures, or type a reference</span>
  </div>
);

/** A: the day's verse in its neighbourhood of the space of meaning, close up and turning, its kin named. */
export function HomeConstellation() {
  const bible = useBible();
  const space = usePartsSpace();
  const canon = useCanon();
  const day = useDaySeed(bible);
  const kin = useKin(day?.seed);
  if (!bible || !space || !canon || !day) return <Waiting what="Finding the day's verse" />;
  const p = space.proj;
  const c = [p[day.seed * 3], p[day.seed * 3 + 1], p[day.seed * 3 + 2]];
  const Z = 5;
  const near = (i: number): [number, number, number] => [(p[i * 3] - c[0]) * Z, (p[i * 3 + 1] - c[1]) * Z, (p[i * 3 + 2] - c[2]) * Z];
  return (
    <Frame page="Home, under the search">
      <FakeSearch />
      <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
        <DitherGL
          label="The verse of the day among the verses nearest it in meaning"
          className="h-80"
          dot={2}
          gain={2}
          spin={0.08}
          deps={[space, day.seed]}
          build={(T) => {
            // Only the neighbourhood: the 700 verses nearest it on the drawing, so it reads as stars, not haze.
            const shifted = new Float32Array(p.length);
            const d: [number, number][] = [];
            for (let i = 0; i < p.length / 3; i++) {
              const q = near(i);
              shifted[i * 3] = q[0];
              shifted[i * 3 + 1] = q[1];
              shifted[i * 3 + 2] = q[2];
              if (canon[i]) d.push([q[0] ** 2 + q[1] ** 2 + q[2] ** 2, i]);
            }
            const mask = new Uint8Array(canon.length);
            for (const [, i] of d.sort((a, b) => a[0] - b[0]).slice(0, 700)) mask[i] = 1;
            return cloudWorld(T, shifted, 3, mask, { size: 0.05, opacity: 0.7, z: 3.2 });
          }}
          overlay={(ctx, to, _w, _h, accent, ink) => {
            const s0 = to(0, 0, 0);
            kin.forEach((k, n) => {
              const s = to(...near(k.verse));
              if (!s || !s0) return;
              ctx.globalAlpha = 0.45 * clarity(n, kin.length);
              ctx.strokeStyle = ink;
              ctx.beginPath();
              ctx.moveTo(s0[0], s0[1]);
              ctx.lineTo(s[0], s[1]);
              ctx.stroke();
              ctx.globalAlpha = 1;
              mark(ctx, s[0], s[1], ink, 2.5, n < 4 ? bible.label(k.verse) : undefined);
            });
            if (s0) mark(ctx, s0[0], s0[1], accent, 5);
          }}
        />
        <div className="space-y-3">
          <VerseCard label={`The verse of the day, ${bible.label(day.seed)}`} text={bible.text(day.seed)} />
          <p className="font-garamond text-sm italic text-muted-foreground">Around it, the verses nearest in meaning.</p>
        </div>
      </div>
    </Frame>
  );
}

/** B: the day's verse in the middle, its kin set round it like a printer's ring of references. */
export function HomeRing() {
  const bible = useBible();
  const day = useDaySeed(bible);
  const kin = useKin(day?.seed);
  if (!bible || !day) return <Waiting what="Finding the day's verse" />;
  return (
    <Frame page="Home, under the search">
      <FakeSearch />
      <div className="relative mx-auto aspect-square w-full max-w-[30rem]">
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full text-border" aria-hidden>
          <circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" strokeWidth="0.2" strokeDasharray="0.6 1.2" />
          <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="0.2" />
        </svg>
        {kin.map((k, n) => {
          const a = (n / kin.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <span
              key={k.verse}
              title={bible.text(k.verse)}
              className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-garamond text-sm italic"
              style={{ left: `${50 + Math.cos(a) * 41}%`, top: `${50 + Math.sin(a) * 41}%`, opacity: clarity(n, kin.length) }}
            >
              {bible.label(k.verse)}
            </span>
          );
        })}
        <div className="absolute inset-[26%] grid place-items-center text-center">
          <VerseCard label={bible.label(day.seed)} text={snippet(bible.text(day.seed), 140)} />
        </div>
      </div>
    </Frame>
  );
}

// ── 2. Search: where in the Bible the results fall ──────────────────────────

const QUERY = "comfort for those who mourn";

function useHits(q: string, k = 30) {
  const [hits, setHits] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    semanticSearch(q, CANON, k).then((h) => live && setHits(h.map((x) => x.verse)), () => {});
    return () => {
      live = false;
    };
  }, [q, k]);
  return hits;
}

const ResultRow = ({ bible, v, n, of, children }: { bible: Bible; v: number; n: number; of: number; children?: React.ReactNode }) => (
  <div className="flex items-start gap-4 border-b border-border/50 py-2.5" style={{ opacity: clarity(n, of) }}>
    {children}
    <VerseCard label={bible.label(v)} text={snippet(bible.text(v), 160)} className="min-w-0 flex-1" />
  </div>
);

/** A: a ribbon of the whole canon over the results, darker where they gather, the divisions named under it. */
export function SearchRibbon() {
  const bible = useBible();
  const canon = useCanon();
  const hits = useHits(QUERY);
  const order = useMemo(() => {
    if (!canon) return null;
    const pos = new Int32Array(canon.length).fill(-1);
    let n = 0;
    for (let i = 0; i < canon.length; i++) if (canon[i]) pos[i] = n++;
    return { pos, n };
  }, [canon]);
  if (!bible || !order) return <Waiting what="Searching" />;
  const marks: [string, string][] = [["Gen.1.1", "Law"], ["Josh.1.1", "History"], ["Job.1.1", "Wisdom"], ["Isa.1.1", "Prophets"], ["Matt.1.1", "Gospels"], ["Rom.1.1", "Letters"]];
  return (
    <Frame page={`Search, "${QUERY}"`}>
      <InkCanvas
        className="h-12 w-full"
        dot={2}
        deps={[hits]}
        label="Where in the Bible the verses found fall, darker where they gather"
        ink={(w, h) => {
          const col = new Float32Array(w);
          hits.forEach((v, n) => {
            const x = (order.pos[v] / order.n) * w;
            for (let d = -6; d <= 6; d++) {
              const xi = Math.round(x + d);
              if (xi >= 0 && xi < w) col[xi] += clarity(n, hits.length) * Math.exp(-(d * d) / 8);
            }
          });
          const g = new Float32Array(w * h);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = y === h - 1 ? 0.7 : Math.min(1, col[x] * 0.9) * (1 - y / h / 3);
          return g;
        }}
      />
      <div className="relative mb-4 h-5">
        {marks.map(([o, name]) => (
          <span key={name} className="absolute font-garamond text-xs italic text-muted-foreground" style={{ left: `${(order.pos[at(bible, o)] / order.n) * 100}%` }}>
            {name}
          </span>
        ))}
      </div>
      {hits.slice(0, 5).map((v, n) => <ResultRow key={v} bible={bible} v={v} n={n} of={5} />)}
    </Frame>
  );
}

/** B: each result with a small chart of the space of meaning and its place on it. */
export function SearchPlaces() {
  const bible = useBible();
  const space = usePartsSpace();
  const canon = useCanon();
  const hits = useHits(QUERY);
  if (!bible || !space || !canon) return <Waiting what="Searching" />;
  const p = space.proj;
  const X = (x: number) => (x / 2.2 + 0.5) * 100;
  const Y = (y: number) => (0.5 - y / 2.2) * 100;
  const thumb = (w: number, h: number) => {
    const g = new Float32Array(w * h);
    for (let i = 0; i < canon.length; i++) {
      if (!canon[i]) continue;
      const x = Math.floor((X(p[i * 3]) / 100) * w);
      const y = Math.floor((Y(p[i * 3 + 1]) / 100) * h);
      if (x >= 0 && y >= 0 && x < w && y < h) g[y * w + x] += 1;
    }
    let max = 0;
    for (const v of g) max = Math.max(max, v);
    for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(g[i] / max) * 0.55;
    return g;
  };
  return (
    <Frame page={`Search, "${QUERY}"`}>
      {hits.slice(0, 5).map((v, n) => (
        <ResultRow key={v} bible={bible} v={v} n={n} of={5}>
          <div className="relative h-12 w-20 shrink-0">
            <InkCanvas className="absolute inset-0" dot={1} algo="bayer" ink={thumb} deps={[space]} />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
              <circle cx={X(p[v * 3])} cy={Y(p[v * 3 + 1])} r="7" className="fill-none stroke-brand" strokeWidth="5" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        </ResultRow>
      ))}
    </Frame>
  );
}

// ── 3. The verse panel: kin by meaning ──────────────────────────────────────

const PANEL_VERSE = "John.1.1";

function PanelFrame({ bible, i, children }: { bible: Bible; i: number; children: React.ReactNode }) {
  return (
    <Frame page="The verse panel" className="mx-auto max-w-sm">
      <VerseCard label={bible.label(i)} text={bible.text(i)} />
      <p className="small-head mb-2 mt-5 text-muted-foreground">Near in meaning</p>
      {children}
    </Frame>
  );
}

/** A: the verse in the middle, its kin round it, nearer the nearer they are. */
export function KinRadial() {
  const bible = useBible();
  const i = bible ? at(bible, PANEL_VERSE) : undefined;
  const kin = useKin(i);
  const [over, setOver] = useState<number | null>(null);
  if (!bible || i === undefined) return <Waiting what="Reading John 1:1" />;
  return (
    <PanelFrame bible={bible} i={i}>
      <svg viewBox="0 0 300 260" className="w-full">
        {kin.map((k, n) => {
          const a = (n / kin.length) * Math.PI * 2 - Math.PI / 2;
          const r = 62 + n * 7;
          const x = 150 + Math.cos(a) * r;
          const y = 130 + Math.sin(a) * r * 0.82;
          return (
            <g key={k.verse} onMouseEnter={() => setOver(k.verse)} onMouseLeave={() => setOver(null)} className="cursor-pointer" opacity={clarity(n, kin.length)}>
              <line x1="150" y1="130" x2={x} y2={y} className="stroke-border" strokeWidth="1" />
              <circle cx={x} cy={y} r="3.5" className={over === k.verse ? "fill-brand" : "fill-foreground"} />
              <text x={x} y={y + (y > 130 ? 15 : -8)} textAnchor="middle" className="fill-foreground font-garamond text-[11px] italic">
                {bible.label(k.verse)}
              </text>
            </g>
          );
        })}
        <circle cx="150" cy="130" r="6" className="fill-none stroke-brand" strokeWidth="1.5" />
      </svg>
      <p className="min-h-16 font-garamond text-sm leading-snug text-muted-foreground">{over !== null ? bible.text(over) : "Point at a verse to read it."}</p>
    </PanelFrame>
  );
}

/** B: the kin as a list, each set less clearly than the one before. */
export function KinList() {
  const bible = useBible();
  const i = bible ? at(bible, PANEL_VERSE) : undefined;
  const kin = useKin(i, 6);
  if (!bible || i === undefined) return <Waiting what="Reading John 1:1" />;
  return (
    <PanelFrame bible={bible} i={i}>
      <div className="space-y-3">
        {kin.map((k, n) => (
          <div key={k.verse} style={{ opacity: clarity(n, kin.length) }}>
            <VerseCard label={bible.label(k.verse)} text={snippet(bible.text(k.verse))} />
          </div>
        ))}
      </div>
    </PanelFrame>
  );
}

// ── 4. Read: where the subject turns ────────────────────────────────────────

/** John 1:1-28 and how far each verse moves from the one before it in meaning. */
function useTurns() {
  const bible = useBible();
  const x = useVectors();
  return useMemo(() => {
    if (!bible || !x) return null;
    const first = at(bible, "John.1.1");
    const rows = Array.from({ length: 28 }, (_, k) => first + k);
    const turn = rows.map((v, k) => (k ? 1 - cosine(x, v - 1, v) : 0));
    const max = Math.max(...turn);
    const top = [...turn.keys()].sort((a, b) => turn[b] - turn[a]).slice(0, 3);
    return { bible, rows, turn: turn.map((t) => t / max), top: new Set(top) };
  }, [bible, x]);
}

/** A: a bar in the gutter beside each verse, darker where it turns from the one before; the three sharpest turns get a rubric pilcrow. */
export function TurnsGutter() {
  const d = useTurns();
  if (!d) return <Waiting what="Reading John 1" />;
  return (
    <Frame page="Read, John 1">
      <div className="space-y-1">
        {d.rows.map((v, k) => (
          <div key={v} className="grid grid-cols-[1.25rem_0.4rem_minmax(0,1fr)] items-stretch gap-2">
            <span className="pt-0.5 text-right font-garamond text-brand">{d.top.has(k) ? "¶" : ""}</span>
            <span className="rounded-full bg-foreground" style={{ opacity: 0.08 + 0.85 * d.turn[k] }} />
            <p className="scripture text-[0.95rem] leading-snug">
              <sup className="vnum">{k + 1}</sup>
              {d.bible.text(v)}
            </p>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** B: a seismograph down the margin, swinging out where the subject turns. */
export function TurnsTrace() {
  const d = useTurns();
  const [rowH, setRowH] = useState<number[]>([]);
  if (!d) return <Waiting what="Reading John 1" />;
  const ys = rowH.length === d.rows.length ? rowH.reduce<number[]>((acc, _h, k) => [...acc, (acc[k - 1] ?? 0) + (k ? rowH[k - 1] : 0)], []) : null;
  return (
    <Frame page="Read, John 1">
      <div className="grid grid-cols-[minmax(0,1fr)_4.5rem] gap-4">
        <div
          ref={(el) => {
            if (!el) return;
            const hs = Array.from(el.children).map((c) => (c as HTMLElement).offsetHeight + 4);
            if (hs.join() !== rowH.join()) setRowH(hs);
          }}
          className="space-y-1"
        >
          {d.rows.map((v, k) => (
            <p key={v} className="scripture text-[0.95rem] leading-snug">
              <sup className="vnum">{k + 1}</sup>
              {d.bible.text(v)}
            </p>
          ))}
        </div>
        {ys && (
          <svg className="h-full w-full overflow-visible" viewBox={`0 0 72 ${ys[ys.length - 1] + rowH[rowH.length - 1]}`} preserveAspectRatio="none">
            <polyline
              points={d.rows.map((_, k) => `${6 + d.turn[k] * 58},${ys[k] + 10}`).join(" ")}
              className="fill-none stroke-foreground"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
            {[...d.top].map((k) => (
              <circle key={k} cx={6 + d.turn[k] * 58} cy={ys[k] + 10} r="3" className="fill-brand" />
            ))}
          </svg>
        )}
      </div>
    </Frame>
  );
}

// ── 5. Daily: the thread between the readings ───────────────────────────────

function useThread() {
  const bible = useBible();
  const day = useDaySeed(bible);
  const [path, setPath] = useState<number[] | null>(null);
  useEffect(() => {
    if (!day) return;
    let live = true;
    between(day.seed, day.gospel, CANON, 7).then((h) => live && setPath(h.map((x) => x.verse)), () => live && setPath([]));
    return () => {
      live = false;
    };
  }, [day]);
  return bible && day && path ? { bible, stones: [day.seed, ...path, day.gospel] } : null;
}

/** A: stepping stones down the page, from the first lesson to the Gospel. */
export function ThreadStones() {
  const t = useThread();
  if (!t) return <Waiting what="Walking between the readings" />;
  return (
    <Frame page="Daily, under the readings">
      <p className="mb-4 font-garamond text-lg">From the first lesson to the Gospel, by verses near in meaning</p>
      <ol className="relative space-y-4 border-l border-dashed border-border pl-6">
        {t.stones.map((v, i) => (
          <li key={v} className="relative">
            <span className={cn("absolute -left-[1.85rem] top-1.5 size-2.5 rounded-full", i === 0 || i === t.stones.length - 1 ? "bg-brand" : "bg-foreground")} />
            <VerseCard label={t.bible.label(v)} text={snippet(t.bible.text(v), 140)} />
          </li>
        ))}
      </ol>
    </Frame>
  );
}

/** B: the same walk as an arch across the page, the stones named on it, the one pointed at read below. */
export function ThreadArch() {
  const t = useThread();
  const [on, setOn] = useState(0);
  if (!t) return <Waiting what="Walking between the readings" />;
  const n = t.stones.length;
  const pos = (i: number) => {
    const a = Math.PI - (i / (n - 1)) * Math.PI;
    return [300 + Math.cos(a) * 260, 190 - Math.sin(a) * 150];
  };
  return (
    <Frame page="Daily, under the readings">
      <svg viewBox="0 0 600 220" className="w-full">
        <path d="M40,190 A260,150 0 0 1 560,190" className="fill-none stroke-border" strokeDasharray="2 4" />
        {t.stones.map((v, i) => {
          const [x, y] = pos(i);
          return (
            <g key={v} onMouseEnter={() => setOn(i)} className="cursor-pointer">
              <circle cx={x} cy={y} r={i === on ? 6 : 4} className={i === 0 || i === n - 1 ? "fill-brand" : "fill-foreground"} />
              <text x={x} y={y - 12} textAnchor="middle" className="fill-foreground font-garamond text-[13px] italic">
                {t.bible.label(v)}
              </text>
            </g>
          );
        })}
      </svg>
      <VerseCard label={t.bible.label(t.stones[on])} text={t.bible.text(t.stones[on])} className="mx-auto max-w-xl text-center" />
    </Frame>
  );
}

// ── 6. Notebooks: the themes in your notes ──────────────────────────────────

/** Sample notes' verses: the page has no notebook of its own. */
const SAMPLE_NOTES = ["Ps.23.1", "John.10.11", "Luke.15.4", "Isa.40.11", "Rom.5.8", "John.3.16", "1John.4.8", "Eph.2.8", "Matt.6.34", "Phil.4.6", "1Pet.5.7", "Ps.55.22"];

/** The notes in three themes: k-means on their embeddings (farthest-first seeds), each named by the topic its verses share most. */
function useThemes() {
  const bible = useBible();
  const x = useVectors();
  const [names, setNames] = useState<string[] | null>(null);
  const groups = useMemo(() => {
    if (!bible || !x) return null;
    const ids = SAMPLE_NOTES.map((o) => at(bible, o));
    const seeds = [ids[0]];
    while (seeds.length < 3) seeds.push(ids.reduce((b, i) => (Math.min(...seeds.map((s) => cosine(x, s, i))) < Math.min(...seeds.map((s) => cosine(x, s, b))) ? i : b), ids[0]));
    let centres = seeds.map((s) => vectorOf(x, s));
    let assign: number[] = [];
    for (let it = 0; it < 8; it++) {
      assign = ids.map((i) => {
        const v = vectorOf(x, i);
        return centres.map((c) => c.reduce((s, n, d) => s + n * v[d], 0)).reduce((b, s, k, all) => (s > all[b] ? k : b), 0);
      });
      centres = centres.map((c, k) => {
        const mem = ids.filter((_, j) => assign[j] === k);
        if (!mem.length) return c;
        const m = new Float32Array(x.dim);
        for (const i of mem) vectorOf(x, i).forEach((n, d) => (m[d] += n / mem.length));
        return m;
      });
    }
    return [0, 1, 2].map((k) => ids.filter((_, j) => assign[j] === k));
  }, [bible, x]);
  useEffect(() => {
    if (!groups) return;
    Promise.all(
      groups.map(async (g) => {
        // Each verse votes for its topics; a tie goes to the topic with more verses, which also passes over the index's misspellings.
        const tally = new Map<string, number>();
        for (const v of g) for (const { topic } of await topicsForVerse(v, 6)) tally.set(topic.name, (tally.get(topic.name) ?? 0) + 1 + topic.p.length / 1e6);
        const best = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Unnamed";
        // The index has misspelt twins ("sheperd" beside "shepherd"); name a theme by the better-attested spelling.
        const all = await loadTopics();
        const size = (n: string) => all.find((t) => t.name === n)?.p.length ?? 0;
        return all.filter((t) => oneEditApart(t.name, best) && t.p.length > size(best)).sort((a, b) => b.p.length - a.p.length)[0]?.name ?? best;
      }),
    ).then(setNames, () => setNames(groups.map(() => "Unnamed")));
  }, [groups]);
  return bible && groups ? { bible, groups, names: names ?? groups.map(() => "Naming") } : null;
}

/** A: the themes as three columns, each named, its notes under it. */
export function ThemeColumns() {
  const t = useThemes();
  if (!t) return <Waiting what="Reading your notes" />;
  return (
    <Frame page="Notebooks, sample notes">
      <p className="mb-4 font-garamond text-lg">What your notes keep returning to</p>
      <div className="grid gap-5 md:grid-cols-3">
        {t.groups.map((g, k) => (
          <div key={k} className="space-y-2">
            <h4 className="font-blackletter text-2xl capitalize">{t.names[k]}</h4>
            {g.map((v) => (
              <p key={v} className="font-garamond text-sm leading-snug">
                <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t.bible.label(v)}</span> {snippet(t.bible.text(v), 70)}
              </p>
            ))}
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** B: the notes on the chart of meaning, each theme ringed and named where its notes gather. */
export function ThemeMap() {
  const t = useThemes();
  const space = usePartsSpace();
  const canon = useCanon();
  if (!t || !space || !canon) return <Waiting what="Reading your notes" />;
  const p = space.proj;
  // Frame the notes with room round them; the rest of the Bible is the ground.
  const all = t.groups.flat();
  const xs = all.map((v) => p[v * 3]);
  const ys = all.map((v) => p[v * 3 + 1]);
  const cx0 = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy0 = (Math.min(...ys) + Math.max(...ys)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * (600 / 360)) * 1.6 || 1;
  const X = (x: number) => ((x - cx0) / span + 0.5) * 600;
  const Y = (y: number) => (0.5 - ((y - cy0) / span) * (600 / 360)) * 360;
  return (
    <Frame page="Notebooks, sample notes">
      <div className="relative h-[22rem]">
        <InkCanvas
          className="absolute inset-0 opacity-50"
          dot={2}
          deps={[space]}
          ink={(w, h) => {
            const g = new Float32Array(w * h);
            for (let i = 0; i < canon.length; i++) {
              if (!canon[i]) continue;
              const x = Math.floor((X(p[i * 3]) / 600) * w);
              const y = Math.floor((Y(p[i * 3 + 1]) / 360) * h);
              if (x >= 0 && y >= 0 && x < w && y < h) g[y * w + x]++;
            }
            let max = 0;
            for (const v of g) max = Math.max(max, v);
            for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(g[i] / max) * 0.6;
            return g;
          }}
        />
        <svg viewBox="0 0 600 360" className="absolute inset-0 size-full">
          {t.groups.map((g, k) => {
            const cx = g.reduce((s, v) => s + X(p[v * 3]), 0) / g.length;
            const cy = g.reduce((s, v) => s + Y(p[v * 3 + 1]), 0) / g.length;
            const r = Math.max(28, ...g.map((v) => Math.hypot(X(p[v * 3]) - cx, Y(p[v * 3 + 1]) - cy) + 14));
            return (
              <g key={k}>
                <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.8} className="fill-none stroke-foreground" strokeDasharray="1.5 3" />
                <text x={cx} y={cy - r * 0.8 - 6} textAnchor="middle" className="fill-foreground font-blackletter text-[18px] capitalize" style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 4 }}>
                  {t.names[k]}
                </text>
                {g.map((v) => (
                  <g key={v}>
                    <circle cx={X(p[v * 3])} cy={Y(p[v * 3 + 1])} r="3.5" className="fill-brand" />
                    <text x={X(p[v * 3]) + 6} y={Y(p[v * 3 + 1]) + 4} className="fill-foreground font-garamond text-[11px] italic" style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 3 }}>
                      {t.bible.label(v)}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

// ── 7. The palette: verses like what you typed ──────────────────────────────

function usePaletteQuery() {
  const [text, setText] = useState("peace that passes understanding");
  const [hits, setHits] = useState<number[]>([]);
  const [vec, setVec] = useState<Float32Array | null>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      if (text.trim().length < 3) return;
      Promise.all([semanticSearch(text, CANON, 6), embedText(text)]).then(([h, v]) => {
        if (!live) return;
        setHits(h.map((x) => x.verse));
        setVec(v);
      }, () => {});
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [text]);
  return { text, setText, hits, vec };
}

function PaletteShell({ q, children, wide }: { q: ReturnType<typeof usePaletteQuery>; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={cn("mx-auto overflow-hidden rounded-2xl bg-popover shadow-lg ring-1 ring-border", wide ? "max-w-3xl" : "max-w-xl")}>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Icon name="search" size="sm" className="text-muted-foreground" />
        <input value={q.text} onChange={(e) => q.setText(e.target.value)} className="flex-1 bg-transparent font-garamond text-lg outline-none" aria-label="Find a page, setting or command" />
      </div>
      {children}
    </div>
  );
}

const PaletteGroup = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="px-2 py-2">
    <p className="small-head px-2 pb-1 text-muted-foreground">{name}</p>
    {children}
  </div>
);

/** A: under the commands, a group of verses like what you typed, set less clearly as they go. */
export function PaletteList() {
  const bible = useBible();
  const q = usePaletteQuery();
  if (!bible) return <Waiting what="Opening the palette" />;
  return (
    <PaletteShell q={q}>
      <PaletteGroup name="Commands">
        <p className="rounded-md px-2 py-1.5 text-sm">Search: {q.text}</p>
      </PaletteGroup>
      <PaletteGroup name="Verses like this">
        {q.hits.map((v, n) => (
          <div key={v} className="rounded-md px-2 py-1.5 hover:bg-accent" style={{ opacity: clarity(n, q.hits.length) }}>
            <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{bible.label(v)}</span> <span className="font-garamond">{snippet(bible.text(v), 80)}</span>
          </div>
        ))}
      </PaletteGroup>
    </PaletteShell>
  );
}

/** B: the verses by reference on the left; on the right the first in full, and how your words were read. */
export function PalettePreview() {
  const bible = useBible();
  const q = usePaletteQuery();
  if (!bible) return <Waiting what="Opening the palette" />;
  return (
    <PaletteShell q={q} wide>
      <div className="grid grid-cols-[minmax(0,1fr)_17rem]">
        <PaletteGroup name="Verses like this">
          {q.hits.map((v, n) => (
            <p key={v} className={cn("rounded-md px-2 py-1.5 font-garamond", n === 0 && "bg-accent")} style={{ opacity: clarity(n, q.hits.length) }}>
              {bible.label(v)}
            </p>
          ))}
        </PaletteGroup>
        <div className="space-y-4 border-l border-border p-4">
          {q.hits[0] !== undefined && <VerseCard label={bible.label(q.hits[0])} text={bible.text(q.hits[0])} />}
          <div className="space-y-1">
            <p className="small-head text-muted-foreground">How your words were read</p>
            <Barcode vector={q.vec} className="h-16 w-full" />
          </div>
        </div>
      </div>
    </PaletteShell>
  );
}

// ── 8. Settings, Search by meaning: the finder waking ───────────────────────

function SettingsRow({ title, line, status, children }: { title: string; line: string; status: string; children: React.ReactNode }) {
  return (
    <Frame page="Settings, Machine help, Search by meaning">
      <div className="mb-4 flex items-start justify-between gap-6">
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{line}</p>
        </div>
        <span className="shrink-0 font-garamond text-lg">{status}</span>
      </div>
      {children}
    </Frame>
  );
}

/** The finder loading, and a way to see it again once it has. */
function useWaking() {
  const [state, setState] = useState<"waking" | "ready">("waking");
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    setState("waking");
    const t0 = performance.now();
    initSemantic().then(
      () => setTimeout(() => live && setState("ready"), Math.max(0, 1600 - (performance.now() - t0))),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [round]);
  return { state, again: () => setRound((r) => r + 1) };
}

/** A: 384 squares filling as the finder wakes, then showing how it reads John 1:1. */
export function WakingGrid() {
  const w = useWaking();
  const x = useVectors();
  const bible = useBible();
  const [fill, setFill] = useState(0);
  useEffect(() => {
    if (w.state !== "waking") return setFill(1);
    setFill(0);
    const t0 = performance.now();
    let raf = 0;
    const step = () => {
      setFill(Math.min(0.95, (performance.now() - t0) / 1500));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [w.state]);
  const john = x && bible ? vectorOf(x, at(bible, "John.1.1")) : null;
  // Waking: a square shows once its turn in a fixed shuffle comes.
  const shown = useMemo(() => (john ? john.map((n, i) => (((i * 97) % 384) / 384 < fill ? n : 0)) : null), [john, fill]);
  return (
    <SettingsRow title="Search by meaning" line="Finds verses by what they say, on this computer." status={w.state === "ready" ? "Ready" : "Waking"}>
      <Barcode vector={w.state === "ready" ? john : shown} className="h-28 w-full" label="How John 1:1 is read: 384 numbers as squares" />
      <div className="mt-2 flex items-center justify-between">
        <p className="font-garamond text-sm italic text-muted-foreground">{w.state === "ready" ? "John 1:1, as it reads it." : "Reading the verses in."}</p>
        <Button variant="ghost" size="sm" onClick={w.again}>
          Wake it again
        </Button>
      </div>
    </SettingsRow>
  );
}

/** A small lattice of layers, lit as a pulse passes up through it: twelve reading layers, cosmetic. */
function latticeWorld(T: typeof import("three"), pulse: () => number) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 0.05, 50);
  camera.position.set(0, 0, 4.4);
  const root = new T.Group();
  scene.add(root);
  const L = 12;
  const N = 9;
  const nodes: THREE_Pt[] = [];
  type THREE_Pt = { x: number; y: number; z: number; layer: number };
  for (let l = 0; l < L; l++)
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      nodes.push({ x: Math.cos(a) * 0.7, y: (l - (L - 1) / 2) * 0.2, z: Math.sin(a) * 0.7, layer: l });
    }
  const pos: number[] = [];
  for (const n of nodes) pos.push(n.x, n.y, n.z);
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const colours = new Float32Array(nodes.length * 3);
  pg.setAttribute("color", new T.BufferAttribute(colours, 3));
  root.add(new T.Points(pg, new T.PointsMaterial({ size: 0.09, vertexColors: true, sizeAttenuation: true })));
  const lines: number[] = [];
  for (let l = 0; l < L - 1; l++)
    for (let k = 0; k < N; k++)
      for (const j of [k, (k + 2) % N, (k + N - 2) % N]) {
        const a = nodes[l * N + k];
        const b = nodes[(l + 1) * N + j];
        lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
  const lg = new T.BufferGeometry();
  lg.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  root.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x666666, transparent: true, opacity: 0.5 })));
  return {
    scene,
    camera,
    root,
    tick: (t: number) => {
      const at = pulse() < 0 ? -10 : ((t / 900) % 1.4) * L;
      nodes.forEach((n, i) => {
        const g = 0.35 + 0.65 * Math.exp(-((n.layer - at) ** 2) / 1.5);
        colours[i * 3] = colours[i * 3 + 1] = colours[i * 3 + 2] = g;
      });
      pg.attributes.color.needsUpdate = true;
    },
  };
}

/** B: a lattice of twelve layers, a pulse climbing it while the finder wakes, still once it has. */
export function WakingLattice() {
  const w = useWaking();
  const waking = w.state === "waking";
  return (
    <SettingsRow title="Search by meaning" line="Finds verses by what they say, on this computer." status={waking ? "Waking" : "Ready"}>
      <DitherGL label="Twelve layers of reading, a pulse climbing them while the finder wakes" className="h-56" dot={2} gain={1.6} spin={0.12} deps={[waking]} build={(T) => latticeWorld(T, () => (waking ? 1 : -1))} />
      <div className="mt-2 flex justify-end">
        <Button variant="ghost" size="sm" onClick={w.again}>
          Wake it again
        </Button>
      </div>
    </SettingsRow>
  );
}

// ── 9. Settings, Machine help: the chapter's plate ──────────────────────────

function ChapterHead({ children }: { children: React.ReactNode }) {
  return (
    <Frame page="Settings, the head of Machine help">
      <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <p className="font-garamond text-sm tracking-wide text-muted-foreground">III</p>
          <h3 className="font-blackletter text-5xl">Machine help</h3>
          <p className="mt-2 max-w-sm font-garamond text-lg italic text-muted-foreground">What finds verses by meaning, what ranks them, and what it may send.</p>
        </div>
        {children}
      </div>
    </Frame>
  );
}

/** A: an engraved model of the reader: tablets stacked twelve high, a sentence's pieces rising into them. */
export function PlateEncoder() {
  return (
    <ChapterHead>
      <DitherGL
        label="Twelve stacked tablets, the layers that read a sentence"
        className="h-72"
        dot={2}
        gain={1.1}
        lift={10}
        spin={0.1}
        build={(T) => {
          const scene = new T.Scene();
          const camera = new T.PerspectiveCamera(32, 1, 0.05, 50);
          camera.position.set(0, 0.2, 5);
          const root = new T.Group();
          scene.add(root);
          scene.add(new T.AmbientLight(0xffffff, 0.15));
          const key = new T.DirectionalLight(0xffffff, 1.1);
          key.position.set(-2, 3, 3);
          scene.add(key);
          const mat = new T.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.85 });
          for (let l = 0; l < 12; l++) {
            const m = new T.Mesh(new T.BoxGeometry(1.5, 0.045, 0.95), mat);
            m.position.y = (l - 5.5) * 0.2;
            root.add(m);
          }
          const pill = new T.MeshStandardMaterial({ color: 0xbbbbbb, roughness: 0.8 });
          for (let k = 0; k < 7; k++) {
            const m = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.5, 8), pill);
            m.position.set((k - 3) * 0.2, -1.35, 0.2);
            root.add(m);
          }
          return { scene, camera, root };
        }}
      />
    </ChapterHead>
  );
}

/** B: the plate is a verse's 384 numbers, engraved as a band, with the verse under it. */
export function PlateBarcode() {
  const x = useVectors();
  const bible = useBible();
  if (!x || !bible) return <Waiting what="Reading John 1:1" />;
  const i = at(bible, "John.1.1");
  return (
    <ChapterHead>
      <figure className="space-y-2">
        <Barcode vector={vectorOf(x, i)} className="h-40 w-full" label="John 1:1 as 384 numbers" />
        <figcaption className="text-center font-garamond text-sm italic text-muted-foreground">{bible.text(i)} John 1:1, as the finder reads it.</figcaption>
      </figure>
    </ChapterHead>
  );
}

// ── 10. The Lab's front page ────────────────────────────────────────────────

/** A: each room a card with a live drawing of its own data. */
export function LabCards() {
  const bible = useBible();
  const space = usePartsSpace();
  const canon = useCanon();
  const z = useMemo(() => (bible ? zipf(bible.t) : null), [bible]);
  if (!bible || !space || !canon || !z) return <Waiting what="Opening the Lab" />;
  const p = space.proj;
  const letters = lettersOf(bible.t.chapter("Gen", 1).map((v) => v.text).join(" ")).slice(0, 18 * 10);
  const card = (title: string, gist: string, drawing: React.ReactNode) => (
    <div className="flex flex-col gap-3 rounded-xl bg-card/40 p-4 ring-1 ring-border/60">
      <div className="h-36">{drawing}</div>
      <h4 className="font-garamond text-xl leading-tight">{title}</h4>
      <p className="font-garamond text-sm italic text-muted-foreground">{gist}</p>
    </div>
  );
  return (
    <Frame page="The Lab, front page">
      <div className="mb-5 flex items-center gap-4">
        <RoseMark label="BibleLM" dot={2} className="size-16" />
        <h3 className="font-blackletter text-5xl">The Lab</h3>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {card(
          "Zipf's law",
          "how words are spent",
          <InkCanvas
            className="size-full"
            dot={2}
            deps={[z]}
            ink={(w, h) => {
              const g = new Float32Array(w * h);
              const lx = Math.log(z.ranks.length);
              const ly = Math.log(z.ranks[0]);
              z.ranks.forEach((c, r) => {
                const x = Math.floor((Math.log(r + 1) / lx) * (w - 1));
                const y = Math.floor((1 - Math.log(c) / ly) * (h - 1));
                for (let d = 0; d < 2; d++) if (y + d < h) g[(y + d) * w + x] = 1;
              });
              return g;
            }}
          />,
        )}
        {card(
          "Bible codes",
          "chance, counted honestly",
          <div className="grid size-full grid-cols-[repeat(18,minmax(0,1fr))] content-center font-mono text-[0.6rem] leading-tight text-muted-foreground">
            {[...letters].map((c, i) => (
              <span key={i} className={cn("text-center", i % 19 === 4 && i < 140 && "text-brand")}>
                {c}
              </span>
            ))}
          </div>,
        )}
        {card(
          "The space of meaning",
          "every verse placed by what it says",
          <InkCanvas
            className="size-full"
            dot={2}
            deps={[space]}
            ink={(w, h) => {
              const g = new Float32Array(w * h);
              for (let i = 0; i < canon.length; i++) {
                if (!canon[i]) continue;
                const x = Math.floor((p[i * 3] / 2.4 + 0.5) * w);
                const y = Math.floor((0.5 - p[i * 3 + 1] / 2.4) * h);
                if (x >= 0 && y >= 0 && x < w && y < h) g[y * w + x]++;
              }
              let max = 0;
              for (const v of g) max = Math.max(max, v);
              for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(g[i] / max) * 1.4;
              return g;
            }}
          />,
        )}
        {card(
          "Retrieval",
          "how the finders find",
          <div className="flex size-full flex-col justify-center gap-1.5">
            {[0.95, 0.8, 0.62, 0.45, 0.3].map((o, n) => (
              <span key={n} className="h-2 rounded-full bg-foreground" style={{ opacity: o, width: `${90 - n * 12}%` }} />
            ))}
          </div>,
        )}
      </div>
    </Frame>
  );
}

/** B: the front page's plate is the space of meaning itself, turning, the title over its foot. */
export function LabHero() {
  const space = usePartsSpace();
  const canon = useCanon();
  if (!space || !canon) return <Waiting what="Opening the Lab" className="h-[30rem]" />;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-background ring-1 ring-border">
      <DitherGL label="Every verse of the Bible placed by meaning, turning slowly" className="h-[30rem]" dot={2} gain={1.4} spin={0.05} deps={[space]} build={(T) => cloudWorld(T, space.proj, 3, canon, { size: 0.01, opacity: 0.22, z: 2.6 })} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/80 to-transparent px-8 pb-7 pt-24">
        <div className="flex items-center gap-5">
          <RoseMark label="BibleLM" dot={2} className="size-24" />
          <h3 className="font-blackletter text-7xl">The Lab</h3>
        </div>
        <p className="mt-3 max-w-xl font-garamond text-lg leading-snug">Every verse of the Bible, placed by what it says. Small lessons in what numbers can and cannot find in a text.</p>
        <p className="mt-3 font-garamond text-sm uppercase tracking-[0.18em] text-muted-foreground">Zipf's law · Bible codes · The space of meaning · The web · Retrieval</p>
      </div>
    </div>
  );
}

