// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Lab's two lessons and the sidebar, each in two versions for
// comparative versioning (ComparePage.tsx). Every count is the real text:
// the KJV from the app's own data, and Moby-Dick, the control text the
// Bible codes lesson already uses.

import { useEffect, useMemo, useState } from "react";
import { Button, cn, Icon, Input, SidebarNav, Spinner, type IconName, type SidebarNavSection } from "@nexis/design";
import { expectedEls, findEls, lettersOf, loadMoby, MIN_ELS_LETTERS, type ElsHit } from "@/lib/els";
import { useBible } from "@/lib/space";
import { RoseMark } from "@/art/RoseMark";
import { getJson } from "@/lib/bible";

// ── shared ───────────────────────────────────────────────────────────────────

/** Moby-Dick as loaded once: its letters, and its words ranked. */
function useMoby() {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    loadMoby().then(setText, () => setText(""));
  }, []);
  return text;
}

/** Every word of a text, counted, commonest first. */
function rankWords(text: string): [string, number][] {
  const c = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? []) c.set(w, (c.get(w) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1]);
}

/** Least squares slope on log-log between ranks 10 and 1,000, where the law holds best. */
function slopeOf(ranked: [string, number][]) {
  let sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0;
  for (let r = 10; r <= Math.min(1000, ranked.length); r++) {
    const x = Math.log(r), y = Math.log(ranked[r - 1][1]);
    sx += x; sy += y; sxx += x * x; sxy += x * y; n++;
  }
  return (n * sxy - sx * sy) / (n * sxx - sx * sx);
}

/** The KJV's words ranked, and Moby-Dick's as the data builder counted them (moby-dick-words.json). */
function useRanked() {
  const bible = useBible();
  const [moby, setMoby] = useState<[string, number][] | null>(null);
  useEffect(() => {
    getJson<[string, number][]>("moby-dick-words.json").then(setMoby, () => setMoby([]));
  }, []);
  return useMemo(() => (bible && moby ? { kjv: rankWords(bible.t.verses.map((v) => v.text).join(" ")), moby } : null), [bible, moby]);
}

const Frame = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("rounded-2xl bg-background p-6 ring-1 ring-border/60", className)}>{children}</div>
);

// ── 1. Bible codes ───────────────────────────────────────────────────────────

const WORDS = ["GOD", "TORAH", "MOSES", "WHALE", "AHAB", "JESUS", "SHIP"];

/** Genesis and as many letters of Moby-Dick, so the two are a fair match. */
function useCodeTexts() {
  const bible = useBible();
  const moby = useMoby();
  return useMemo(() => {
    if (!bible || !moby) return null;
    const gen = lettersOf(bible.t.verses.filter((v) => v.book === "Gen").map((v) => v.text).join(""));
    const start = moby.search(/CHAPTER 1\. Loomings/i);
    const mob = lettersOf(start > 0 ? moby.slice(start) : moby).slice(0, gen.length);
    return { gen, moby: mob, n: gen.length };
  }, [bible, moby]);
}

/** The word as it stands in the text: the letters around a hit set `skip` wide, so it reads down a column. */
function Matrix({ text, hit, len, cols = 19, big = false }: { text: string; hit: ElsHit; len: number; cols?: number; big?: boolean }) {
  const d = Math.abs(hit.skip);
  const half = Math.floor(cols / 2);
  const rows = len + 4;
  const first = hit.skip > 0 ? hit.start : hit.start + hit.skip * (len - 1);
  const on = new Set(Array.from({ length: len }, (_, k) => hit.start + hit.skip * k));
  return (
    <div className={cn("grid w-fit font-mono", big ? "text-base leading-6" : "text-ui leading-5")} style={{ gridTemplateColumns: `repeat(${cols}, ${big ? "1.4rem" : "1rem"})` }}>
      {Array.from({ length: rows * cols }, (_, k) => {
        const r = Math.floor(k / cols) - 2, c = (k % cols) - half;
        const i = first + r * d + c;
        const lit = on.has(i);
        // The column the word stands in is faintly ruled, so the eye finds it before the letters.
        return (
          <span key={k} className={cn("text-center", lit ? "font-bold text-brand" : c === 0 ? "text-foreground/70" : "text-muted-foreground/60")}>
            {text[i] ?? " "}
          </span>
        );
      })}
    </div>
  );
}

/** A count against what chance predicts, as two bars on one scale. */
function Tally({ found, chance, max }: { found: number; chance: number; max: number }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-3">
        <span className="w-16 text-right font-garamond text-sm italic text-muted-foreground">found</span>
        <div className="h-3 flex-1 rounded-full bg-muted"><div className="h-full rounded-full bg-foreground" style={{ width: `${(found / max) * 100}%` }} /></div>
        <span className="w-14 font-mono text-sm tabular-nums">{found.toLocaleString()}</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="w-16 text-right font-garamond text-sm italic text-muted-foreground">chance</span>
        <div className="h-3 flex-1 rounded-full bg-muted"><div className="h-full rounded-full bg-foreground/35" style={{ width: `${(chance / max) * 100}%` }} /></div>
        <span className="w-14 font-mono text-sm tabular-nums text-muted-foreground">{Math.round(chance).toLocaleString()}</span>
      </div>
    </div>
  );
}

function WordChips({ value, onPick }: { value: string; onPick: (w: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {WORDS.map((w) => (
        <button key={w} type="button" onClick={() => onPick(w)} className={cn("rounded-full px-3 py-1 font-mono text-ui ring-1 ring-border hover:bg-muted", value === w && "bg-accent text-foreground ring-brand/60")}>
          {w}
        </button>
      ))}
    </div>
  );
}

/** A: the search already run on opening, the two texts as two facing pages, each with its word standing in a column and its count against chance. */
export function CodesPages() {
  const texts = useCodeTexts();
  const [word, setWord] = useState("GOD");
  const [typed, setTyped] = useState("GOD");
  const [skip, setSkip] = useState(250);
  const res = useMemo(() => {
    if (!texts || lettersOf(word).length < MIN_ELS_LETTERS) return null;
    const one = (t: string) => ({ found: findEls(t, word, skip, 1), chance: expectedEls(t, word, skip) });
    return { gen: one(texts.gen), moby: one(texts.moby) };
  }, [texts, word, skip]);
  if (!texts) return <Frame><Spinner /></Frame>;
  const len = lettersOf(word).length;
  const max = res ? Math.max(res.gen.found.count, res.moby.found.count, res.gen.chance, res.moby.chance, 1) : 1;
  return (
    <Frame className="space-y-6">
      <div className="space-y-1">
        <h3 className="font-garamond text-3xl">The Bible codes, honestly</h3>
        <p className="max-w-2xl font-garamond text-lg leading-snug text-muted-foreground">
          Take every n-th letter and words appear. In 1994 a paper found names hidden this way in Genesis; McKay and his colleagues then found as many in Moby-Dick. Here are both, side by side, with what chance alone predicts.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); setWord(typed.toUpperCase()); }}>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="A word" className="h-9 w-36 font-mono uppercase" />
          <Button type="submit" size="sm" variant="outline">Look</Button>
        </form>
        <WordChips value={word} onPick={(w) => { setWord(w); setTyped(w); }} />
      </div>
      <label className="flex max-w-xl items-center gap-3 font-garamond text-base text-muted-foreground">
        <span className="shrink-0 italic">every 2nd to every</span>
        <input type="range" min={10} max={500} step={10} value={skip} onChange={(e) => setSkip(+e.target.value)} className="flex-1 accent-[var(--brand)]" />
        <span className="w-16 font-mono text-sm text-foreground">{skip}th</span>
        <span className="shrink-0 italic">letter</span>
      </label>
      {res && (
        <div className="grid gap-6 lg:grid-cols-2">
          {([["Genesis", texts.gen, res.gen], ["Moby-Dick", texts.moby, res.moby]] as const).map(([name, text, r]) => (
            <div key={name} className="space-y-4 rounded-xl bg-card/40 p-5 ring-1 ring-border/60">
              <p className="font-blackletter text-3xl">{name}</p>
              {r.found.hits[0] ? (
                <>
                  <Matrix text={text} hit={r.found.hits[0]} len={len} big />
                  <p className="font-garamond text-sm italic text-muted-foreground">
                    {word} read down every {Math.abs(r.found.hits[0].skip)}th letter{r.found.hits[0].skip < 0 ? ", backwards" : ""}.
                  </p>
                </>
              ) : (
                <p className="font-garamond italic text-muted-foreground">Not found at these skips.</p>
              )}
              <Tally found={r.found.count} chance={r.chance} max={max} />
            </div>
          ))}
        </div>
      )}
      <p className="max-w-3xl font-garamond text-lg leading-snug">
        Both come out near what chance predicts from their letters alone. Any long text hides any short word; what made the 1994 result look like a message was the freedom to choose the words, spellings and skips after looking.
      </p>
    </Frame>
  );
}

/** B: one skip at a time. A histogram of where the word turns up at every skip in both texts, under the line chance draws; pick a bar to see that skip's letters. */
export function CodesScrub() {
  const texts = useCodeTexts();
  const [word, setWord] = useState("GOD");
  const [at, setAt] = useState<number | null>(null);
  const MAX = 300, BIN = 10;
  const res = useMemo(() => {
    if (!texts) return null;
    const bins = (t: string) => {
      const all = findEls(t, word, MAX, 1e7);
      const b = new Array(Math.ceil(MAX / BIN)).fill(0) as number[];
      for (const h of all.hits) b[Math.floor((Math.abs(h.skip) - 1) / BIN)]++;
      const chance = b.map((_, i) => expectedEls(t, word, Math.min(MAX, (i + 1) * BIN)) - (i ? expectedEls(t, word, i * BIN) : 0));
      return { bins: b, chance, hits: all.hits, count: all.count };
    };
    return { gen: bins(texts.gen), moby: bins(texts.moby) };
  }, [texts, word]);
  if (!texts || !res) return <Frame><Spinner /></Frame>;
  const top = Math.max(...res.gen.bins, ...res.moby.bins, ...res.gen.chance, ...res.moby.chance, 1);
  const len = lettersOf(word).length;
  const W = 600, H = 120;
  const pickHit = (hits: ElsHit[]) => (at == null ? hits[0] : hits.find((h) => Math.floor((Math.abs(h.skip) - 1) / BIN) === at));
  return (
    <Frame className="space-y-6">
      <div className="space-y-1">
        <h3 className="font-garamond text-3xl">The Bible codes, honestly</h3>
        <p className="max-w-2xl font-garamond text-lg leading-snug text-muted-foreground">
          Every bar is how often the word turns up at one band of skips; the line is what chance predicts there. Genesis above, Moby-Dick below. Pick a bar to read its letters.
        </p>
      </div>
      <WordChips value={word} onPick={(w) => { setWord(w); setAt(null); }} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-5">
          {([["Genesis", res.gen], ["Moby-Dick", res.moby]] as const).map(([name, r]) => (
            <div key={name}>
              <div className="mb-1 flex items-baseline gap-3">
                <span className="font-blackletter text-2xl">{name}</span>
                <span className="font-garamond italic text-muted-foreground">{r.count.toLocaleString()} found, chance about {Math.round(r.chance.reduce((a, b) => a + b, 0)).toLocaleString()}</span>
              </div>
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-foreground" role="img" aria-label={`${word} by skip in ${name}, against chance`}>
                {r.bins.map((v, i) => {
                  const bw = W / r.bins.length;
                  const h = (v / top) * (H - 14);
                  return (
                    <rect key={i} x={i * bw + 1} y={H - 14 - h} width={bw - 2} height={Math.max(1, h)} rx={1.5} className={cn("cursor-pointer", at === i ? "fill-brand" : "fill-foreground/70 hover:fill-foreground")} onClick={() => setAt(i)}>
                      <title>{`Skips ${i * BIN + 1} to ${(i + 1) * BIN}: ${v} found`}</title>
                    </rect>
                  );
                })}
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.55}
                  strokeDasharray="3 3"
                  points={r.chance.map((c, i) => `${(i + 0.5) * (W / r.chance.length)},${H - 14 - (c / top) * (H - 14)}`).join(" ")}
                />
                {[0, 100, 200, 300].map((s) => (
                  <text key={s} x={(s / MAX) * W} y={H - 2} fontSize="9" fill="currentColor" opacity="0.55" textAnchor={s === 0 ? "start" : s === 300 ? "end" : "middle"}>{s === 0 ? "every 2nd" : `${s}th`}</text>
                ))}
              </svg>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {([["Genesis", texts.gen, res.gen.hits], ["Moby-Dick", texts.moby, res.moby.hits]] as const).map(([name, text, hits]) => {
            const h = pickHit(hits);
            return (
              <div key={name}>
                <p className="mb-1 font-garamond italic text-muted-foreground">{name}{h ? `, every ${Math.abs(h.skip)}th letter` : ""}</p>
                {h ? <Matrix text={text} hit={h} len={len} cols={15} /> : <p className="font-garamond text-sm italic text-muted-foreground">None in this band.</p>}
              </div>
            );
          })}
        </div>
      </div>
      <p className="max-w-3xl font-garamond text-lg leading-snug">Both texts follow the line. The word is everywhere chance puts it, in Scripture and in a novel about a whale alike.</p>
    </Frame>
  );
}

// ── 2. Zipf's law ────────────────────────────────────────────────────────────

/** A: the two texts on one plot under the ideal line, every point a word you can point at. */
export function ZipfTwo() {
  const data = useRanked();
  const [over, setOver] = useState<{ text: "kjv" | "moby"; r: number } | null>(null);
  if (!data) return <Frame><Spinner /></Frame>;
  const W = 760, H = 380, left = 60, bottom = 34, right = 12, top = 10;
  const maxR = Math.log10(Math.max(data.kjv.length, data.moby.length)), maxF = Math.log10(Math.max(data.kjv[0][1], data.moby[0][1]));
  const px = (r: number) => left + (Math.log10(r) / maxR) * (W - left - right);
  const py = (f: number) => H - bottom - (Math.log10(f) / maxF) * (H - bottom - top);
  // Thin the long tail: every word of the first 60 ranks, then evenly in log rank.
  const thin = (ranked: [string, number][]) => {
    const out: number[] = [];
    let last = -1;
    for (let r = 1; r <= ranked.length; r++) {
      const x = Math.round(px(r));
      if (r <= 60 || x !== last) out.push(r);
      last = x;
    }
    return out;
  };
  const lines = [
    { id: "kjv" as const, name: "KJV", ranked: data.kjv, cls: "fill-foreground", slope: slopeOf(data.kjv) },
    { id: "moby" as const, name: "Moby-Dick", ranked: data.moby, cls: "fill-none stroke-foreground/60", slope: slopeOf(data.moby) },
  ];
  const shown = over ? (over.text === "kjv" ? data.kjv : data.moby)[over.r - 1] : null;
  return (
    <Frame className="space-y-5">
      <div className="space-y-1">
        <h3 className="font-garamond text-3xl">Zipf's law</h3>
        <p className="max-w-2xl font-garamond text-lg leading-snug text-muted-foreground">
          Count every word, rank them from the commonest down, and set both on logarithmic scales: a nearly straight line. Scripture and a novel about a whale fall on the same one. Point at a dot to see its word.
        </p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_15rem]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-foreground" role="img" aria-label="Word frequency against rank, KJV and Moby-Dick" onMouseLeave={() => setOver(null)}>
          {[1, 10, 100, 1000, 10000].map((r) => (
            <g key={r}>
              <line x1={px(r)} x2={px(r)} y1={top} y2={H - bottom} stroke="currentColor" strokeOpacity="0.08" />
              <text x={px(r)} y={H - bottom + 16} fontSize="11" textAnchor="middle" fill="currentColor" opacity="0.6">{r.toLocaleString()}</text>
            </g>
          ))}
          {[1, 10, 100, 1000, 10000, 60000].filter((f) => Math.log10(f) <= maxF).map((f) => (
            <g key={f}>
              <line x1={left} x2={W - right} y1={py(f)} y2={py(f)} stroke="currentColor" strokeOpacity="0.08" />
              <text x={left - 6} y={py(f) + 4} fontSize="11" textAnchor="end" fill="currentColor" opacity="0.6">{f.toLocaleString()}</text>
            </g>
          ))}
          {/* Zipf's ideal: a slope of exactly -1 from the commonest word. */}
          <line x1={px(1)} y1={py(data.kjv[0][1])} x2={px(10 ** maxR)} y2={py(data.kjv[0][1] / 10 ** maxR)} stroke="currentColor" strokeOpacity="0.45" strokeDasharray="5 4" />
          <text x={px(3000)} y={py(data.kjv[0][1] / 3000) - 8} fontSize="11" fill="currentColor" opacity="0.6" fontStyle="italic">Zipf's ideal</text>
          {lines.map((l) =>
            thin(l.ranked).map((r) => (
              <circle key={`${l.id}${r}`} cx={px(r)} cy={py(l.ranked[r - 1][1])} r={over?.text === l.id && over.r === r ? 4.5 : 2.2} className={l.cls} strokeWidth={1} onMouseEnter={() => setOver({ text: l.id, r })} />
            )),
          )}
          <text x={W - right} y={H - 4} fontSize="11" textAnchor="end" fill="currentColor" opacity="0.6">rank, commonest first</text>
          <text x={14} y={(H - bottom) / 2} fontSize="11" textAnchor="middle" transform={`rotate(-90 14 ${(H - bottom) / 2})`} fill="currentColor" opacity="0.6">times used</text>
        </svg>
        <div className="space-y-5">
          <div className="min-h-20 rounded-xl bg-card/40 p-4 ring-1 ring-border/60">
            {shown && over ? (
              <>
                <p className="font-garamond text-3xl">{shown[0]}</p>
                <p className="font-garamond italic text-muted-foreground">
                  {over.text === "kjv" ? "KJV" : "Moby-Dick"}: number {over.r.toLocaleString()}, used {shown[1].toLocaleString()} times
                </p>
              </>
            ) : (
              <p className="font-garamond italic text-muted-foreground">Point at a dot.</p>
            )}
          </div>
          {lines.map((l) => (
            <div key={l.id} className="space-y-1">
              <p className="flex items-center gap-2 font-garamond text-lg">
                <svg width="10" height="10" aria-hidden><circle cx="5" cy="5" r="3.5" className={l.cls} strokeWidth={1.2} /></svg>
                {l.name}
              </p>
              <p className="font-garamond leading-snug text-muted-foreground">{l.ranked.slice(0, 12).map(([w]) => w).join(", ")}</p>
              <p className="text-ui text-muted-foreground">Slope <span className="font-mono text-foreground">{l.slope.toFixed(2)}</span>, {l.ranked.length.toLocaleString()} different words</p>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/** B: the law as type. The commonest words set at sizes in proportion to their use, falling away; and a box to find any word's place on the line. */
export function ZipfStair() {
  const ranked = useRanked()?.kjv ?? null;
  const [q, setQ] = useState("love");
  if (!ranked) return <Frame><Spinner /></Frame>;
  const total = ranked.reduce((n, [, c]) => n + c, 0);
  const rank = ranked.findIndex(([w]) => w === q.trim().toLowerCase());
  const W = 360, H = 220, pad = 24;
  const maxR = Math.log10(ranked.length), maxF = Math.log10(ranked[0][1]);
  const px = (r: number) => pad + (Math.log10(r) / maxR) * (W - pad - 6);
  const py = (f: number) => H - pad - (Math.log10(f) / maxF) * (H - pad - 6);
  const pts = ranked.map((_, i) => i + 1).filter((r) => r <= 40 || r % 25 === 0);
  return (
    <Frame className="space-y-6">
      <div className="space-y-1">
        <h3 className="font-garamond text-3xl">Zipf's law</h3>
        <p className="max-w-2xl font-garamond text-lg leading-snug text-muted-foreground">
          The thirty commonest words of the KJV, each set as large as it is used. The second is used about half as often as the first, the third a third as often: the fall Zipf found in every language.
        </p>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-garamond leading-none">
        {ranked.slice(0, 30).map(([w, c], i) => (
          <span key={w} title={`${w}: number ${i + 1}, ${c.toLocaleString()} times`} style={{ fontSize: `${Math.max(0.8, 5.5 * (c / ranked[0][1]))}rem` }} className={cn(i === rank && "text-brand")}>
            {w}
          </span>
        ))}
      </p>
      <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="space-y-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a word" placeholder="Find a word" className="h-10 w-64 font-garamond text-lg" />
          {rank >= 0 ? (
            <p className="max-w-md font-garamond text-xl leading-snug">
              <span className="text-brand">{ranked[rank][0]}</span> is the {(rank + 1).toLocaleString()}
              {ordinal(rank + 1)} commonest word, used {ranked[rank][1].toLocaleString()} times: about one word in {Math.round(total / ranked[rank][1]).toLocaleString()}.
            </p>
          ) : (
            <p className="font-garamond italic text-muted-foreground">{q.trim() ? "Not in the KJV." : "Type a word."}</p>
          )}
          <p className="text-ui text-muted-foreground">{ranked.length.toLocaleString()} different words, {total.toLocaleString()} in all. Half of all the words are among the commonest {halfAt(ranked, total)}.</p>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-foreground" role="img" aria-label="Word frequency against rank, log-log">
          <line x1={pad} y1={H - pad} x2={W} y2={H - pad} stroke="currentColor" strokeOpacity="0.3" />
          <line x1={pad} y1={0} x2={pad} y2={H - pad} stroke="currentColor" strokeOpacity="0.3" />
          {pts.map((r) => <circle key={r} cx={px(r)} cy={py(ranked[r - 1][1])} r={1.6} fill="currentColor" opacity={0.6} />)}
          {rank >= 0 && (
            <g>
              <circle cx={px(rank + 1)} cy={py(ranked[rank][1])} r={6} className="fill-none stroke-brand" strokeWidth={1.5} />
              <circle cx={px(rank + 1)} cy={py(ranked[rank][1])} r={2.5} className="fill-brand" />
            </g>
          )}
          <text x={W} y={H - 6} fontSize="10" textAnchor="end" fill="currentColor" opacity="0.6">rank</text>
          <text x={pad + 4} y={10} fontSize="10" fill="currentColor" opacity="0.6">times used</text>
        </svg>
      </div>
    </Frame>
  );
}

const ordinal = (n: number) => (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
const halfAt = (ranked: [string, number][], total: number) => {
  let n = 0;
  for (let i = 0; i < ranked.length; i++) if ((n += ranked[i][1]) >= total / 2) return i + 1;
  return ranked.length;
};

// ── 3. The sidebar ───────────────────────────────────────────────────────────

type Page = "home" | "read" | "search" | "daily" | "topics" | "atlas" | "notebooks" | "gallery" | "library" | "lab" | "settings";

const SideFrame = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-[40rem] overflow-hidden rounded-2xl ring-1 ring-border/60">
    <div className="flex w-60 shrink-0 flex-col border-r border-border/60 bg-sidebar">{children}</div>
    <div className="grid flex-1 place-items-center bg-background font-garamond italic text-muted-foreground">the page</div>
  </div>
);

/** A: the kit's sidebar in named groups, Settings pinned to the foot. */
export function SideGroups() {
  const [page, setPage] = useState<Page>("read");
  const sections: SidebarNavSection<Page>[] = [
    { items: [{ id: "home", label: "Home", icon: "home" }] },
    {
      title: "Scripture",
      items: [
        { id: "read", label: "Read", icon: "document" },
        { id: "search", label: "Search", icon: "search" },
        { id: "daily", label: "Daily", icon: "calendar" },
      ],
    },
    {
      title: "Study",
      items: [
        { id: "topics", label: "Topics", icon: "nodes" },
        { id: "atlas", label: "Atlas", icon: "map" },
        { id: "notebooks", label: "Notebooks", icon: "note" },
      ],
    },
    {
      title: "Shelves",
      items: [
        { id: "gallery", label: "Gallery", icon: "image" },
        { id: "library", label: "Library", icon: "library" },
      ],
    },
    { title: "Machine", items: [{ id: "lab", label: "Lab", icon: "brain" }] },
    { pin: "end", items: [{ id: "settings", label: "Settings", icon: "settings" }] },
  ];
  return (
    <SideFrame>
      <SidebarNav sections={sections} value={page} onChange={setPage} label="BibleLM" className="flex-1" />
    </SideFrame>
  );
}

/** B: the sidebar as a book's contents. Four parts with numerals, the pages under each in Garamond with their gloss, no icons; Settings and the Lab as two marks at the foot. */
export function SideContents() {
  const [page, setPage] = useState<Page>("read");
  const parts: { numeral: string; name: string; pages: { id: Page; label: string; gloss: string }[] }[] = [
    { numeral: "I", name: "The Word", pages: [{ id: "home", label: "Home", gloss: "the day's plate" }, { id: "read", label: "Read", gloss: "the text" }, { id: "search", label: "Search", gloss: "by word or meaning" }] },
    { numeral: "II", name: "The day", pages: [{ id: "daily", label: "Daily", gloss: "the Office and plans" }, { id: "notebooks", label: "Notebooks", gloss: "your studies" }] },
    { numeral: "III", name: "Study", pages: [{ id: "topics", label: "Topics", gloss: "themes and links" }, { id: "atlas", label: "Atlas", gloss: "places and people" }] },
    { numeral: "IV", name: "Shelves", pages: [{ id: "gallery", label: "Gallery", gloss: "paintings, engravings" }, { id: "library", label: "Library", gloss: "the churches' books" }] },
  ];
  const foot: { id: Page; label: string; icon: IconName }[] = [
    { id: "lab", label: "Lab", icon: "brain" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];
  return (
    <SideFrame>
      <div className="flex items-center gap-2 px-5 pb-2 pt-5">
        <RoseMark label="BibleLM" dot={2} className="size-7" />
        <span className="font-blackletter text-xl">BibleLM</span>
      </div>
      <nav aria-label="BibleLM" className="flex-1 space-y-4 overflow-y-auto px-3 py-2">
        {parts.map((p) => (
          <div key={p.numeral}>
            <p className="flex items-baseline gap-2 px-2 pb-1">
              <span className="w-6 font-garamond text-sm text-brand">{p.numeral}</span>
              <span className="font-garamond text-xs uppercase tracking-[0.18em] text-muted-foreground">{p.name}</span>
            </p>
            {p.pages.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-current={page === x.id ? "page" : undefined}
                onClick={() => setPage(x.id)}
                className={cn("group flex w-full items-baseline gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-muted/60", page === x.id && "bg-accent")}
              >
                <span className="w-6" />
                <span className={cn("font-garamond text-lg leading-tight", page === x.id ? "text-foreground" : "text-foreground/85")}>{x.label}</span>
                <span className="truncate font-garamond text-sm italic text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">{x.gloss}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-1 border-t border-border/60 px-3 py-2">
        {foot.map((f) => (
          <button key={f.id} type="button" onClick={() => setPage(f.id)} aria-current={page === f.id ? "page" : undefined} className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 font-garamond text-base hover:bg-muted/60", page === f.id && "bg-accent")}>
            <Icon name={f.icon} size="sm" /> {f.label}
          </button>
        ))}
      </div>
    </SideFrame>
  );
}
