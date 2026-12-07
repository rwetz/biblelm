// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { useEffect, useRef, useState } from "react";
import { Button, cn, Icon, Input, IN_TAURI } from "@nexis/design";
import { corpusText, lab, onFileDrop, type LabLens, type LabRun, type LabRunRef } from "@/lib/backend";
import { LabSection } from "./LabSection";
import { auditLeakage, type Leakage } from "@/lib/holdout";
import { bookName } from "@/lib/canon";

const glyph = (char: string) => char === " " ? "·" : char === "\n" ? "↵" : char;

export function AxonView({ run, runRef, available, onTrain, onImport }: {
  run?: LabRun;
  runRef?: LabRunRef;
  available: boolean | null;
  onTrain: () => void;
  onImport: (id: string) => void;
}) {
  return (
    <LabSection title="Axon" lede="Trace a phrase through a local transformer and follow the run that trained it.">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="min-w-0 rounded-xl border border-border bg-card p-5">
          {run?.architecture && runRef ? (
            <Portrait key={`${runRef.selectedRun}/${runRef.checkpoint}`} architecture={run.architecture} runRef={runRef} available={available === true} vocabulary={run.vocabulary} epochs={run.epochs ?? []} />
          ) : (
            <div className="space-y-3">
              <Icon name="nodes" className="size-8 text-muted-foreground" />
              <h3 className="font-garamond text-2xl">Model portrait</h3>
              <p className="text-sm text-muted-foreground">
                {IN_TAURI ? "Select an Axon run or train one to explore its layers." : "Open BibleLM on the desktop to explore a trained model."}
              </p>
              {IN_TAURI && <Button variant="outline" onClick={onTrain}>Open training</Button>}
            </div>
          )}
        </section>
        <div className="space-y-5">
          <TrainingRecord key={run?.id} run={run?.id} />
          {available && run?.corpus && run.corpusHash && run.split && runRef && (
            <HoldoutLesson key={`${run.id}/${runRef.checkpoint}`} run={run} runRef={runRef} />
          )}
          {IN_TAURI && <CheckpointFiles runRef={run ? runRef : undefined} onImport={onImport} />}
        </div>
      </div>
    </LabSection>
  );
}

function CheckpointFiles({ runRef, onImport }: { runRef?: LabRunRef; onImport: (id: string) => void }) {
  const locked = useRef(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const unlisten = onFileDrop((event) => {
      if (!active || locked.current || event.type !== "drop" || event.paths?.length !== 1) return;
      locked.current = true;
      setBusy(true);
      setMessage("Validating checkpoint");
      void lab.importCheckpoint(event.paths[0]).then((id) => {
        if (active) { onImport(id); setMessage("Checkpoint imported"); }
      }, (error) => { if (active) setMessage(String(error)); }).finally(() => { locked.current = false; if (active) setBusy(false); });
    });
    return () => { active = false; void unlisten.then((stop) => stop()); };
  }, [onImport]); // The import listener stays attached through the operation.

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-5">
      <h3 className="font-garamond text-2xl">Checkpoint files</h3>
      <p className="text-sm text-muted-foreground">Drop a native Axon export folder here to import its model. For PyTorch or ONNX files, use the legacy model tools.</p>
      {runRef && <Button variant="outline" disabled={busy} onClick={async () => {
        locked.current = true;
        setBusy(true);
        setMessage("");
        try { setMessage(`Saved to ${await lab.exportCheckpoint(runRef)}`); }
        catch (error) { setMessage(String(error)); }
        finally { locked.current = false; setBusy(false); }
      }}>Export checkpoint</Button>}
      {message && <p role="status" className="break-all text-sm text-muted-foreground">{message}</p>}
    </section>
  );
}

function Portrait({ architecture, available, vocabulary, runRef, epochs }: {
  architecture: NonNullable<LabRun["architecture"]>;
  available: boolean;
  vocabulary?: number;
  epochs: number[];
  runRef: LabRunRef;
}) {
  const [text, setText] = useState("In the beginning");
  const [data, setData] = useState<LabLens>();
  const [compareCheckpoint, setCompareCheckpoint] = useState("");
  const [comparison, setComparison] = useState<LabLens>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [layer, setLayer] = useState(0);
  const [head, setHead] = useState(0);
  const [position, setPosition] = useState(0);
  const row = data?.attention[layer]?.[head]?.[position];
  const predictions = data?.lens[layer]?.[position];
  const comparisonPredictions = comparison?.lens[layer]?.[position];
  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-garamond text-2xl">Model portrait</h3>
        <p className="text-sm text-muted-foreground">
          Character vocabulary{vocabulary ? ` of ${vocabulary}` : ""} · Context of {architecture.context_len} characters
        </p>
      </div>
      <div className="rounded-lg border border-border bg-background p-4">
        <div className="mb-3 flex items-center gap-2 text-sm"><Icon name="text" /> Character embeddings</div>
        <div className="mb-3 flex flex-wrap gap-2" aria-label="Transformer layers">
          {Array.from({ length: architecture.n_layers }, (_, i) => (
            <Button key={i} size="sm" type="button" aria-pressed={layer === i} variant={layer === i ? "brand" : "outline"} onClick={() => setLayer(i)}>
              Layer {i + 1}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm"><Icon name="nodes" /> Next character prediction</div>
      </div>
      <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        setData(undefined);
        setComparison(undefined);
        try {
          const result = await lab.inspect(runRef, text);
          setData(result);
          setPosition(result.chars.length - 1);
          if (compareCheckpoint) setComparison(await lab.inspect({ ...runRef, checkpoint: compareCheckpoint }, text));
        } catch (failure) { setError(String(failure)); }
        finally { setBusy(false); }
      }}>
        <label className="grid min-w-36 flex-1 gap-1 text-sm">
          Phrase to trace
          <Input value={text} maxLength={256} onChange={(event) => setText(event.target.value)} />
        </label>
        {epochs.length > 0 && (
          <label className="grid gap-1 text-sm">Compare with
            <select value={compareCheckpoint} onChange={(event) => { setCompareCheckpoint(event.target.value); setComparison(undefined); }} disabled={busy}
              className="rounded-md border border-border bg-card px-2 py-2">
              <option value="">One checkpoint</option>
              {["best", ...epochs.map((epoch) => `epoch-${epoch}`)].filter((id) => id !== runRef.checkpoint).map((id) => (
                <option key={id} value={id}>{id === "best" ? "Best validation checkpoint" : `Epoch ${id.slice(6)}`}</option>
              ))}
            </select>
          </label>
        )}
        <Button variant="brand" type="submit" disabled={!available || busy || text.trim().length < 2}>{busy ? "Tracing" : "Trace phrase"}</Button>
      </form>
      {!available && <p className="text-sm text-muted-foreground">Use an Axon build with text inspection to trace a phrase.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {data && (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            Attention head
            <select className="rounded-md border border-border bg-card px-2 py-1" value={head} onChange={(event) => setHead(Number(event.target.value))}>
              {Array.from({ length: data.heads }, (_, i) => <option key={i} value={i}>Head {i + 1}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-1" aria-label="Characters and attention">
            {data.chars.map((char, i) => (
              <button key={i} type="button" aria-pressed={i === position} aria-label={`Character ${i + 1}: ${char === " " ? "space" : char === "\n" ? "line break" : char}`}
                className={cn("relative isolate grid size-9 place-items-center overflow-hidden rounded border border-border font-mono text-sm focus-visible:outline-ring", i === position && "border-primary ring-1 ring-primary")}
                onClick={() => setPosition(i)}>
                <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 bg-primary/35" style={{ height: `${(row?.[i] ?? 0) * 100}%` }} />
                {glyph(char)}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">Taller marks show more attention to that character.</p>
          {(data.truncated || !!data.omitted) && <p className="text-sm text-muted-foreground">The trace shows the characters that fit the model’s context and vocabulary.</p>}
          {comparisonPredictions && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>{compareCheckpoint === "best" ? "Best checkpoint" : `Epoch ${compareCheckpoint.slice(6)}`} predictions</span>
              {comparisonPredictions.map(([char]) => <span key={char} className="rounded border border-border px-2 py-1 font-mono">{glyph(char)}</span>)}
            </div>
          )}
          {predictions && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>Model predictions</span>
              {predictions.map(([char]) => <span key={char} className="rounded border border-border px-2 py-1 font-mono">{glyph(char)}</span>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function HoldoutLesson({ run, runRef }: { run: LabRun; runRef: LabRunRef }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [examples, setExamples] = useState<{ name: string; text: string; next: string; guess: string }[]>();
  const [split, setSplit] = useState<{ heldBooks?: string[]; leakage: Leakage }>();
  const compare = async () => {
    if (!run.corpus || !run.split) return;
    setBusy(true);
    setError("");
    setExamples(undefined);
    setSplit(undefined);
    try {
      const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
      // A run trained on whole held-out books used the grouped text; older runs the plain one.
      const grouped = await corpusText(run.corpus, { grouped: true });
      const corpus = grouped.heldBooks && (await sha(grouped.text)) === run.corpusHash ? grouped : await corpusText(run.corpus);
      const { text } = corpus;
      if (corpus !== grouped && (await sha(text)) !== run.corpusHash) throw new Error("The bundled text differs from the corpus this run used.");
      const train: string[] = [];
      const held: string[] = [];
      let offset = 0;
      for (const line of text.split("\n")) {
        const end = offset + [...line].length;
        if (line.trim().length >= 25) {
          if (end <= run.split) train.push(line);
          if (offset >= run.split) held.push(line);
        }
        offset = end + 1;
      }
      const normalize = (line: string) => line.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      const trainedLines = new Set(train.map(normalize));
      const heldOnly = held.filter((line) => !trainedLines.has(normalize(line)));
      setSplit({ heldBooks: corpus === grouped ? grouped.heldBooks : undefined, leakage: auditLeakage(train, held) });
      if (!train.length || !heldOnly.length) throw new Error("This split has too few distinct lines to compare.");
      const choices = [
        { name: "Training example", line: train[Math.floor(train.length / 2)] },
        { name: "Held-out example", line: heldOnly[Math.floor(heldOnly.length / 2)] },
      ];
      const results = [];
      for (const { name, line } of choices) {
        const chars = [...line];
        const length = Math.min(24, chars.length - 1, run.architecture?.context_len ?? 24);
        const text = chars.slice(0, length).join("");
        const trace = await lab.inspect(runRef, text);
        const guess = trace.lens.at(-1)?.at(-1)?.[0]?.[0] ?? "";
        results.push({ name, text, next: chars[length], guess });
      }
      setExamples(results);
    } catch (failure) {
      setError(String(failure));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-5">
      <h3 className="font-garamond text-2xl">Training and held-out text</h3>
      <p className="text-sm text-muted-foreground">Compare the model’s next guess on text from each side of the training split. It filters exact repeated lines. Parallels and partial overlaps can still occur.</p>
      <Button variant="outline" disabled={busy} onClick={() => void compare()}>{busy ? "Comparing" : "Compare examples"}</Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {split && (
        <div className="rounded-lg border border-border p-3 text-sm">
          <h4 className="font-semibold">{split.heldBooks ? "Held out by book" : "Held out at the end of the text"}</h4>
          <p className="mt-1 text-muted-foreground">
            {split.heldBooks ? `The model never trained on ${split.heldBooks.map((b) => bookName(b)).join(", ")}.` : "The last tenth of the text, which can cut through a book. Train with whole books held out for a cleaner test."}
          </p>
          <p className="mt-1 text-muted-foreground">
            Of {split.leakage.held.toLocaleString()} held-out lines, {split.leakage.exact.toLocaleString()} repeat a training line word for word and {split.leakage.near.toLocaleString()} share most of their wording with one (a parallel or quotation). The model may have seen those, so a good guess on them is not proof it generalises.
          </p>
          {split.leakage.examples.length > 0 && (
            <ul className="mt-2 space-y-1 font-garamond text-[0.9375rem] text-foreground/85">
              {split.leakage.examples.map((line) => <li key={line}>{line}</li>)}
            </ul>
          )}
        </div>
      )}
      {examples?.map(({ name, text, next, guess }) => (
        <div key={name} className="rounded-lg border border-border p-3">
          <h4 className="text-sm font-semibold">{name}</h4>
          <p className="mt-1 font-garamond text-lg">{text}</p>
          <p className="text-sm text-muted-foreground">Next in the source <code>{glyph(next)}</code> · Model guess <code>{glyph(guess)}</code></p>
        </div>
      ))}
    </section>
  );
}

function TrainingRecord({ run }: { run?: string }) {
  const [progress, setProgress] = useState<{ status: string; loss: number[]; run?: string }>();
  useEffect(() => {
    if (!IN_TAURI) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const next = await lab.progress(run);
        if (active) setProgress(next);
      } catch {
        if (active) setProgress(undefined);
      } finally {
        if (active) timer = setTimeout(refresh, 1500);
      }
    };
    void refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [run]);

  const samples = progress?.loss ?? [];
  const low = Math.min(...samples);
  const high = Math.max(...samples);
  const span = high - low || 1;
  const height = (value: number) => samples.length === 1 || high === low ? 50 : 12 + ((value - low) / span) * 76;
  const latestTrend = samples.at(-1)! < samples[0] ? "finished lower" : samples.at(-1)! > samples[0] ? "finished higher" : "finished level";
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-5">
      <h3 className="font-garamond text-2xl">Training record</h3>
      <p role="status" className="mt-1 text-sm text-muted-foreground">{progress?.status ?? (IN_TAURI ? "Waiting for Axon" : "Available on desktop")}</p>
      {progress?.run && progress.run !== run && <p className="mt-1 break-all text-xs text-muted-foreground">{progress.run}</p>}
      {samples.length > 0 ? (
        <div className="mt-4">
          <div role="img" aria-label={samples.length === 1 ? "One held-out loss observation" : `Held-out loss ${latestTrend} across ${samples.length} observations`}
            className="flex h-28 items-end gap-px rounded border border-border bg-background p-2">
            {samples.slice(-80).map((value, index) => (
              <span key={index} aria-hidden className="min-w-0 flex-1 rounded-t-sm bg-primary/65" style={{ height: `${height(value)}%` }} />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Loss on held-out text, oldest to newest. Shorter bars mean the model assigned more likelihood to the held-out text.</p>
        </div>
      ) : <p className="mt-4 text-sm text-muted-foreground">Validation observations appear here as training runs.</p>}
    </section>
  );
}
