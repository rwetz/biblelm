// Exact phrase search over every translation at once, with counts, by reading
// each one straight through in a worker (everywhere.worker.ts, phraseScan.ts).
// A phrase matches from the start of a word; case is ignored.

import type { Translation, Verse } from "./bible";

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
const loads = new Map<string, Promise<unknown>>();
let idle: ReturnType<typeof setTimeout> | undefined;

/** The texts of every translation add up; drop them all after a few quiet minutes. */
const IDLE_MS = 4 * 60_000;
function stopWhenIdle() {
  clearTimeout(idle);
  idle = setTimeout(() => {
    if (pending.size > 0) return stopWhenIdle();
    worker?.terminate();
    worker = null;
    loads.clear();
  }, IDLE_MS);
}

function call<T>(msg: Record<string, unknown>): Promise<T> {
  stopWhenIdle();
  if (!worker) {
    worker = new Worker(new URL("./everywhere.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; error?: string }>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.ok) p.resolve(e.data);
      else p.reject(new Error(e.data.error));
    };
  }
  const id = ++seq;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    worker!.postMessage({ ...msg, id });
  });
}

export interface PhraseHits {
  translation: Translation;
  count: number;
  verses: Verse[];
}

/** How often `q` occurs in each translation, and its first verses. */
export async function findEverywhere(ts: Translation[], q: string, limit = 50): Promise<PhraseHits[]> {
  const phrase = q.trim().replace(/\s+/g, " ");
  if (!phrase) return [];
  return Promise.all(
    ts.map(async (t) => {
      const key = t.meta.id;
      let ready = loads.get(key);
      if (!ready) {
        ready = call({ kind: "load", key, texts: t.ownVerses.map((v) => v.text) });
        ready.catch(() => loads.delete(key));
        loads.set(key, ready);
      }
      await ready;
      const r = await call<{ count: number; verses: number[] }>({ kind: "find", key, q: phrase, limit });
      return { translation: t, count: r.count, verses: r.verses.map((i) => t.ownVerses[i]) };
    }),
  );
}
