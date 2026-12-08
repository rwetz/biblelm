// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The retrieval workshop: pick a benchmark question (or ask your own) and see
// the passages each finder actually returns, side by side, with the labelled
// answers marked. The same finders the study app uses, run here in the
// browser; the offline report (docs/evals/retrieval-offline.md) chose the
// questions offered first, where the finders part ways.

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Input, Spinner, cn } from "@nexis/design";
import { ALL_CASES, FEATURED, type BenchCase } from "@/lib/benchmark";
import { loadIndex, loadTranslation, type Translation, type VerseIndex } from "@/lib/bible";
import { book, bookName, formatRef, osisOf, type Shelf } from "@/lib/canon";
import { search } from "@/lib/search";
import { fuse, semanticSearch } from "@/lib/semantic";
import { loadTopics, votedVerses } from "@/lib/topics";
import { compare, goldVerses, METHODS, verdict, type Comparison, type Method, type Row } from "@/lib/workshop";
import { shelfSet, useStudy } from "@/store/study";
import { LabSection } from "../LabSection";

const DEPTH = 20;
const LABEL: Record<Method, string> = { exact: "Word", meaning: "Meaning", topic: "Topic votes", fused: "Fused" };
const GIST: Record<Method, string> = {
  exact: "Exact search: a reference, or the words as written.",
  meaning: "The verses nearest the question in an embedding of every verse.",
  topic: "Topic index entries named by the question, weighted by readers' votes.",
  fused: "Meaning and topic votes merged by rank, as the search page does.",
};

type Filter = "all" | "labelled" | "alone";

interface Outcome {
  query: string;
  t: Translation;
  index: VerseIndex;
  shelves: Shelf[];
  labelled: boolean;
  set?: "historical" | "held-out";
  comparison: Comparison;
  meaningLost: boolean;
}

async function runCase(query: string, c: (BenchCase & { set?: Outcome["set"] }) | undefined, fallback: { translation: string; shelves: Shelf[] }): Promise<Outcome> {
  const shelfList: Shelf[] = c ? ["protestant", ...(c.extraShelf ? [c.extraShelf] : [])] : fallback.shelves;
  const shelves = shelfSet(shelfList);
  const [t, index, topics] = await Promise.all([loadTranslation(c?.translation ?? (c ? "kjv" : fallback.translation)), loadIndex(), loadTopics()]);
  const eligible = (i: number) => {
    const r = index.ref(i);
    return shelves.has(book(r.book)?.shelf ?? "protestant") && !!t.verse(r);
  };
  const found = search(t, query, shelves);
  const exact = (found.kind === "passage" ? found.verses : found.kind === "search" ? found.results : [])
    .map((v) => index.of(osisOf(v)))
    .filter((i): i is number => i !== undefined && eligible(i));
  const meaning = await semanticSearch(query, shelves, DEPTH + 4).then((h) => h.map((x) => x.verse).filter(eligible), () => null);
  const topic = votedVerses(topics, query, DEPTH + 4).filter(eligible);
  const fused = fuse([meaning ?? [], topic]);
  const labels = c ? goldVerses(c.gold, index.of, eligible) : new Set<number>();
  return {
    query, t, index, shelves: shelfList, labelled: !!c, set: c?.set,
    comparison: compare({ exact, meaning: meaning ?? [], topic, fused }, labels, DEPTH),
    meaningLost: meaning === null,
  };
}

export function RetrievalView() {
  const study = useStudy();
  const [picked, setPicked] = useState(FEATURED[0]);
  const [own, setOwn] = useState("");
  const [out, setOut] = useState<Outcome | "loading" | { error: string }>("loading");
  const [filter, setFilter] = useState<Filter>("all");
  const asked = useRef(0);

  const go = (query: string, labelled: boolean) => {
    const c = labelled ? ALL_CASES.find((x) => x.query === query) : undefined;
    const ticket = ++asked.current;
    setOut("loading");
    setFilter("all");
    runCase(query, c, { translation: study.translation, shelves: study.shelves }).then(
      (o) => ticket === asked.current && setOut(o),
      (e: unknown) => ticket === asked.current && setOut({ error: e instanceof Error ? e.message : String(e) }),
    );
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => go(picked, true), []);

  const pick = (q: string) => { setPicked(q); setOwn(""); go(q, true); };

  return (
    <LabSection
      title="Retrieval workshop"
      lede="One question, the passages each finder actually returns, side by side. The labelled passages are the answers a reader marked for the benchmark; a finder can return a good passage nobody labelled. The questions offered first are the ones where the finders part ways in the offline report."
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap gap-1.5">
          {FEATURED.map((q) => (
            <Button key={q} variant={picked === q && !own ? "secondary" : "ghost"} size="sm" className="h-7 px-2 text-xs" onClick={() => pick(q)}>{q}</Button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-0 gap-1 text-sm">
            <span className="text-muted-foreground">Benchmark question</span>
            <select className="max-w-full rounded-md border border-border bg-card px-3 py-2" value={own ? "" : picked} onChange={(e) => pick(e.target.value)} aria-label="Benchmark question">
              {own && <option value="" disabled>Your own question</option>}
              <optgroup label="Historical questions">
                {ALL_CASES.filter((c) => c.set === "historical").map((c) => <option key={c.query} value={c.query}>{c.query}</option>)}
              </optgroup>
              <optgroup label="Held-out examples">
                {ALL_CASES.filter((c) => c.set === "held-out").map((c) => <option key={c.query} value={c.query}>{c.query}</option>)}
              </optgroup>
            </select>
          </label>
          <form className="flex min-w-[16rem] flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); if (own.trim()) go(own.trim(), false); }}>
            <Input value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or ask your own, without labels" aria-label="Your own question" />
            <Button type="submit" variant="brand" disabled={!own.trim()}>Compare</Button>
          </form>
        </div>

        {out === "loading" ? (
          <div className="grid place-items-center py-16"><Spinner /></div>
        ) : "error" in out ? (
          <p role="alert" className="text-sm text-muted-foreground">The finders could not run: {out.error}</p>
        ) : (
          <Result out={out} filter={filter} setFilter={setFilter} onOpen={(i) => study.read(out.index.ref(i), { select: true })} />
        )}
      </div>
    </LabSection>
  );
}

function Result({ out, filter, setFilter, onOpen }: { out: Outcome; filter: Filter; setFilter: (f: Filter) => void; onOpen: (verse: number) => void }) {
  const c = out.comparison;
  const [all, setAll] = useState(false);
  const rows = useMemo(() => c.rows.filter((r) => filter === "all" || (filter === "labelled" ? r.labelled : Object.keys(r.ranks).filter((m) => m !== "fused").length === 1)), [c, filter]);
  const shown = all ? rows : rows.slice(0, 30);
  const where = `${out.t.meta.abbr}, ${out.shelves.length === 1 ? "the Protestant canon" : out.shelves.map((s) => (s === "protestant" ? "the Protestant canon" : `the ${s}`)).join(" and ")}`;

  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted-foreground">
        “{out.query}”, read in the {where}{out.set ? `; a ${out.set === "held-out" ? "held-out example" : "historical question"} with ${c.labelled} labelled ${c.labelled === 1 ? "verse" : "verses"}` : "; no labels, so only agreement shows"}.
      </p>
      {out.meaningLost && <p role="status" className="text-xs text-muted-foreground">Meaning search is unavailable (pnpm data:embed); its column is empty and the fused list is topic votes alone.</p>}

      <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {METHODS.map((m) => {
          const returned = c.rows.filter((r) => r.ranks[m]).length;
          return (
            <div key={m} className="bg-card p-4">
              <div className="text-sm font-semibold">{LABEL[m]}</div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{GIST[m]}</p>
              <p className="mt-3 font-garamond text-2xl tabular-nums leading-none">
                {out.labelled ? <>{c.found[m]}<span className="text-base text-muted-foreground"> of {c.labelled} labelled</span></> : <>{returned}<span className="text-base text-muted-foreground"> passages</span></>}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {m === "fused" ? "reorders meaning and topic votes" : returned ? `${c.alone[m]} only it returned` : "returned nothing"}
              </p>
            </div>
          );
        })}
      </div>
      {out.labelled && <p className="font-garamond text-lg">{verdict(c)}</p>}

      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        {(["all", "labelled", "alone"] as const).filter((f) => f !== "labelled" || out.labelled).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} className="h-7 px-2 text-xs" onClick={() => setFilter(f)}>
            {f === "all" ? `Every passage returned (${c.rows.length})` : f === "labelled" ? "Labelled" : "Found by one finder only"}
          </Button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{filter === "labelled" ? "No finder returned a labelled passage." : "Nothing to show."}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[40rem] text-sm">
            <caption className="sr-only">Passages returned for “{out.query}”, with each finder's rank among its first {DEPTH}</caption>
            <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Passage</th>
                {METHODS.map((m) => <th key={m} scope="col" className="w-20 px-2 py-2 text-center font-medium">{LABEL[m]}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => <Line key={r.verse} row={r} out={out} onOpen={onOpen} />)}
            </tbody>
          </table>
          {rows.length > shown.length && (
            <div className="border-t border-border p-2 text-center">
              <Button variant="ghost" size="sm" onClick={() => setAll(true)}>Show all {rows.length}</Button>
            </div>
          )}
        </div>
      )}

      {out.labelled && c.missed.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">Labelled, not reached by any finder</h3>
          <p className="mt-1 text-xs text-muted-foreground">Within each finder's first {DEPTH}. These are the misses the offline report counts against recall.</p>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {c.missed.map((v) => (
              <li key={v}><button type="button" className="text-brand hover:underline" onClick={() => onOpen(v)}>{formatRef(out.index.ref(v))}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Line({ row, out, onOpen }: { row: Row; out: Outcome; onOpen: (verse: number) => void }) {
  const ref = out.index.ref(row.verse);
  const text = out.t.verse(ref)?.text ?? "";
  return (
    <tr className={cn("border-b border-border/60 last:border-0", row.labelled && "bg-brand/5")}>
      <td className={cn("px-3 py-2 align-top", row.labelled && "border-l-2 border-l-brand")}>
        <button type="button" onClick={() => onOpen(row.verse)} className="text-xs font-semibold text-brand hover:underline" title={`Open ${bookName(ref.book)} ${ref.chapter}:${ref.verse}`}>
          {formatRef(ref)}
        </button>
        {row.labelled && <span className="ml-2 text-micro uppercase tracking-wide text-muted-foreground">labelled</span>}
        <p className="mt-0.5 line-clamp-2 font-garamond text-[0.9375rem] leading-snug text-foreground/90">{text}</p>
      </td>
      {METHODS.map((m) => (
        <td key={m} className="px-2 py-2 text-center align-top tabular-nums">
          {row.ranks[m] ? <span className={cn("inline-block min-w-7 rounded px-1 py-0.5", row.ranks[m]! <= 5 ? "bg-foreground/10 font-semibold" : "text-muted-foreground")}>{row.ranks[m]}</span> : <span aria-label="not returned" className="text-muted-foreground/40">·</span>}
        </td>
      ))}
    </tr>
  );
}
