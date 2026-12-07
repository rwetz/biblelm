// M9 shadow evaluation: does Jev's rerank make search better? For 30 study
// questions, take the app's semantic candidates (the top 20 by meaning, as
// SearchView sends them) and score two orders against hand-labelled answers:
// the embedding order alone, and the order after Jev's rerank, decided by the
// app's own decideRerank. Writes docs/evals/shadow.md.
//
//   node scripts/bench/shadow.ts       (TYPESAFE_API_KEY set; pnpm data:embed done)
//
// The labels are the passages a study Bible or a pastor would point to first;
// a candidate counts as relevant if it falls inside one. Relevance is binary.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { QUESTIONS } from "./questions.ts";
import { env, pipeline } from "@huggingface/transformers";
import { decideRerank, MODEL, rerankQuestions } from "../../src/lib/jev-contracts.ts";

const KEY = process.env.TYPESAFE_API_KEY?.trim();
if (!KEY) {
  console.error("Set TYPESAFE_API_KEY first.");
  process.exit(1);
}
const ROOT = join(import.meta.dirname, "..", "..");
const DATA = join(ROOT, "public", "data");
env.cacheDir = join(ROOT, "data-src", "models");
const ENDPOINT = "https://api.typesafe.ai/v1/systemone";
const K = 20;

// ── data ─────────────────────────────────────────────────────────────────
const refs = JSON.parse(readFileSync(join(DATA, "refs.json"), "utf8")) as string[];
const meta = JSON.parse(readFileSync(join(DATA, "embeddings.json"), "utf8")) as { model: string; dim: number; count: number; scale: number; query: string };
const vecs = new Int8Array(readFileSync(join(DATA, "embeddings.i8")).buffer.slice(0));
const kjv = JSON.parse(readFileSync(join(DATA, "bible", "kjv.json"), "utf8")) as { books: { osis: string; chapters: { c: number; v: [number, string][] }[] }[] };
const text = new Map<string, string>();
for (const b of kjv.books) for (const c of b.chapters) for (const [v, t] of c.v) text.set(`${b.osis}.${c.c}.${v}`, t.replace(/\[([^\]]*)\]/g, "$1").replace(/¶\s*/g, ""));
const NAMES: Record<string, string> = JSON.parse(readFileSync(join(ROOT, "src", "lib", "data", "books.json"), "utf8")).reduce((m: Record<string, string>, b: { osis: string; name: string }) => ((m[b.osis] = b.name), m), {});
const label = (osis: string) => {
  const [b, c, v] = osis.split(".");
  return `${NAMES[b] ?? b} ${c}:${v}`;
};

function goldSet(labels: string[]): Set<string> {
  const out = new Set<string>();
  for (const l of labels) {
    const [b, c, vs] = l.split(".");
    const [a, z] = vs.split("-").map(Number);
    for (let v = a; v <= (z ?? a); v++) out.add(`${b}.${c}.${v}`);
  }
  return out;
}

const embed = await pipeline("feature-extraction", meta.model, { dtype: "q8" });
async function candidates(q: string): Promise<string[]> {
  const out = await embed(meta.query + q, { pooling: "cls", normalize: true });
  const qv = out.data as Float32Array;
  const scores = new Float32Array(meta.count);
  for (let i = 0; i < meta.count; i++) {
    let s = 0;
    const o = i * meta.dim;
    for (let d = 0; d < meta.dim; d++) s += qv[d] * vecs[o + d];
    scores[i] = s;
  }
  // The 66 books: the default shelf.
  const idx = [...scores.keys()].filter((i) => !/^(Tob|Jdt|Wis|Sir|Bar|1Macc|2Macc|3Macc|4Macc|1Esd|2Esd|PrMan|AddEsth|AddDan|EsthGr|DanGr|PrAzar|Sus|Bel|EpJer|Ps151)\./.test(refs[i]));
  return idx.sort((a, b) => scores[b] - scores[a]).slice(0, K).map((i) => refs[i]);
}

async function jev(q: string, items: string[]) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, state: { question: q }, questions: rerankQuestions(q, items.map((r) => ({ ref: label(r), text: text.get(r) ?? "" }))) }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(body)}`);
  return decideRerank(items, body).map((x) => x.item);
}

// ── metrics (binary relevance) ───────────────────────────────────────────
const rr = (list: string[], g: Set<string>) => {
  const i = list.findIndex((r) => g.has(r));
  return i < 0 || i >= 10 ? 0 : 1 / (i + 1);
};
const pAt = (list: string[], g: Set<string>, k: number) => list.slice(0, k).filter((r) => g.has(r)).length / k;
const ndcg = (list: string[], g: Set<string>, k = 10) => {
  const dcg = list.slice(0, k).reduce((s, r, i) => s + (g.has(r) ? 1 / Math.log2(i + 2) : 0), 0);
  const ideal = Math.min(k, list.filter((r) => g.has(r)).length);
  let idcg = 0;
  for (let i = 0; i < ideal; i++) idcg += 1 / Math.log2(i + 2);
  return idcg ? dcg / idcg : 0;
};

type Row = { q: string; found: number; base: { rr: number; p5: number; nd: number; top: string }; jev: { rr: number; p5: number; nd: number; top: string } };
const rows: Row[] = [];
for (const [q, labels] of QUESTIONS) {
  const g = goldSet(labels);
  const base = await candidates(q);
  const ranked = await jev(q, base);
  const m = (l: string[]) => ({ rr: rr(l, g), p5: pAt(l, g, 5), nd: ndcg(l, g), top: label(l[0]) });
  rows.push({ q, found: base.filter((r) => g.has(r)).length, base: m(base), jev: m(ranked) });
  process.stdout.write(".");
}
console.log();

const mean = (f: (r: Row) => number) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
const f2 = (x: number) => x.toFixed(2);
const better = rows.filter((r) => r.jev.nd > r.base.nd + 1e-9).length;
const worse = rows.filter((r) => r.jev.nd < r.base.nd - 1e-9).length;
const summary = [
  ["MRR@10", mean((r) => r.base.rr), mean((r) => r.jev.rr)],
  ["Precision@5", mean((r) => r.base.p5), mean((r) => r.jev.p5)],
  ["nDCG@10", mean((r) => r.base.nd), mean((r) => r.jev.nd)],
] as const;

const md = `# Shadow evaluation: search with and without Jev (M9)

Run ${new Date().toISOString().slice(0, 10)} with \`node scripts/bench/shadow.ts\`, model alias \`${MODEL}\`.

30 study questions, typed as a person would. For each, the app's semantic
candidates (top ${K} by meaning over the 66 books, bge-small-en-v1.5, exactly
what SearchView hands to Jev) are scored in two orders against hand-labelled
passages: **without Jev** (embedding order) and **with Jev** (the app's
\`decideRerank\` over Jev's relevance scores). Jev can only reorder; it cannot
add a passage the embeddings missed, so both orders share the same
candidates. Relevance is binary: a candidate inside a labelled passage.

| Metric | Without Jev | With Jev | Change |
|---|---|---|---|
${summary.map(([n, a, b]) => `| ${n} | ${f2(a)} | ${f2(b)} | ${b >= a ? "+" : ""}${f2(b - a)} |`).join("\n")}

Jev improved nDCG@10 on ${better} questions, made it worse on ${worse}, and left
${rows.length - better - worse} unchanged. Labelled passages among the ${K}
candidates: ${rows.reduce((s, r) => s + r.found, 0)} in all, ${rows.filter((r) => !r.found).length} questions with none (no reordering can help those).

| Question | Labelled in top ${K} | nDCG@10 without | with | First result without | with |
|---|---|---|---|---|---|
${rows.map((r) => `| ${r.q} | ${r.found} | ${f2(r.base.nd)} | ${f2(r.jev.nd)} | ${r.base.top} | ${r.jev.top} |`).join("\n")}

The labels are the passages a study Bible would point to first, so a strong
result outside them counts as a miss for both orders alike.
`;
writeFileSync(join(ROOT, "docs", "evals", "shadow.md"), md);
console.log(summary.map(([n, a, b]) => `${n}: ${f2(a)} -> ${f2(b)}`).join("\n"));
console.log(`better ${better}, worse ${worse}`);
