// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// What a notebook keeps returning to: the verses its notes and highlights are
// on, gathered into two or three themes by meaning (k-means on search's
// embeddings, seeded farthest first) and each named by the topic its verses
// share most. Read only from the notes; nothing is written back.

import { useEffect, useMemo, useState } from "react";
import { SectionLabel } from "@nexis/design";
import { formatRef, parseOsis } from "@/lib/canon";
import { useIndex, useTranslation } from "@/lib/hooks";
import { cosine, useVectors, vectorOf, type Vectors } from "@/lib/space";
import { loadTopics, topicsForVerse } from "@/lib/topics";
import { useStudy } from "@/store/study";

/** One letter added, dropped or changed. */
export function oneEditApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/** `ids` in `k` groups by meaning: farthest-first seeds, then a few rounds of k-means. */
export function themesOf(x: Vectors, ids: number[], k: number): number[][] {
  const seeds = [ids[0]];
  while (seeds.length < k) seeds.push(ids.reduce((b, i) => (Math.min(...seeds.map((s) => cosine(x, s, i))) < Math.min(...seeds.map((s) => cosine(x, s, b))) ? i : b), ids[0]));
  let centres = seeds.map((s) => vectorOf(x, s));
  let assign: number[] = [];
  for (let it = 0; it < 8; it++) {
    assign = ids.map((i) => {
      const v = vectorOf(x, i);
      return centres.map((c) => c.reduce((s, n, d) => s + n * v[d], 0)).reduce((b, s, j, all) => (s > all[b] ? j : b), 0);
    });
    centres = centres.map((c, j) => {
      const mem = ids.filter((_, m) => assign[m] === j);
      if (!mem.length) return c;
      const m = new Float32Array(x.dim);
      for (const i of mem) vectorOf(x, i).forEach((n, d) => (m[d] += n / mem.length));
      return m;
    });
  }
  return centres.map((_, j) => ids.filter((_, m) => assign[m] === j)).filter((g) => g.length);
}

/** A theme's name: the topic its verses vote for most, by its better-attested spelling (the index has "sheperd" beside "shepherd"). */
async function nameOf(group: number[]): Promise<string> {
  const tally = new Map<string, number>();
  for (const v of group) for (const { topic } of await topicsForVerse(v, 6)) tally.set(topic.name, (tally.get(topic.name) ?? 0) + 1 + topic.p.length / 1e6);
  const best = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!best) return "";
  const all = await loadTopics();
  const size = (n: string) => all.find((t) => t.name === n)?.p.length ?? 0;
  return all.filter((t) => oneEditApart(t.name, best) && t.p.length > size(best)).sort((a, b) => b.p.length - a.p.length)[0]?.name ?? best;
}

export function NotebookThemes({ verses, onOpen }: { verses: string[]; onOpen: (osis: string) => void }) {
  const [index] = useIndex();
  const x = useVectors();
  const translation = useStudy((s) => s.translation);
  const [t] = useTranslation(translation);
  const key = [...new Set(verses)].sort().join(",");
  const groups = useMemo(() => {
    if (!index || !x) return null;
    const ids = [...new Set(key.split(",").map((o) => index.of(o)).filter((i): i is number => i !== undefined))];
    if (ids.length < 6) return null;
    return themesOf(x, ids, ids.length >= 9 ? 3 : 2);
  }, [index, x, key]);
  const [names, setNames] = useState<string[] | null>(null);
  useEffect(() => {
    setNames(null);
    if (!groups) return;
    let live = true;
    Promise.all(groups.map(nameOf)).then((n) => live && setNames(n), () => {});
    return () => {
      live = false;
    };
  }, [groups]);
  if (!groups || !index || !t || !names) return null;
  return (
    <section className="mt-8">
      <SectionLabel>What these notes keep returning to</SectionLabel>
      <div className="mt-3 grid gap-6 md:grid-cols-3">
        {groups.map((g, k) => (
          <div key={k} className="space-y-2">
            <h3 className="font-blackletter text-2xl capitalize">{names[k] || "Unnamed"}</h3>
            {g.slice(0, 6).map((v) => {
              const r = index.ref(v);
              const text = t.verse(r)?.text ?? "";
              return (
                <button key={v} type="button" onClick={() => onOpen(index.refs[v])} className="block text-left font-garamond text-sm leading-snug hover:text-brand">
                  <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{formatRef(parseOsis(index.refs[v]) ?? r)}</span> {text.length > 70 ? `${text.slice(0, 70).replace(/\s+\S*$/, "")}…` : text}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
