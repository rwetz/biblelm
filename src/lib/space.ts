// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The space of meaning, as the app draws it: the verse embeddings search
// already uses (39,904 verses, 384 numbers each, int8), seen along the three
// directions in which the parts of the Bible differ most, and the KJV to say
// what each point is. Everything drawn is a real verse with its reference.

import { useEffect, useState } from "react";
import { getBinary, getJson, loadIndex, loadTranslation, type Translation, type VerseIndex } from "@/lib/bible";
import { book, formatRef } from "@/lib/canon";
import { genreOf } from "@/lib/jev";

export interface Vectors {
  v: Int8Array;
  dim: number;
  count: number;
  scale: number;
}

let vectors: Promise<Vectors> | null = null;
export function loadVectors(): Promise<Vectors> {
  vectors ??= Promise.all([getJson<{ dim: number; count: number; scale: number }>("embeddings.json"), getBinary("embeddings.i8")]).then(([m, buf]) => ({
    v: new Int8Array(buf),
    dim: m.dim,
    count: m.count,
    scale: m.scale,
  }));
  return vectors;
}

/** Cosine of two verses (the vectors are unit length before quantising, so a dot product, rescaled). */
export function cosine(x: Vectors, a: number, b: number): number {
  const { v, dim, scale } = x;
  let s = 0;
  for (let d = 0; d < dim; d++) s += v[a * dim + d] * v[b * dim + d];
  return s / (scale * scale);
}

/** Cosine of a verse and a unit float vector. */
export function cosineTo(x: Vectors, a: number, q: Float32Array): number {
  const { v, dim, scale } = x;
  let s = 0;
  for (let d = 0; d < dim; d++) s += v[a * dim + d] * q[d];
  return s / scale;
}

/** A verse's vector as floats. */
export const vectorOf = (x: Vectors, i: number): Float32Array => Float32Array.from(x.v.subarray(i * x.dim, (i + 1) * x.dim), (n) => n / x.scale);

export interface Space {
  /** Every verse's place, `dims` numbers each, mostly within -1..1. */
  proj: Float32Array;
  dims: number;
  count: number;
  /** Where a unit vector (a query) lands. */
  place: (q: Float32Array) => number[];
}



/**
 * Flattened, most verses crowd the middle. Keep each verse's direction but
 * set its distance from the middle by rank, so the points fill the ball
 * evenly and what lies near what can be seen. Changes `proj` in place and
 * returns the same move for a query.
 */
function evenOut(proj: Float32Array, k: number, count: number): (v: number[]) => number[] {
  const radius = (v: ArrayLike<number>, o: number) => {
    let r = 0;
    for (let c = 0; c < k; c++) r += v[o + c] ** 2;
    return Math.sqrt(r) || 1e-9;
  };
  const sorted = Float32Array.from({ length: count }, (_, i) => radius(proj, i * k)).sort();
  const to = (r: number) => {
    let lo = 0;
    let hi = count;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (sorted[m] < r) lo = m + 1;
      else hi = m;
    }
    return Math.cbrt(lo / count) * 1.05;
  };
  for (let i = 0; i < count; i++) {
    const r = radius(proj, i * k);
    const f = to(r) / r;
    for (let c = 0; c < k; c++) proj[i * k + c] *= f;
  }
  return (v) => {
    const r = radius(v, 0);
    return v.map((x) => (x * to(r)) / r);
  };
}

let parts: Promise<Space> | null = null;
/**
 * The space seen along the three directions in which the parts of the Bible
 * (Law, History, Wisdom, Prophets, Gospels, Letters, Apocalyptic) differ
 * most: still a straight projection of the real vectors, chosen so that
 * neighbourhoods mean something. Verses outside the 66 books sit at the middle.
 */
export function loadPartsSpace(): Promise<Space> {
  parts ??= Promise.all([loadVectors(), loadIndex(), loadCanon()]).then(([x, idx, canon]) => {
    const { v, dim, count, scale } = x;
    const genre = idx.refs.map((r) => genreOf(r.slice(0, r.indexOf("."))));
    const names = [...new Set(genre.filter((g, i) => canon[i] && g !== "Other"))];
    const means = names.map(() => new Float64Array(dim));
    const n = names.map(() => 0);
    for (let i = 0; i < count; i++) {
      const g = names.indexOf(genre[i]);
      if (!canon[i] || g < 0) continue;
      n[g]++;
      for (let d = 0; d < dim; d++) means[g][d] += v[i * dim + d];
    }
    means.forEach((m, g) => m.forEach((_, d) => (m[d] /= n[g] * scale)));
    const mu = new Float64Array(dim);
    for (const m of means) for (let d = 0; d < dim; d++) mu[d] += m[d] / means.length;
    const B = means.map((m) => m.map((x, d) => x - mu[d]));
    // The top three directions of the parts' means, by power iteration with deflation.
    const axes: Float64Array[] = [];
    for (let c = 0; c < 3; c++) {
      let a = new Float64Array(dim).map((_, d) => Math.sin(d * (c + 1) * 0.7) + 0.1);
      for (let it = 0; it < 60; it++) {
        const next = new Float64Array(dim);
        for (const row of B) {
          let s = 0;
          for (let d = 0; d < dim; d++) s += row[d] * a[d];
          for (let d = 0; d < dim; d++) next[d] += row[d] * s;
        }
        for (const prev of axes) {
          let s = 0;
          for (let d = 0; d < dim; d++) s += next[d] * prev[d];
          for (let d = 0; d < dim; d++) next[d] -= s * prev[d];
        }
        const norm = Math.hypot(...next) || 1;
        a = next.map((x) => x / norm);
      }
      axes.push(a);
    }
    const proj = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      if (!canon[i]) continue;
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let d = 0; d < dim; d++) s += (v[i * dim + d] / scale - mu[d]) * axes[c][d];
        proj[i * 3 + c] = s;
      }
    }
    const even = evenOut(proj, 3, count);
    return {
      proj,
      dims: 3,
      count,
      place: (q: Float32Array) =>
        even(
          axes.map((a) => {
            let s = 0;
            for (let d = 0; d < dim; d++) s += (q[d] - mu[d]) * a[d];
            return s;
          }),
        ),
    };
  });
  return parts;
}
export const usePartsSpace = () => useLoaded(loadPartsSpace);

/** A promise as state: undefined while it is pending. */
export function useLoaded<T>(load: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [v, setV] = useState<T>();
  useEffect(() => {
    let live = true;
    load().then((x) => live && setV(() => x), () => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}

export const useVectors = () => useLoaded(loadVectors);

export interface Bible {
  t: Translation;
  index: VerseIndex;
  /** A verse's words by its place in the index. */
  text: (i: number) => string;
  label: (i: number) => string;
  /** Book of a verse, by index. */
  book: (i: number) => string;
}

let bible: Promise<Bible> | null = null;
/** The KJV by index, for the Lab's drawings (the pages themselves read in your translation). */
export function loadBible(): Promise<Bible> {
  bible ??= Promise.all([loadTranslation("kjv"), loadIndex()]).then(([t, index]) => ({
    t,
    index,
    text: (i) => t.verse(index.ref(i))?.text ?? "",
    label: (i) => formatRef(index.ref(i)),
    book: (i) => index.refs[i].split(".")[0],
  }));
  return bible;
}
export const useBible = () => useLoaded(loadBible);

/** The nearest verses to a verse by brute force over the index (a few milliseconds), itself left out. */
export function nearest(x: Vectors, i: number, k = 8, allowed?: (j: number) => boolean): { verse: number; sim: number }[] {
  const out: { verse: number; sim: number }[] = [];
  for (let j = 0; j < x.count; j++) {
    if (j === i || (allowed && !allowed(j))) continue;
    const s = cosine(x, i, j);
    if (out.length < k || s > out[out.length - 1].sim) {
      out.push({ verse: j, sim: s });
      out.sort((a, b) => b.sim - a.sim);
      if (out.length > k) out.pop();
    }
  }
  return out;
}

/** Which verses are in the 66 books (the index also holds the deuterocanon, in canonical order, and 1 Enoch at the end). */
let canon: Promise<Uint8Array> | null = null;
export function loadCanon(): Promise<Uint8Array> {
  canon ??= loadIndex().then((idx) => Uint8Array.from(idx.refs, (r) => ((book(r.slice(0, r.indexOf(".")))?.shelf ?? "protestant") === "protestant" ? 1 : 0)));
  return canon;
}
export const useCanon = () => useLoaded(loadCanon);

/** The words of a verse, to tell near-duplicates apart. */
const wordsOf = (s: string) => new Set(s.toLowerCase().match(/[a-z']+/g) ?? []);
const overlap = (a: Set<string>, b: Set<string>) => {
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n / Math.max(1, Math.min(a.size, b.size));
};

/**
 * Of the nearest verses, in order, the first `k` worth showing: none from the
 * chapter the reader is already in (the verse next door is not a find), and
 * none that says nearly what one already kept says (Ezekiel 18:22 and 33:16).
 */
export function distinctNear<T>(items: T[], at: (t: T) => { book: string; chapter: number; text: string } | undefined, from: { book: string; chapter: number }, k: number): T[] {
  const kept: { t: T; words: Set<string> }[] = [];
  for (const t of items) {
    const v = at(t);
    if (!v || (v.book === from.book && v.chapter === from.chapter)) continue;
    const words = wordsOf(v.text);
    if (kept.some((o) => overlap(o.words, words) > 0.6)) continue;
    kept.push({ t, words });
    if (kept.length >= k) break;
  }
  return kept.map((o) => o.t);
}
