// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Motif trails: name a motif, review the passages proposed for it in canonical
// order, keep the ones that belong and save them to a notebook (one note per
// verse, tagged with the motif). The finders propose; the reader decides.

import { useState } from "react";
import { DevHint } from "@/app/controls";
import { toast } from "sonner";
import { Button, Icon, Input, SectionLabel, Spinner, cn } from "@nexis/design";
import { useStuck } from "@/glass/PaneBar";
import type { Translation, VerseIndex } from "@/lib/bible";
import { book as bookOf, formatRef, osisOf } from "@/lib/canon";
import { useTopics } from "@/lib/hooks";
import { countWord, find } from "@/lib/search";
import { semanticSearch } from "@/lib/semantic";
import { votedVerses } from "@/lib/topics";
import { motifTag, trail, type Evidence, type TrailStop } from "@/lib/trails";
import { useNotebooks } from "@/store/notebooks";
import { shelfSet, useStudy } from "@/store/study";

const EVIDENCE: Record<Evidence, string> = { word: "names it", meaning: "near in meaning", topic: "topic index" };
const SUGGESTED = ["wilderness", "covenant", "living water", "shepherd", "exile and return", "the stranger"];

export function Trails({ t, index }: { t: Translation; index: VerseIndex }) {
  const [mark, stuck] = useStuck();
  const study = useStudy();
  const [topics] = useTopics();
  const { notebooks, notes, createNotebook, addNote, setActive } = useNotebooks();
  const [motif, setMotif] = useState("");
  const [stops, setStops] = useState<TrailStop[] | "loading" | null>(null);
  const [kept, setKept] = useState<Set<number>>(new Set());
  const [shown, setShown] = useState("");
  const [meaningLost, setMeaningLost] = useState(false);

  const follow = async (m: string) => {
    const q = m.trim();
    if (!q) return;
    setMotif(q);
    setShown(q);
    setStops("loading");
    setKept(new Set());
    const shelves = shelfSet(study.shelves);
    // The word itself, when the motif is one word (a phrase is left to meaning and topics).
    // Ranked by how much of the verse the word is (a passing mention ranks low), the 60 densest kept.
    const word = /^\p{L}+$/u.test(q)
      ? find(t, q, shelves, 2000).results
          .map((v) => ({ v, density: countWord(q, v.text) / (v.text.split(/\s+/).length || 1) }))
          .sort((a, b) => b.density - a.density)
          .slice(0, 60)
          .map(({ v }) => index.of(osisOf(v)))
          .filter((i): i is number => i !== undefined)
      : [];
    const meaning = await semanticSearch(q, shelves, 40).then((h) => h.map((x) => x.verse), () => null);
    setMeaningLost(meaning === null);
    const topic = votedVerses(topics ?? [], q, 40).filter((v) => shelves.has(bookOf(index.ref(v).book)?.shelf ?? "protestant"));
    setStops(trail({ word, meaning: meaning ?? [], topic }));
  };

  const toggle = (v: number) => setKept((k) => (k.has(v) ? new Set([...k].filter((x) => x !== v)) : new Set([...k, v])));

  const save = () => {
    if (!Array.isArray(stops) || !kept.size) return;
    const title = `Trail: ${shown}`;
    const existing = notebooks.find((b) => b.title === title);
    const nb = existing?.id ?? createNotebook({ title, description: `Passages on ${shown}, followed through Scripture.`, translations: [study.translation, ...study.parallel], shelves: study.shelves });
    const already = new Set(notes.filter((n) => n.notebook === nb).map((n) => n.start));
    let added = 0;
    for (const v of stops.map((s) => s.verse).filter((v) => kept.has(v))) {
      const start = index.refs[v];
      if (!start || already.has(start)) continue;
      addNote({ notebook: nb, start, body: "", tags: ["trail", motifTag(shown)] });
      added++;
    }
    setActive(nb);
    toast.success(existing ? "Added to the trail's notebook" : "Trail saved", {
      description: `${added} ${added === 1 ? "passage" : "passages"} in ${title}${added < kept.size ? ", the rest were already there" : ""}.`,
      action: { label: "Open", onClick: () => study.go("notebooks") },
    });
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-(--gutter) pb-24 pt-6">
        <SectionLabel>Motif trails</SectionLabel>
        <p className="mt-2 text-sm text-muted-foreground">
          Follow a motif through Scripture from Genesis on. Passages are proposed by the word itself, by meaning and by the topic index, then set in canonical
          order. Keep the ones that belong and save them to a notebook.
        </p>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void follow(motif); }}>
          <Input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="A motif, e.g. wilderness" aria-label="Motif" />
          <Button type="submit" variant="brand" disabled={stops === "loading" || !motif.trim()}>{stops === "loading" ? <Spinner /> : "Follow"}</Button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SUGGESTED.map((s) => (
            <Button key={s} variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => void follow(s)}>{s}</Button>
          ))}
        </div>

        {Array.isArray(stops) && (
          <div className="mt-6">
            {meaningLost && <p role="status" className="mb-2 text-xs text-muted-foreground">Meaning search is unavailable<DevHint cmd="data:embed" />; this trail uses the word and the topic index.</p>}
            {stops.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing found for “{shown}” on the enabled shelves.</p>
            ) : (
              <>
                <div ref={mark} aria-hidden className="h-px" />
                <div data-pane-bar data-stuck={stuck ? "" : undefined} className="sticky top-0 z-10 -mx-2 mb-2 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-2 py-2">
                  <span className="text-sm text-muted-foreground">{kept.size} of {stops.length} kept</span>
                  <span className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setKept(kept.size === stops.length ? new Set() : new Set(stops.map((s) => s.verse)))}>
                      {kept.size === stops.length ? "Keep none" : "Keep all"}
                    </Button>
                    <Button variant="brand" size="sm" disabled={!kept.size} onClick={save}><Icon name="document" /> Save to a notebook</Button>
                  </span>
                </div>
                <ol className="relative space-y-1 border-l border-border pl-4">
                  {stops.map((s) => {
                    const ref = index.ref(s.verse);
                    const text = t.verse(ref)?.text;
                    const on = kept.has(s.verse);
                    return (
                      <li key={s.verse} className="relative">
                        <span className={cn("absolute -left-[21px] top-3.5 size-2.5 rounded-full border border-brand", on ? "bg-brand" : "bg-background")} />
                        <div className={cn("flex items-start gap-3 rounded-lg px-3 py-2", on && "bg-muted/50")}>
                          <input type="checkbox" checked={on} onChange={() => toggle(s.verse)} aria-label={`Keep ${formatRef(ref)}`} className="mt-1.5 accent-brand" />
                          <div className="min-w-0 flex-1">
                            <button type="button" onClick={() => study.read(ref, { select: true })} className="text-xs font-semibold text-brand hover:underline">{formatRef(ref)}</button>
                            <span className="ml-2 text-micro text-muted-foreground">{s.evidence.map((e) => EVIDENCE[e]).join(" · ")}</span>
                            <p className="mt-0.5 font-garamond text-base leading-7 text-foreground/90">{text ?? <span className="text-muted-foreground">Not in the {t.meta.abbr}.</span>}</p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
