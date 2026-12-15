// Honest statistics: small lessons that keep computation in service of truth.
//   Zipf's law     the commonest words set as large as they are used, so the
//                  fall is seen in type; a box finds any word's place on the
//                  log-log line, with Moby-Dick's line beside Scripture's.
//   Bible codes    the equidistant-letter search, run on opening, on Genesis
//                  and on as many letters of Moby-Dick: two facing pages, the
//                  word standing in its column, its count against chance.
//   Retrieval      one question, the passages each finder returns side by
//                  side (../retrieval/RetrievalView.tsx).
// All run in the app from the text itself. Each is a room of the Lab
// (comparative versioning, the Lab's lessons round: codes A, Zipf B).

import { useEffect, useMemo, useState } from "react";
import { Button, Input, Spinner, cn } from "@nexis/design";
import { bookLetters, expectedEls, findEls, lettersOf, loadMoby, MIN_ELS_LETTERS, type ElsHit } from "@/lib/els";
import { getJson } from "@/lib/bible";
import { useTranslation } from "@/lib/hooks";
import { zipf } from "@/lib/words";
import { useStudy } from "@/store/study";
import { LabSection } from "../LabSection";
import { RetrievalView } from "../retrieval/RetrievalView";
import { DevHint } from "@/app/controls";

export type Lesson = "zipf" | "codes" | "retrieval";

type T = NonNullable<ReturnType<typeof useTranslation>[0]>;

/** One lesson, each a room of the Lab. */
export function LessonsView({ lesson }: { lesson: Lesson }) {
  const translation = useStudy((s) => s.translation);
  const [t] = useTranslation(translation);
  if (lesson === "retrieval") return <RetrievalView />;
  if (!t) return <div className="grid place-items-center py-16"><Spinner /></div>;
  return lesson === "zipf" ? (
    <LabSection
      title="Zipf's law"
      lede={`The thirty commonest words of the ${t.meta.abbr}, each set as large as it is used. The second is used about half as often as the first, the third a third as often: the fall Zipf found in every language, and in Moby-Dick too.`}
    >
      <Zipf t={t} />
    </LabSection>
  ) : (
    <LabSection
      title="The Bible codes, honestly"
      lede="Take every n-th letter and words appear. In 1994 a paper found names hidden this way in Genesis; McKay and his colleagues then found as many in Moby-Dick. Here are both, side by side, with what chance alone predicts."
    >
      <Codes t={t} />
    </LabSection>
  );
}

// ── Zipf's law ───────────────────────────────────────────────────────────────

const ordinal = (n: number) => (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");

function Zipf({ t }: { t: T }) {
  const z = useMemo(() => zipf(t), [t]);
  const [moby, setMoby] = useState<[string, number][] | null>(null);
  useEffect(() => {
    getJson<[string, number][]>("moby-dick-words.json").then(setMoby, () => setMoby(null));
  }, []);
  const [q, setQ] = useState("love");
  const { ranked } = z;
  const total = useMemo(() => ranked.reduce((n, [, c]) => n + c, 0), [ranked]);
  const half = useMemo(() => {
    let n = 0;
    for (let i = 0; i < ranked.length; i++) if ((n += ranked[i][1]) >= total / 2) return i + 1;
    return ranked.length;
  }, [ranked, total]);
  const rank = ranked.findIndex(([w]) => w === q.trim().toLowerCase());

  const W = 380, H = 240, pad = 26;
  const maxR = Math.log10(Math.max(ranked.length, moby?.length ?? 0)), maxF = Math.log10(Math.max(ranked[0][1], moby?.[0][1] ?? 0));
  const px = (r: number) => pad + (Math.log10(r) / maxR) * (W - pad - 6);
  const py = (f: number) => H - pad - (Math.log10(f) / maxF) * (H - pad - 6);
  const thin = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((r) => r <= 40 || r % 25 === 0);

  return (
    <div className="space-y-8">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-garamond leading-none">
        {ranked.slice(0, 30).map(([w, c], i) => (
          <button
            key={w}
            type="button"
            onClick={() => setQ(w)}
            title={`${w}: the ${i + 1}${ordinal(i + 1)} commonest, ${c.toLocaleString()} times`}
            style={{ fontSize: `${Math.max(0.8, 5.5 * (c / ranked[0][1]))}rem` }}
            className={cn("transition-colors hover:text-brand", i === rank && "text-brand")}
          >
            {w}
          </button>
        ))}
      </p>
      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a word" placeholder="Find a word" className="h-10 w-64 font-garamond text-lg" />
          {rank >= 0 ? (
            <p className="max-w-md font-garamond text-xl leading-snug">
              <span className="text-brand">{ranked[rank][0]}</span> is the {(rank + 1).toLocaleString()}
              {ordinal(rank + 1)} commonest word, used {ranked[rank][1].toLocaleString()} times: about one word in {Math.round(total / ranked[rank][1]).toLocaleString()}.
            </p>
          ) : (
            <p className="font-garamond text-lg italic text-muted-foreground">{q.trim() ? `Not in the ${t.meta.abbr}.` : "Type a word."}</p>
          )}
          <p className="max-w-md text-ui text-muted-foreground">
            {ranked.length.toLocaleString()} different words, {total.toLocaleString()} in all; half of them are the commonest {half}. The slope of the line between ranks 10 and 1,000
            is <span className="font-mono text-foreground">{z.slope.toFixed(2)}</span>, where Zipf's ideal is exactly -1.
          </p>
        </div>
        <figure className="space-y-1">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-foreground" role="img" aria-label={`Word frequency against rank, log-log, the ${t.meta.abbr}${moby ? " and Moby-Dick" : ""}`}>
            <line x1={pad} y1={H - pad} x2={W} y2={H - pad} stroke="currentColor" strokeOpacity="0.3" />
            <line x1={pad} y1={0} x2={pad} y2={H - pad} stroke="currentColor" strokeOpacity="0.3" />
            {moby && thin(moby.length).map((r) => <circle key={`m${r}`} cx={px(r)} cy={py(moby[r - 1][1])} r={1.7} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={0.8} />)}
            {thin(ranked.length).map((r) => <circle key={r} cx={px(r)} cy={py(ranked[r - 1][1])} r={1.6} fill="currentColor" opacity={0.75} />)}
            {rank >= 0 && (
              <g>
                <circle cx={px(rank + 1)} cy={py(ranked[rank][1])} r={6} className="fill-none stroke-brand" strokeWidth={1.5} />
                <circle cx={px(rank + 1)} cy={py(ranked[rank][1])} r={2.5} className="fill-brand" />
              </g>
            )}
            <text x={W} y={H - 8} fontSize="10" textAnchor="end" fill="currentColor" opacity="0.6">rank</text>
            <text x={pad + 4} y={10} fontSize="10" fill="currentColor" opacity="0.6">times used</text>
          </svg>
          <figcaption className="flex gap-4 font-garamond text-sm italic text-muted-foreground">
            <span className="flex items-center gap-1.5"><svg width="8" height="8" aria-hidden><circle cx="4" cy="4" r="3" fill="currentColor" /></svg>{t.meta.abbr}</span>
            {moby && <span className="flex items-center gap-1.5"><svg width="8" height="8" aria-hidden><circle cx="4" cy="4" r="3" fill="none" stroke="currentColor" /></svg>Moby-Dick</span>}
          </figcaption>
        </figure>
      </div>
    </div>
  );
}

// ── the Bible codes ──────────────────────────────────────────────────────────

const WORDS = ["GOD", "TORAH", "MOSES", "WHALE", "AHAB", "JESUS", "SHIP"];

/** Genesis and as many letters of Moby-Dick beside it, searched as soon as it opens. Also the cabinet's (Numbers.tsx). */
export function Codes({ t }: { t: T }) {
  const [moby, setMoby] = useState<string | null | undefined>(undefined);
  const [word, setWord] = useState("GOD");
  const [typed, setTyped] = useState("GOD");
  const [skip, setSkip] = useState(250);
  useEffect(() => {
    loadMoby().then(setMoby, () => setMoby(null));
  }, []);
  const genesis = useMemo(() => bookLetters(t, ["Gen"]), [t]);
  // The same number of letters from each, so the comparison is fair.
  const texts = useMemo(() => {
    if (!moby) return null;
    const n = Math.min(genesis.length, moby.length);
    return { gen: genesis.slice(0, n), moby: moby.slice(0, n), n };
  }, [genesis, moby]);
  const res = useMemo(() => {
    if (!texts || lettersOf(word).length < MIN_ELS_LETTERS) return null;
    // The hit drawn is the first with two rows of letters above it, so its grid is whole.
    const one = (s: string) => {
      const found = findEls(s, word, skip, 200);
      const len = lettersOf(word).length;
      const hit = found.hits.find((h) => Math.min(h.start, h.start + h.skip * (len - 1)) >= 2 * Math.abs(h.skip) + 10) ?? found.hits[0];
      return { count: found.count, hit, chance: expectedEls(s, word, skip) };
    };
    return { gen: one(texts.gen), moby: one(texts.moby) };
  }, [texts, word, skip]);

  if (moby === undefined) return <Spinner />;
  if (moby === null || !texts) return <p className="text-sm text-muted-foreground">The control text could not be opened.<DevHint cmd="data:study" /></p>;
  const len = lettersOf(word).length;
  const max = res ? Math.max(res.gen.count, res.moby.count, res.gen.chance, res.moby.chance, 1) : 1;
  const short = lettersOf(typed).length < MIN_ELS_LETTERS;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!short) setWord(lettersOf(typed));
          }}
        >
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="A word" className="h-9 w-36 font-mono uppercase" />
          <Button type="submit" size="sm" variant="outline" disabled={short}>Look</Button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {WORDS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => (setWord(w), setTyped(w))}
              className={cn("rounded-full px-3 py-1 font-mono text-ui ring-1 ring-border transition-colors hover:bg-muted", word === w && "bg-accent text-foreground ring-brand/60")}
            >
              {w}
            </button>
          ))}
        </div>
      </div>
      <label className="flex max-w-xl items-center gap-3 font-garamond text-base text-muted-foreground">
        <span className="shrink-0 italic">every 2nd to every</span>
        <input type="range" min={10} max={500} step={10} value={skip} onChange={(e) => setSkip(+e.target.value)} className="flex-1 accent-[var(--brand)]" />
        <span className="w-12 font-mono text-sm text-foreground">{skip}{ordinal(skip)}</span>
        <span className="shrink-0 italic">letter</span>
      </label>
      {short && <p className="font-garamond italic text-muted-foreground">A word of {MIN_ELS_LETTERS} letters or more.</p>}
      {res && (
        <div className="grid gap-6 lg:grid-cols-2">
          {([["Genesis", texts.gen, res.gen], ["Moby-Dick", texts.moby, res.moby]] as const).map(([name, text, r]) => (
            <div key={name} className="space-y-4 rounded-xl bg-card/40 p-5 ring-1 ring-border/60">
              <p className="font-blackletter text-3xl">{name}</p>
              {r.hit ? (
                <>
                  <LetterGrid text={text} hit={r.hit} len={len} />
                  <p className="font-garamond text-sm italic text-muted-foreground">
                    {word} read down every {Math.abs(r.hit.skip)}{ordinal(Math.abs(r.hit.skip))} letter{r.hit.skip < 0 ? ", backwards" : ""}.
                  </p>
                </>
              ) : (
                <p className="font-garamond italic text-muted-foreground">Not found at these skips.</p>
              )}
              <Tally found={r.count} chance={r.chance} max={max} />
            </div>
          ))}
        </div>
      )}
      <p className="max-w-3xl font-garamond text-lg leading-snug">
        Both come out near what chance predicts from their letters alone. Any long text hides any short word; what made the 1994 result look like a message was the freedom to
        choose the words, spellings and skips after looking. That is the look-elsewhere effect.
      </p>
      <p className="text-ui text-muted-foreground">{texts.n.toLocaleString()} letters of each: Genesis ({t.meta.abbr}) and the opening of Moby-Dick.</p>
    </div>
  );
}

/** A count against what chance predicts, as two bars on one scale. */
function Tally({ found, chance, max }: { found: number; chance: number; max: number }) {
  const row = (name: string, v: number, bar: string, num: string) => (
    <div className="flex items-center gap-3">
      <span className="w-14 text-right font-garamond text-sm italic text-muted-foreground">{name}</span>
      <div className="h-3 flex-1 rounded-full bg-muted">
        <div className={cn("h-full rounded-full", bar)} style={{ width: `${(v / max) * 100}%` }} />
      </div>
      <span className={cn("w-14 font-mono text-sm tabular-nums", num)}>{Math.round(v).toLocaleString()}</span>
    </div>
  );
  return (
    <div className="space-y-1.5">
      {row("found", found, "bg-foreground", "")}
      {row("chance", chance, "bg-foreground/35", "text-muted-foreground")}
    </div>
  );
}

/** The word as it stands in the text: the letters round the first hit set `skip` wide, so it reads down a column, the classic picture. */
function LetterGrid({ text, hit, len }: { text: string; hit: ElsHit; len: number }) {
  const d = Math.abs(hit.skip);
  const cols = 19, half = Math.floor(cols / 2);
  const rows = len + 4;
  const first = hit.skip > 0 ? hit.start : hit.start + hit.skip * (len - 1);
  const on = new Set(Array.from({ length: len }, (_, k) => hit.start + hit.skip * k));
  return (
    <div className="overflow-x-auto">
      <div className="grid w-fit font-mono text-base leading-6" style={{ gridTemplateColumns: `repeat(${cols}, 1.4rem)` }}>
        {Array.from({ length: rows * cols }, (_, k) => {
          const r = Math.floor(k / cols) - 2, c = (k % cols) - half;
          const i = first + r * d + c;
          return (
            <span key={k} className={cn("text-center", on.has(i) ? "font-bold text-brand" : c === 0 ? "text-foreground/70" : "text-muted-foreground/60")}>
              {text[i] ?? " "}
            </span>
          );
        })}
      </div>
    </div>
  );
}
