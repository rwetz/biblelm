// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Settings, About, The KJV model: what BibleLM's own small GPT is made of,
// in figures a person can feel. Its whole alphabet, the text as it reads it,
// how long the King James would take to read aloud, and the model beside
// GPT-3. These lived in the Lab's Corpus room; the Lab now opens on its plate.
// Read from the study app's own KJV, so it works in a browser too.

import { useEffect, useState } from "react";
import { Panel } from "@nexis/design";
import { bundledCorpus, corpusStats } from "@/lib/backend";
import { Reading, ScaleField, TypeCase } from "@/features/lab/corpus/Figures";

interface Corpus {
  id: string;
  name: string;
  sizeBytes?: number;
  charCount?: number;
  wordCount?: number;
  vocabSize?: number;
}

export function KjvModel() {
  const [kjv, setKjv] = useState<Corpus | null>();
  const [sample, setSample] = useState<string>();
  useEffect(() => {
    let live = true;
    // The KJV alone, measured once and kept (corpusStats), not every shelf.
    corpusStats("kjv").then(
      (st) => live && setKjv({ id: "kjv", name: "King James Version", ...st }),
      () => live && setKjv(null),
    );
    (bundledCorpus.corpus_preview({ version: "kjv" }) as Promise<string>).then((s) => live && setSample(s), () => {});
    return () => { live = false; };
  }, []);

  return (
    <div data-setting="The KJV model" className="space-y-6 py-4">
      <p className="max-w-3xl font-garamond text-lg leading-relaxed">
        BibleLM's own model is a small GPT, trained from nothing on the King James Version. It reads letter by letter, never by word, and
        learns only which letter tends to follow which. Everything it writes in the Lab comes from that, and is labelled as its writing, never as Scripture.
      </p>
      {kjv === undefined ? (
        <p className="text-sm text-muted-foreground">Counting the King James…</p>
      ) : kjv === null ? (
        <p className="text-sm text-muted-foreground">The King James is not loaded yet. Build the data (pnpm data) and reopen this page.</p>
      ) : (
        <>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <TypeCase t={kjv} bundled />
            <Panel title="As the model sees it" meta={kjv.name}>
              {sample ? (
                <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-foreground/80">{sample}</pre>
              ) : (
                <p className="text-sm text-muted-foreground">Loading the opening lines…</p>
              )}
              <p className="mt-4 border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">
                Every distinct character is one token, so the vocabulary stays tiny ({kjv.vocabSize} symbols in the {kjv.name}) and any script
                works. The vocabulary is rebuilt from whichever translation it trains on.
              </p>
            </Panel>
          </div>
          <Reading t={kjv} />
          <ScaleField dataMb={(kjv.sizeBytes ?? 0) / 1_048_576} vocabSize={kjv.vocabSize} />
        </>
      )}
    </div>
  );
}
