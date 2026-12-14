// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Three rooms of the Lab on the space search works in: the space of meaning
// (every verse placed by its embedding), the web of Scripture (the cross
// references as arches over the canon), and how a sentence becomes a place
// (the finder taken apart, station by station, and a bench for two
// sentences). All of it real: the embeddings search uses, the reader-voted
// references, real verses with references. No numbers or scores are printed;
// nearness is drawn. The flat chart and the chord (MeaningMap, BookChord)
// were the other versions on the compare page and stay for it.

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, cn, Icon, Input } from "@nexis/design";
import { Choice } from "@/app/controls";
import { BOOKS, bookName, type Shelf } from "@/lib/canon";
import { genreOf } from "@/lib/jev";
import { between, embedText, semanticSearch } from "@/lib/semantic";
import { chapterArcs, loadGraph, type Graph } from "@/lib/xrefs";
import { DitherGL, type ToScreen } from "@/art/DitherGL";
import { Barcode, clarity, cloudWorld, InkCanvas, mark, pick, VerseCard } from "@/art/ml";
import { nearest, useBible, useCanon, useLoaded, usePartsSpace, useVectors, type Bible, type Space } from "@/lib/space";

const CANON = new Set<Shelf>(["protestant"]);

function Waiting({ what, className }: { what: string; className?: string }) {
  return <div className={cn("grid h-[36rem] place-items-center rounded-2xl font-garamond italic text-muted-foreground ring-1 ring-border", className)}>{what}</div>;
}

/** A search box that runs the finder: its hits in order, and where the query itself lands. */
function useFinder(space: Space | undefined, first: string, k = 16) {
  const [text, setText] = useState(first);
  const [hits, setHits] = useState<number[]>([]);
  const [at, setAt] = useState<number[] | null>(null);
  const [vector, setVector] = useState<Float32Array | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (q = text) => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      const [h, v] = await Promise.all([semanticSearch(q, CANON, k), embedText(q)]);
      setHits(h.map((x) => x.verse));
      setVector(v);
      if (space) setAt(space.place(v));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (space) run(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space]);
  return { text, setText, hits, at, vector, busy, run };
}

function FinderBox({ f, placeholder = "Search by meaning" }: { f: ReturnType<typeof useFinder>; placeholder?: string }) {
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        f.run();
      }}
    >
      <Input value={f.text} onChange={(e) => f.setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="flex-1" />
      <Button type="submit" variant="secondary" disabled={f.busy}>
        <Icon name="search" /> Find
      </Button>
    </form>
  );
}

/** A picked verse and the few nearest it in meaning, each a way on. */
function Kin({ i, bible, onPick }: { i: number; bible: Bible; onPick: (i: number) => void }) {
  const x = useVectors();
  const canon = useCanon();
  const kin = useMemo(() => (x && canon ? nearest(x, i, 5, (j) => !!canon[j]) : []), [x, canon, i]);
  return (
    <div className="space-y-4">
      <VerseCard label={bible.label(i)} text={bible.text(i)} />
      {kin.length > 0 && (
        <div className="space-y-1.5">
          <p className="small-head text-muted-foreground">Nearest in meaning</p>
          {kin.map((k, n) => (
            <button key={k.verse} type="button" onClick={() => onPick(k.verse)} className="block w-full text-left font-garamond text-sm leading-snug hover:text-brand" style={{ opacity: clarity(n, kin.length) }}>
              <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{bible.label(k.verse)}</span> {bible.text(k.verse).slice(0, 90)}
              {bible.text(k.verse).length > 90 ? "…" : ""}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Where the larger books' verses gather on average, to name them on the drawings. */
function useBookCentres(space: Space | undefined, bible: Bible | undefined, canon: Uint8Array | undefined, count = 14) {
  return useMemo(() => {
    if (!space || !bible || !canon) return [];
    const sum = new Map<string, [number, number, number, number]>();
    for (let i = 0; i < canon.length; i++) {
      if (!canon[i]) continue;
      const b = bible.book(i);
      const s = sum.get(b) ?? [0, 0, 0, 0];
      s[0] += space.proj[i * 3];
      s[1] += space.proj[i * 3 + 1];
      s[2] += space.proj[i * 3 + 2];
      s[3]++;
      sum.set(b, s);
    }
    return [...sum]
      .sort((a, b) => b[1][3] - a[1][3])
      .slice(0, count)
      .map(([b, s]) => ({ b, at: [s[0] / s[3], s[1] / s[3], s[2] / s[3]] as [number, number, number] }));
  }, [space, bible, canon, count]);
}

const GENRES = ["Law", "History", "Wisdom", "Prophets", "Gospels", "Letters", "Apocalyptic"];

// ── 1. the space of meaning ─────────────────────────────────────────────────

/** A: every verse a point in three dimensions, turning, dithered; a search lights its verses and draws a line from where it lands. */
export function MeaningCloud() {
  const space = usePartsSpace();
  const bible = useBible();
  const canon = useCanon();
  const f = useFinder(space, "the Lord is my shepherd");
  const [picked, setPicked] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [genre, setGenre] = useState("none");
  const ids = useRef<number[]>([]);
  const lastPick = useRef(0);
  const centres = useBookCentres(space, bible, canon, 12);
  const genreIds = useMemo(() => {
    if (!bible || !canon || genre === "none") return [];
    const out: number[] = [];
    for (let i = 0; i < canon.length; i++) if (canon[i] && genreOf(bible.book(i)) === genre) out.push(i);
    return out;
  }, [bible, canon, genre]);
  if (!space || !bible || !canon) return <Waiting what="Placing 31,102 verses" />;
  const p = space.proj;
  const at = (i: number): [number, number, number] => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  const shown = picked ?? hover ?? f.hits[0];
  return (
    <div className="grid gap-4 rounded-2xl bg-background p-4 ring-1 ring-border lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-64 flex-1">
            <FinderBox f={f} />
          </div>
          <Choice label="Light a part of the Bible" value={genre} options={[{ value: "none", label: "No part lit" }, ...GENRES.map((g) => ({ value: g, label: g }))]} onChange={setGenre} />
        </div>
        <DitherGL
          label="Every verse of the Bible as a point, placed by its meaning"
          className="h-[38rem] rounded-xl bg-background"
          dot={2}
          gain={1.5}
          deps={[space]}
          build={(T) => {
            const w = cloudWorld(T, p, 3, canon, { size: 0.01, opacity: 0.2 });
            ids.current = w.points;
            return w;
          }}
          onHover={(x, y, to) => {
            const now = performance.now();
            if (now - lastPick.current < 40) return;
            lastPick.current = now;
            setHover(pick(ids.current, at, to, x, y, 6));
          }}
          onClick={(x, y, to) => setPicked(pick(ids.current, at, to, x, y, 8))}
          overlay={(ctx, to, _w, _h, accent, ink) => {
            ctx.font = "italic 14px 'EB Garamond Variable', 'EB Garamond', serif";
            ctx.textAlign = "center";
            ctx.fillStyle = ink;
            ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--background");
            ctx.lineWidth = 4;
            for (const c of centres) {
              const s = to(...c.at);
              if (!s) continue;
              ctx.strokeText(bookName(c.b), s[0], s[1]);
              ctx.fillText(bookName(c.b), s[0], s[1]);
            }
            ctx.textAlign = "start";
            ctx.globalAlpha = 0.6;
            ctx.fillStyle = accent;
            for (const i of genreIds) {
              const s = to(...at(i));
              if (s) ctx.fillRect(s[0] - 1, s[1] - 1, 2, 2);
            }
            ctx.globalAlpha = 1;
            const q = f.at && to(f.at[0], f.at[1], f.at[2]);
            f.hits.forEach((h, n) => {
              const s = to(...at(h));
              if (!s) return;
              if (q) {
                ctx.globalAlpha = 0.35 * clarity(n, f.hits.length);
                ctx.strokeStyle = accent;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(q[0], q[1]);
                ctx.lineTo(s[0], s[1]);
                ctx.stroke();
                ctx.globalAlpha = 1;
              }
              mark(ctx, s[0], s[1], accent, 3, n < 3 ? bible.label(h) : undefined, ink);
            });
            if (q) {
              ctx.strokeStyle = accent;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(q[0] - 6, q[1]);
              ctx.lineTo(q[0] + 6, q[1]);
              ctx.moveTo(q[0], q[1] - 6);
              ctx.lineTo(q[0], q[1] + 6);
              ctx.stroke();
            }
            if (hover !== null) {
              const s = to(...at(hover));
              if (s) mark(ctx, s[0], s[1], ink, 5, bible.label(hover), ink);
            }
          }}
        />
        <p className="font-garamond text-sm italic text-muted-foreground">Drag to turn it, scroll to come nearer, click a point to read it. The cross is where your words land; the rings are the verses found.</p>
      </div>
      <aside className="space-y-4 lg:pt-14">{shown !== undefined && shown !== null && <Kin i={shown} bible={bible} onPick={setPicked} />}</aside>
    </div>
  );
}

/** B: the same space flat, as a printed chart: density in dots, the larger books named where their verses gather. */
export function MeaningMap() {
  const space = usePartsSpace();
  const bible = useBible();
  const canon = useCanon();
  const f = useFinder(space, "the Lord is my shepherd");
  const [picked, setPicked] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const X = (x: number) => (x / 2.2 + 0.5) * 1000;
  const Y = (y: number) => (0.5 - y / 2.2) * 640;
  const labels = useBookCentres(space, bible, canon, 12).map((c) => ({ b: c.b, x: X(c.at[0]), y: Y(c.at[1]) }));
  if (!space || !bible || !canon) return <Waiting what="Placing 31,102 verses" />;
  const p = space.proj;
  const shown = picked ?? f.hits[0];
  return (
    <div className="grid gap-4 rounded-2xl bg-background p-4 ring-1 ring-border lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-3">
        <FinderBox f={f} />
        <div
          ref={box}
          className="relative h-[38rem] cursor-crosshair"
          onClick={(e) => {
            const r = box.current!.getBoundingClientRect();
            const mx = ((e.clientX - r.left) / r.width) * 1000;
            const my = ((e.clientY - r.top) / r.height) * 640;
            let best = -1;
            let bd = Infinity;
            for (let i = 0; i < canon.length; i++) {
              if (!canon[i]) continue;
              const d = (X(p[i * 3]) - mx) ** 2 + (Y(p[i * 3 + 1]) - my) ** 2;
              if (d < bd) {
                bd = d;
                best = i;
              }
            }
            if (best >= 0) setPicked(best);
          }}
        >
          <InkCanvas
            className="absolute inset-0"
            dot={2}
            label="Every verse of the Bible as a dot on a chart, placed by its meaning"
            deps={[space]}
            ink={(w, h) => {
              const g = new Float32Array(w * h);
              for (let i = 0; i < canon.length; i++) {
                if (!canon[i]) continue;
                const x = Math.floor((X(p[i * 3]) / 1000) * w);
                const y = Math.floor((Y(p[i * 3 + 1]) / 640) * h);
                if (x >= 0 && y >= 0 && x < w && y < h) g[y * w + x]++;
              }
              let max = 0;
              for (const v of g) max = Math.max(max, v);
              for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(g[i] / max) * 1.3;
              return g;
            }}
          />
          <svg viewBox="0 0 1000 640" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
            {labels.map((l) => (
              <text key={l.b} x={l.x} y={l.y} textAnchor="middle" className="fill-foreground font-garamond text-[15px] italic" style={{ paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 4 }}>
                {bookName(l.b)}
              </text>
            ))}
            {f.hits.map((h, n) => (
              <circle key={h} cx={X(p[h * 3])} cy={Y(p[h * 3 + 1])} r={5} className="fill-none stroke-brand" strokeWidth={1.5} opacity={clarity(n, f.hits.length)} />
            ))}
            {f.at && (
              <g className="stroke-brand" strokeWidth={2}>
                <line x1={X(f.at[0]) - 8} x2={X(f.at[0]) + 8} y1={Y(f.at[1])} y2={Y(f.at[1])} />
                <line x1={X(f.at[0])} x2={X(f.at[0])} y1={Y(f.at[1]) - 8} y2={Y(f.at[1]) + 8} />
              </g>
            )}
            {picked !== null && <circle cx={X(p[picked * 3])} cy={Y(p[picked * 3 + 1])} r={7} className="fill-none stroke-foreground" strokeWidth={1.5} />}
          </svg>
        </div>
        <p className="font-garamond text-sm italic text-muted-foreground">Darker where more verses gather. Click anywhere to read the verse nearest; the cross is where your words land.</p>
      </div>
      <aside className="space-y-4 lg:pt-14">{shown !== undefined && <Kin i={shown} bible={bible} onPick={setPicked} />}</aside>
    </div>
  );
}

// ── 2. the web of Scripture ─────────────────────────────────────────────────

/** The 66 books' chapters in order, each verse's chapter, and the strongest chapter-to-chapter links. */
export function useWeb(limit: number) {
  const bible = useBible();
  const g = useLoaded<Graph>(loadGraph);
  return useMemo(() => {
    if (!bible || !g) return null;
    const canon = new Set(BOOKS.filter((b) => b.shelf === "protestant").map((b) => b.osis));
    const chapters: { book: string; chapter: number; verses: number }[] = [];
    const key = new Map<string, number>();
    const chapterOf = new Int32Array(bible.index.refs.length).fill(-1);
    bible.index.refs.forEach((r, i) => {
      const [b, c] = r.split(".");
      if (!canon.has(b)) return;
      const k = `${b}.${c}`;
      let n = key.get(k);
      if (n === undefined) {
        n = chapters.length;
        key.set(k, n);
        chapters.push({ book: b, chapter: +c, verses: 0 });
      }
      chapters[n].verses++;
      chapterOf[i] = n;
    });
    return { chapters, arcs: chapterArcs(g, chapterOf, limit) };
  }, [bible, g, limit]);
}

/** Where the divisions of the canon begin, to name them round the ring. */
const DIVISIONS: [string, string][] = [
  ["Gen", "The Law"],
  ["Josh", "History"],
  ["Job", "Wisdom"],
  ["Isa", "The Prophets"],
  ["Matt", "The Gospels"],
  ["Acts", "Acts"],
  ["Rom", "The Letters"],
  ["Rev", "Revelation"],
];

/** A: the canon as a ring of 1,189 chapters, its strongest links arching over it, higher the further they reach. */
export function WebRing() {
  const web = useWeb(1800);
  const [book, setBook] = useState<string | null>(null);
  const lastPick = useRef(0);
  if (!web) return <Waiting what="Gathering 340,000 references" />;
  const { chapters, arcs } = web;
  const C = chapters.length;
  const ang = (k: number) => (k / C) * Math.PI * 2 - Math.PI / 2;
  const ringAt = (k: number): [number, number, number] => [Math.cos(ang(k)), 0, Math.sin(ang(k))];
  const curve = (a: number, b: number, n = 18): [number, number, number][] => {
    const pa = ringAt(a);
    const pb = ringAt(b);
    const reach = Math.min(Math.abs(a - b), C - Math.abs(a - b)) / (C / 2);
    const c: [number, number, number] = [(pa[0] + pb[0]) * 0.25, 0.1 + reach * 1.1, (pa[2] + pb[2]) * 0.25];
    return Array.from({ length: n + 1 }, (_, s) => {
      const t = s / n;
      const u = 1 - t;
      return [u * u * pa[0] + 2 * u * t * c[0] + t * t * pb[0], u * u * pa[1] + 2 * u * t * c[1] + t * t * pb[1], u * u * pa[2] + 2 * u * t * c[2] + t * t * pb[2]];
    });
  };
  const max = arcs[0]?.[2] ?? 1;
  const mine = book ? arcs.filter(([a, b]) => chapters[a].book === book || chapters[b].book === book).slice(0, 120) : [];
  const partners = book
    ? [...mine.reduce((m, [a, b, w]) => {
        const o = chapters[a].book === book ? chapters[b].book : chapters[a].book;
        if (o !== book) m.set(o, (m.get(o) ?? 0) + w);
        return m;
      }, new Map<string, number>())]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 6)
    : [];
  return (
    <div className="grid gap-4 rounded-2xl bg-background p-4 ring-1 ring-border lg:grid-cols-[minmax(0,1fr)_18rem]">
      <DitherGL
        label="The chapters of the Bible in a ring, the cross references between them arching over it"
        className="h-[40rem]"
        dot={2}
        gain={1.1}
        spin={0.03}
        deps={[web]}
        build={(T) => {
          const scene = new T.Scene();
          const camera = new T.PerspectiveCamera(36, 1, 0.05, 50);
          camera.position.set(0, 0.2, 2.7);
          const root = new T.Group();
          scene.add(root);
          const pos: number[] = [];
          const col: number[] = [];
          for (const [a, b, w] of arcs) {
            const pts = curve(a, b, 14);
            const g = 0.25 + 0.75 * Math.sqrt(w / max);
            for (let s = 0; s < pts.length - 1; s++) {
              pos.push(...pts[s], ...pts[s + 1]);
              col.push(g, g, g, g, g, g);
            }
          }
          const geo = new T.BufferGeometry();
          geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
          geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
          root.add(new T.LineSegments(geo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14, blending: T.AdditiveBlending, depthWrite: false })));
          // The ring itself, and a tick where each book begins.
          const ring: number[] = [];
          for (let k = 0; k < C; k++) {
            ring.push(...ringAt(k), ...ringAt((k + 1) % C));
            if (k === 0 || chapters[k].book !== chapters[k - 1].book) {
              const p = ringAt(k);
              ring.push(p[0], -0.04, p[2], p[0], 0.04, p[2]);
            }
          }
          const rg = new T.BufferGeometry();
          rg.setAttribute("position", new T.Float32BufferAttribute(ring, 3));
          root.add(new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xffffff })));
          return { scene, camera, root };
        }}
        onHover={(x, y, to) => {
          const now = performance.now();
          if (now - lastPick.current < 50) return;
          lastPick.current = now;
          const k = pick(
            chapters.map((_, i) => i),
            ringAt,
            to,
            x,
            y,
            14,
          );
          setBook(k === null ? null : chapters[k].book);
        }}
        overlay={(ctx, to: ToScreen, _w, _h, accent, ink) => {
          ctx.font = "italic 14px 'EB Garamond Variable', 'EB Garamond', serif";
          ctx.fillStyle = ink;
          for (const [b, name] of DIVISIONS) {
            const k = chapters.findIndex((c) => c.book === b);
            const p = ringAt(k);
            const s = to(p[0] * 1.12, 0, p[2] * 1.12);
            if (s) ctx.fillText(name, s[0] - 20, s[1] + 4);
          }
          if (!book) return;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.1;
          for (const [a, b, w] of mine) {
            ctx.globalAlpha = 0.25 + 0.6 * Math.sqrt(w / max);
            ctx.beginPath();
            curve(a, b, 18).forEach((pt, i) => {
              const s = to(...pt);
              if (!s) return;
              if (i) ctx.lineTo(s[0], s[1]);
              else ctx.moveTo(s[0], s[1]);
            });
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }}
      />
      <aside className="space-y-3 lg:pt-6">
        {book ? (
          <>
            <h3 className="font-blackletter text-4xl">{bookName(book)}</h3>
            <p className="small-head text-muted-foreground">Read most often with</p>
            {partners.map(([b], n) => (
              <p key={b} className="font-garamond text-lg" style={{ opacity: clarity(n, partners.length) }}>
                {bookName(b)}
              </p>
            ))}
          </>
        ) : (
          <p className="font-garamond italic text-muted-foreground">Point at the ring to light a book's references. The higher an arch, the further it reaches across the canon; the darker, the more readers have joined those chapters.</p>
        )}
      </aside>
    </div>
  );
}

/** B: the 66 books round a circle, a ribbon between each pair as wide as the references joining them, engraved flat. */
export function BookChord() {
  const web = useWeb(12000);
  const [book, setBook] = useState<string | null>(null);
  const data = useMemo(() => {
    if (!web) return null;
    const books: { b: string; verses: number }[] = [];
    for (const c of web.chapters) {
      const last = books[books.length - 1];
      if (last?.b === c.book) last.verses += c.verses;
      else books.push({ b: c.book, verses: c.verses });
    }
    const total = books.reduce((n, b) => n + b.verses, 0);
    let acc = 0;
    const span = new Map<string, [number, number]>();
    for (const b of books) {
      const a0 = (acc / total) * Math.PI * 2;
      acc += b.verses;
      span.set(b.b, [a0, (acc / total) * Math.PI * 2]);
    }
    const pairs = new Map<string, number>();
    for (const [a, b, w] of web.arcs) {
      const x = web.chapters[a].book;
      const y = web.chapters[b].book;
      if (x === y) continue;
      const k = x < y ? `${x}|${y}` : `${y}|${x}`;
      pairs.set(k, (pairs.get(k) ?? 0) + w);
    }
    const list = [...pairs].map(([k, w]) => [...k.split("|"), w] as [string, string, number]).sort((p, q) => q[2] - p[2]).slice(0, 700);
    return { books, span, list, max: list[0]?.[2] ?? 1 };
  }, [web]);
  if (!data) return <Waiting what="Gathering 340,000 references" />;
  const mid = (b: string) => {
    const s = data.span.get(b)!;
    return (s[0] + s[1]) / 2 - Math.PI / 2;
  };
  const pt = (a: number, r: number) => [500 + Math.cos(a) * r, 500 + Math.sin(a) * r] as const;
  const ribbon = (x: string, y: string) => {
    const [ax, ay] = pt(mid(x), 400);
    const [bx, by] = pt(mid(y), 400);
    return `M${ax},${ay} Q500,500 ${bx},${by}`;
  };
  return (
    <div className="grid gap-4 rounded-2xl bg-background p-4 ring-1 ring-border lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="relative mx-auto aspect-square w-full max-w-[40rem]">
        <InkCanvas
          className="absolute inset-0"
          dot={1.5}
          label="The books of the Bible round a circle, ribbons between those that cite each other"
          deps={[data]}
          ink={(w, h) => {
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            const x = c.getContext("2d")!;
            x.scale(w / 1000, h / 1000);
            x.strokeStyle = "#000";
            for (const [p, q, wt] of data.list) {
              x.globalAlpha = 0.08 + 0.5 * Math.sqrt(wt / data.max);
              x.lineWidth = 0.5 + 6 * Math.sqrt(wt / data.max);
              x.stroke(new Path2D(ribbon(p, q)));
            }
            x.globalAlpha = 1;
            x.lineWidth = 10;
            for (const [b, [a0, a1]] of data.span) {
              x.beginPath();
              x.arc(500, 500, 418, a0 - Math.PI / 2 + 0.004, a1 - Math.PI / 2 - 0.004);
              x.stroke();
              void b;
            }
            const px = x.getImageData(0, 0, w, h).data;
            const a = new Float32Array(w * h);
            for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3] / 255;
            return a;
          }}
        />
        <svg viewBox="0 0 1000 1000" className="absolute inset-0 size-full">
          {data.books.map(({ b }) => {
            const s = data.span.get(b)!;
            const [x0, y0] = pt(s[0] - Math.PI / 2, 470);
            const [x1, y1] = pt(s[1] - Math.PI / 2, 470);
            const [lx, ly] = pt(mid(b), 448);
            const big = s[1] - s[0] > 0.05;
            return (
              <g key={b} onMouseEnter={() => setBook(b)} onMouseLeave={() => setBook(null)}>
                <path d={`M500,500 L${x0},${y0} A470,470 0 0 1 ${x1},${y1} Z`} fill="transparent" />
                {big && (
                  <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className={cn("font-garamond text-[17px] italic", book === b ? "fill-brand" : "fill-muted-foreground")}>
                    {b}
                  </text>
                )}
              </g>
            );
          })}
          {book &&
            data.list
              .filter(([p, q]) => p === book || q === book)
              .slice(0, 40)
              .map(([p, q, w]) => <path key={p + q} d={ribbon(p, q)} className="pointer-events-none fill-none stroke-brand" strokeWidth={0.6 + 5 * Math.sqrt(w / data.max)} opacity={0.7} />)}
        </svg>
      </div>
      <aside className="space-y-3 lg:pt-6">
        {book ? (
          <>
            <h3 className="font-blackletter text-4xl">{bookName(book)}</h3>
            <p className="small-head text-muted-foreground">Read most often with</p>
            {data.list
              .filter(([p, q]) => p === book || q === book)
              .slice(0, 6)
              .map(([p, q], n) => (
                <p key={p + q} className="font-garamond text-lg" style={{ opacity: clarity(n, 6) }}>
                  {bookName(p === book ? q : p)}
                </p>
              ))}
          </>
        ) : (
          <p className="font-garamond italic text-muted-foreground">Point at a book to light the books it is read with. A ribbon is as wide as the references readers have joined between them.</p>
        )}
      </aside>
    </div>
  );
}

// ── 3. how a sentence becomes a place ───────────────────────────────────────

type Tokenizer = { tokenize: (t: string) => string[] };
let tokenizer: Promise<Tokenizer> | null = null;
/** The same word pieces the finder cuts a query into, from the local files search already uses. */
function loadTokenizer(): Promise<Tokenizer> {
  tokenizer ??= import("@huggingface/transformers").then(async ({ AutoTokenizer, env }) => {
    env.allowRemoteModels = false;
    env.allowLocalModels = true;
    env.localModelPath = `${new URL(`${import.meta.env.BASE_URL}models/`, location.origin)}`;
    const json = await (await fetch(`${import.meta.env.BASE_URL}data/embeddings.json`)).json();
    return (await AutoTokenizer.from_pretrained(json.model)) as unknown as Tokenizer;
  });
  return tokenizer;
}

function Station({ n, title, line, children }: { n: string; title: string; line: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-border/70 py-6 md:grid-cols-[13rem_minmax(0,1fr)]">
      <header className="space-y-1">
        <p className="font-blackletter text-4xl leading-none text-muted-foreground">{n}</p>
        <h3 className="font-garamond text-2xl leading-tight">{title}</h3>
        <p className="font-garamond text-sm italic leading-snug text-muted-foreground">{line}</p>
      </header>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** The query's place among the verses: the cloud, the query's cross, a line to each verse found. */
function QueryCloud({ space, canon, bible, f, className }: { space: Space; canon: Uint8Array; bible: Bible; f: ReturnType<typeof useFinder>; className?: string }) {
  const p = space.proj;
  const at = (i: number): [number, number, number] => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  return (
    <DitherGL
      label="Where the words land among the verses"
      className={className}
      dot={2}
      gain={1.5}
      deps={[space]}
      build={(T) => cloudWorld(T, p, 3, canon, { size: 0.01, opacity: 0.2 })}
      overlay={(ctx, to, _w, _h, accent, ink) => {
        const q = f.at && to(f.at[0], f.at[1], f.at[2]);
        f.hits.slice(0, 12).forEach((h, n) => {
          const s = to(...at(h));
          if (!s) return;
          if (q) {
            ctx.globalAlpha = 0.5 * clarity(n, 12);
            ctx.strokeStyle = accent;
            ctx.beginPath();
            ctx.moveTo(q[0], q[1]);
            ctx.lineTo(s[0], s[1]);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          mark(ctx, s[0], s[1], accent, 3, n < 2 ? bible.label(h) : undefined, ink);
        });
        if (q) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(q[0] - 6, q[1]);
          ctx.lineTo(q[0] + 6, q[1]);
          ctx.moveTo(q[0], q[1] - 6);
          ctx.lineTo(q[0], q[1] + 6);
          ctx.stroke();
        }
      }}
    />
  );
}

/** A: the finder taken apart, station by station, on your own words. */
export function FinderStations() {
  const space = usePartsSpace();
  const bible = useBible();
  const canon = useCanon();
  const f = useFinder(space, "a shepherd who goes after the one that is lost", 12);
  const [pieces, setPieces] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    loadTokenizer()
      .then((t) => live && setPieces(t.tokenize(f.text)))
      .catch(() => live && setPieces(f.text.toLowerCase().split(/\s+/)));
    return () => {
      live = false;
    };
    // Cut again only when a search runs, so the pieces match what was searched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.vector]);
  if (!space || !bible || !canon) return <Waiting what="Opening the finder" />;
  return (
    <div className="rounded-2xl bg-background px-6 pb-2 pt-5 ring-1 ring-border">
      <FinderBox f={f} placeholder="Write a sentence" />
      <Station n="i" title="The words, cut into pieces" line="Each word is cut into the pieces the finder has a meaning for; rare words come apart into common ones.">
        <div className="flex flex-wrap gap-1.5">
          {["[CLS]", ...(pieces ?? []), "[SEP]"].map((t, i) => (
            <span key={i} className={cn("rounded-md px-2 py-0.5 font-mono text-sm ring-1", t.startsWith("[") ? "text-muted-foreground ring-border/60" : t.startsWith("##") ? "bg-card ring-border" : "ring-border")}>
              {t}
            </span>
          ))}
        </div>
      </Station>
      <Station n="ii" title="The pieces, read together" line="Twelve layers read every piece in the light of every other, and what the sentence means is gathered into 384 numbers. Each square is one, stronger as it is higher.">
        <Barcode vector={f.vector} className="h-40 w-full max-w-[44rem]" label="The sentence's 384 numbers as a pattern of squares" />
      </Station>
      <Station n="iii" title="The numbers, a place" line="Those numbers are a place among the verses, which were all read the same way beforehand. Here the space is shown in three of its 384 directions.">
        <QueryCloud space={space} canon={canon} bible={bible} f={f} className="h-[26rem] w-full" />
      </Station>
      <Station n="iv" title="The nearest verses" line="What is found is whatever lies nearest: real verses, in order, the nearest set clearest.">
        <div className="space-y-2">
          {f.hits.slice(0, 8).map((h, n) => (
            <div key={h} style={{ opacity: clarity(n, 8) }}>
              <VerseCard label={bible.label(h)} text={bible.text(h)} className="max-w-2xl" />
            </div>
          ))}
        </div>
      </Station>
    </div>
  );
}

/** B: a bench with two sentences, each read into numbers; how alike they are drawn as a band, and the verses that walk from one to the other. */
export function FinderBench() {
  const bible = useBible();
  const [a, setA] = useState("The Lord is my shepherd; I shall not want.");
  const [b, setB] = useState("I am the good shepherd, and know my sheep.");
  const [va, setVa] = useState<Float32Array | null>(null);
  const [vb, setVb] = useState<Float32Array | null>(null);
  const [path, setPath] = useState<number[]>([]);
  const [ends, setEnds] = useState<[number, number] | null>(null);
  const run = async () => {
    const [ea, eb, ha, hb] = await Promise.all([embedText(a), embedText(b), semanticSearch(a, CANON, 1), semanticSearch(b, CANON, 1)]);
    setVa(ea);
    setVb(eb);
    const e: [number, number] = [ha[0].verse, hb[0].verse];
    setEnds(e);
    setPath((await between(e[0], e[1], CANON, 7)).map((h) => h.verse));
  };
  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // How alike, as clarity: the cosine of two sentences mostly lies between 0.4 and 1.
  const alike = va && vb ? Math.max(0, Math.min(1, (va.reduce((s, n, i) => s + n * vb[i], 0) - 0.4) / 0.6)) : 0;
  if (!bible) return <Waiting what="Setting out the bench" />;
  return (
    <div className="space-y-6 rounded-2xl bg-background p-6 ring-1 ring-border">
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        {([
          [a, setA, va],
          [b, setB, vb],
        ] as const).map(([val, set, vec], i) => (
          <div key={i} className="space-y-3">
            <Input value={val} onChange={(e) => set(e.target.value)} aria-label={i ? "The second sentence" : "The first sentence"} />
            <Barcode vector={vec} className="h-32 w-full" label="The sentence's 384 numbers" />
          </div>
        ))}
        <Button type="submit" variant="secondary" className="md:col-span-2 md:justify-self-center">
          Read them both
        </Button>
      </form>
      <div className="space-y-2">
        <p className="small-head text-center text-muted-foreground">How alike they are</p>
        <InkCanvas
          className="mx-auto h-10 w-full max-w-[44rem]"
          dot={2}
          algo="bayer"
          deps={[alike]}
          label="How alike the two sentences are, drawn as how far the band is filled"
          ink={(w, h) => {
            const g = new Float32Array(w * h);
            for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) g[y * w + xx] = xx / w < alike ? 0.85 : y === 0 || y === h - 1 ? 0.6 : 0;
            return g;
          }}
        />
      </div>
      {ends && (
        <div className="space-y-3">
          <p className="small-head text-center text-muted-foreground">From the one to the other, verse by verse</p>
          <ol className="flex gap-3 overflow-x-auto pb-2">
            {[ends[0], ...path, ends[1]].map((v, i, all) => (
              <li key={v} className="w-52 shrink-0 rounded-xl bg-card/40 p-3 ring-1 ring-border/60">
                <p className="font-blackletter text-xl text-muted-foreground">{i === 0 ? "From" : i === all.length - 1 ? "To" : i}</p>
                <VerseCard label={bible.label(v)} text={bible.text(v)} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
