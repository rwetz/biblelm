// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Counts a phrase in each translation off the main thread (phraseScan.ts).

import { findPhrase, joinVerses, type PhraseText } from "./phraseScan";

type Req =
  | { id: number; kind: "load"; key: string; texts: string[] }
  | { id: number; kind: "find"; key: string; q: string; limit: number };

const loaded = new Map<string, PhraseText>();

self.onmessage = (e: MessageEvent<Req>) => {
  const r = e.data;
  try {
    if (r.kind === "load") {
      if (!loaded.has(r.key)) loaded.set(r.key, joinVerses(r.texts));
      return self.postMessage({ id: r.id, ok: true });
    }
    const t = loaded.get(r.key);
    if (!t) throw new Error(`no text for ${r.key}`);
    return self.postMessage({ id: r.id, ok: true, ...findPhrase(t, r.q, r.limit) });
  } catch (err) {
    self.postMessage({ id: r.id, ok: false, error: String((err as Error)?.message ?? err) });
  }
};
