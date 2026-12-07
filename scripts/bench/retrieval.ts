// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import { createServer } from "vite";
import { QUESTIONS } from "./questions.ts";

const root = join(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(join(root, "public/data", path));
const refs: string[] = JSON.parse(read("refs.json").toString());
const meta = JSON.parse(read("embeddings.json").toString());
const raw = read("embeddings.i8");
if (raw.byteLength !== meta.count * meta.dim || refs.length !== meta.count) {
  throw new Error("The embedding index does not match refs.json. Rebuild with pnpm data:embed.");
}
const vectors = new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength);
const topics = JSON.parse(read("topics.json").toString());
env.cacheDir = join(root, "data-src/models");
env.allowRemoteModels = false;
const embed = await pipeline("feature-extraction", meta.model, { dtype: "q8", local_files_only: true });

type Case = { query: string; gold: string[]; translation?: string; extraShelf?: string };
const heldOut: Case[] = [
  { query: "breath enters the valley of bones", gold: ["Ezek.37.1-14"] },
  { query: "the first murder between brothers", gold: ["Gen.4.3-12"] },
  { query: "a woman hides the spies under flax", gold: ["Josh.2.1-7"] },
  { query: "what shall we say then shall we continue in sin", gold: ["Rom.6.1-2"] },
  { query: "meaningless", gold: ["Eccl.1.2"], translation: "web" },
  { query: "John 11:35", gold: ["John.11.35"] },
  { query: "a widow beheads the general", gold: ["Jdt.13.6-10"], translation: "dra", extraShelf: "deuterocanon" },
];

const server = await createServer({ root, server: { middlewareMode: true }, appType: "custom" });
try {
  const { osisOf, book } = await server.ssrLoadModule("/src/lib/canon.ts");
  const { Translation } = await server.ssrLoadModule("/src/lib/bible.ts");
  const { search } = await server.ssrLoadModule("/src/lib/search.ts");
  const { votedVerses } = await server.ssrLoadModule("/src/lib/topics.ts");
  const { fuse } = await server.ssrLoadModule("/src/lib/semantic.ts");
  const catalogue = JSON.parse(read("translations.json").toString());
  const refIds = new Map(refs.map((ref, index) => [ref, index]));
  const translations = new Map();
  const group = async (title: string, cases: Case[]) => {
    const methods = ["Exact", "Semantic", "Topic votes", "Meaning fusion"] as const;
    const totals = methods.map(() => ({ recall: 0, ndcg: 0, empty: 0 }));
    const failures: string[] = [];
    for (const { query, gold, translation = "kjv", extraShelf } of cases) {
      if (!translations.has(translation)) {
        const item = catalogue.find((entry: { id: string }) => entry.id === translation);
        if (!item) throw new Error(`Unknown translation ${translation}`);
        translations.set(translation, new Translation(item, JSON.parse(read(`bible/${translation}.json`).toString())));
      }
      const t = translations.get(translation);
      const shelves = new Set(["protestant", ...(extraShelf ? [extraShelf] : [])]);
      const eligible = (i: number) => {
        const [id, chapter, verse] = refs[i].split(".");
        return shelves.has(book(id)?.shelf ?? "protestant") && !!t.verse({ book: id, chapter: +chapter, verse: +verse });
      };
      const labels = new Set<number>();
      for (const range of gold) {
        const [id, c, span] = range.split(".");
        const [first, last = first] = span.split("-").map(Number);
        for (let v = first; v <= last; v++) {
          const i = refIds.get(`${id}.${c}.${v}`);
          if (i !== undefined && eligible(i)) labels.add(i);
        }
      }
      if (!labels.size) throw new Error(`No eligible gold passages for ${query}`);
      const exactResult = search(t, query, shelves);
      const exact = (exactResult.kind === "passage" ? exactResult.verses : exactResult.kind === "search" ? exactResult.results : [])
        .map((verse: Parameters<typeof osisOf>[0]) => refIds.get(osisOf(verse)))
        .filter((i: number | undefined): i is number => i !== undefined && eligible(i));
      const out = await embed(meta.query + query, { pooling: "cls", normalize: true });
      const q = out.data as Float32Array;
      const scores: { i: number; score: number }[] = [];
      for (let i = 0; i < refs.length; i++) {
        if (!eligible(i)) continue;
        let score = 0;
        for (let d = 0; d < meta.dim; d++) score += q[d] * vectors[i * meta.dim + d];
        scores.push({ i, score });
      }
      const semantic = scores.sort((a, b) => b.score - a.score).slice(0, 24).map(({ i }) => i);
      const votes = (votedVerses(topics, query) as number[]).filter(eligible);
      const results = [exact, semantic, votes, fuse([semantic, votes]) as number[]];
      const missed: string[] = [];
      for (const [i, list] of results.entries()) {
        const found = list.slice(0, 20).filter((ref) => labels.has(ref)).length;
        totals[i].recall += found / labels.size;
        const discount = (j: number) => 1 / Math.log2(j + 2);
        const ideal = Array.from({ length: Math.min(labels.size, 10) }, (_, j) => discount(j)).reduce((a, b) => a + b, 0);
        totals[i].ndcg += list.slice(0, 10).reduce((sum, ref, j) => sum + (labels.has(ref) ? discount(j) : 0), 0) / ideal;
        if (!found) { totals[i].empty++; missed.push(methods[i]); }
      }
      if (missed.length) failures.push(`| ${query} | ${missed.join(", ")} |`);
    }
    console.log(`## ${title} (${cases.length} queries)\n`);
    console.log("| Method | Mean recall@20 | Mean nDCG@10 | Queries with no label in top 20 |\n|---|---:|---:|---:|");
    totals.forEach((m, i) => console.log(`| ${methods[i]} | ${(m.recall / cases.length).toFixed(3)} | ${(m.ndcg / cases.length).toFixed(3)} | ${m.empty} |`));
    console.log("\n| Query | Methods that missed all labels |\n|---|---|");
    console.log(failures.join("\n"), "\n");
  };
  await group("Historical questions", QUESTIONS.map(([query, gold]) => ({ query, gold })));
  await group("Held-out examples", heldOut);
} finally {
  await server.close();
}
