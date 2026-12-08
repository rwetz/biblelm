import { useCallback, useEffect, useState } from "react";
import { Choice } from "@/app/controls";
import { Alert, AlertDescription, AlertTitle, cn, GlassScope, Icon, IN_TAURI } from "@nexis/design";
import { DitherHero, useRotatingHero } from "@/art/Art";
import { RoseMark } from "@/art/RoseMark";
import type { HeroArt } from "@/art/Art";
import { useAppStore } from "@/store/appStore";
import { lab, listen, LAB_NEEDS_DESKTOP, type LabRun } from "@/lib/backend";
import { LAB_COLUMN } from "./LabSection";
import { CorpusView } from "./corpus/CorpusView";
import { TrainingView } from "./training/TrainingView";
import { InferenceView } from "./inference/InferenceView";
import { ModelView } from "./model/ModelView";
import { InsideView } from "./inside/InsideView";
import { LessonsView } from "./lessons/LessonsView";
import { AxonView } from "./AxonView";
import type { Section } from "@/app/Sections";
import { Contents } from "@/app/Contents";

type Tab = "corpus" | "train" | "model" | "lessons";
/** The Model room's views, all of the selected run. */
type View = "portrait" | "generate" | "inside";

/**
 * Where a palette command or another page asks the Lab to open. The rooms
 * were eight before they were folded into four; the old names still land.
 */
export type LabPlace = Tab | View | "axon" | "retrieval";
const placeOf = (p: LabPlace): { tab: Tab; view?: View; anchor?: string } =>
  p === "axon" || p === "portrait" ? { tab: "model", view: "portrait" }
  : p === "generate" || p === "inside" ? { tab: "model", view: p }
  : p === "retrieval" ? { tab: "lessons", anchor: "lab-retrieval" }
  : { tab: p };

const VIEWS: { id: View; name: string }[] = [
  { id: "portrait", name: "Portrait" },
  { id: "generate", name: "Generate" },
  { id: "inside", name: "Inside" },
];

/** The rooms of the Lab, as a book's contents: numeral, name, what happens there (on hover). */
const ROOMS: Section<Tab>[] = [
  { id: "corpus", name: "Corpus", gist: "the text it reads", mark: "quill" },
  { id: "train", name: "Training", gist: "teaching it to write", mark: "ophan" },
  { id: "model", name: "Model", gist: "the run, inside and out", mark: "winged-eye" },
  { id: "lessons", name: "Lessons", gist: "what the numbers teach", mark: "sun" },
];

/** The rooms, as a column of contents (src/app/Contents.tsx). */
const Rooms = ({ value, onChange }: { value: Tab; onChange: (t: Tab) => void }) => <Contents label="Lab" sections={ROOMS} value={value} onChange={onChange} />;

/**
 * The Lab's front page (the Corpus room): the plate whole, as large as the
 * window allows, the rose and title over its dissolving foot, and on a wide
 * window the rooms in the right margin, centred on the picture, which is held
 * narrower to leave that margin free. All in rem, so it follows the interface
 * size; below xl (in rem too) the rooms drop under the title instead.
 */
function Masthead({ hero, tab, onTab }: { hero?: HeroArt; tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <DitherHero
      hero={hero}
      height="max(26rem, calc(100vh - 7rem))"
      width="var(--plate-max)"
      minShown={1}
      fadeFrom={68}
      className="shrink-0 [--plate-max:100%] xl:[--plate-max:calc(100%-30rem)]"
    >
      <div className={cn(LAB_COLUMN, "mt-auto flex flex-col gap-4 pb-8 xl:max-w-none")}>
        <div className="flex min-w-0 items-center gap-3 md:gap-6">
          <RoseMark label="BibleLM" dot={2} className="size-24 shrink-0 md:size-32" />
          <h1 className="min-w-0 font-blackletter text-[3.5rem] leading-[1.05] md:text-7xl">The Lab</h1>
        </div>
        <div className="xl:hidden"><Rooms value={tab} onChange={onTab} /></div>
      </div>
      <div className="absolute right-(--gutter) top-1/2 hidden -translate-y-1/2 xl:block"><Rooms value={tab} onChange={onTab} /></div>
    </DitherHero>
  );
}

export function LabView() {
  const generating = useAppStore((s) => s.isGenerating);
  const clearOutput = useAppStore((s) => s.clearInferenceOutput);
  const [tab, setTab] = useState<Tab>("corpus");
  const [view, setView] = useState<View>("portrait");
  const [runs, setRuns] = useState<LabRun[]>([]);
  const [axonText, setAxonText] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [runId, setRunId] = useState(() => globalThis.localStorage?.getItem("biblelm.lab.run") ?? "");
  const [checkpoint, setCheckpoint] = useState(() => globalThis.localStorage?.getItem("biblelm.lab.checkpoint") ?? "best");
  const chosen = runs.find((run) => run.id === runId) ?? (!runId ? runs.find((run) => run.ready !== false) : undefined);
  const validCheckpoint = checkpoint === "best" || chosen?.epochs?.some((epoch) => checkpoint === `epoch-${epoch}`);
  const ref = chosen && validCheckpoint ? { selectedRun: chosen.id, checkpoint } : undefined;
  const choose = useCallback((id: string, nextCheckpoint = "best") => {
    clearOutput();
    globalThis.localStorage?.setItem("biblelm.lab.run", id);
    globalThis.localStorage?.setItem("biblelm.lab.checkpoint", nextCheckpoint);
    setRunId(id);
    setCheckpoint(nextCheckpoint);
  }, [clearOutput]);
  const selectImport = useCallback((id: string) => {
    choose(id);
    window.dispatchEvent(new Event("biblelm:lab-runs"));
  }, [choose]);
  useEffect(() => {
    if (!IN_TAURI) return;
    let active = true;
    const refresh = () => lab.runs().then((items) => { if (active) setRuns(items); }).catch(() => {});
    void refresh();
    window.addEventListener("biblelm:lab-runs", refresh);
    lab.engines().then((engine) => { if (active) { setAvailable(engine.axonInspect); setAxonText(engine.axonText); } }, () => { if (active) setAvailable(false); });
    const events = ["train:metric", "train:complete", "train:error", "train:stopped", "model:changed"]
      .map((event) => listen(event, refresh));
    return () => {
      active = false;
      window.removeEventListener("biblelm:lab-runs", refresh);
      events.forEach((event) => { void event.then((stop) => stop()); });
    };
  }, []);
  useEffect(() => {
    const ready = runs.find((run) => run.ready !== false);
    if (!runId && ready) {
      globalThis.localStorage?.setItem("biblelm.lab.run", ready.id);
      setRunId(ready.id);
    }
  }, [runId, runs]);
  // The command palette opens a room directly.
  useEffect(() => {
    const open = (e: Event) => {
      const place = placeOf((e as CustomEvent<LabPlace>).detail);
      setTab(place.tab);
      if (place.view) setView(place.view);
      if (place.anchor) setTimeout(() => document.getElementById(place.anchor!)?.scrollIntoView({ block: "start", behavior: "smooth" }), 120);
    };
    window.addEventListener("biblelm:lab-tab", open);
    return () => window.removeEventListener("biblelm:lab-tab", open);
  }, []);
  // Doré's Milton and Coleridge and John Martin, turning every half minute, on
  // the Corpus room only: it is the Lab's front page. The working rooms give
  // the whole window to their tools, with the rooms fixed in the right margin.
  const hero = useRotatingHero(30_000);
  const home = tab === "corpus";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
      {home && <Masthead hero={hero} tab={tab} onTab={setTab} />}
      {home && <div className="shrink-0 border-b border-border/60" />}
      {/* In a working room the rooms stay put in the middle of the right margin while the page scrolls under them. */}
      {!home && (
        <div className="fixed right-(--gutter) top-1/2 z-20 hidden -translate-y-1/2 xl:block">
          <Rooms value={tab} onChange={setTab} />
        </div>
      )}
      {/* Logs, charts and outputs stay still (Nexis R6.17). */}
      <GlassScope glass={false}>
      <div className={cn("flex flex-1 flex-col", !home && "pt-(--page-top) [--lab-col:96rem] xl:pr-60")}>
        {!home && <div className={cn(LAB_COLUMN, "xl:hidden")}><Rooms value={tab} onChange={setTab} /></div>}
        {!IN_TAURI && tab !== "lessons" && (
          <div className={cn(LAB_COLUMN, "pt-6")}>
            <Alert>
              <Icon name="info" />
              <AlertTitle>Desktop only</AlertTitle>
              <AlertDescription>{LAB_NEEDS_DESKTOP}</AlertDescription>
            </Alert>
          </div>
        )}
        {tab === "model" && (
          // One run for every view of it: the picker heads the room, the views sit under it.
          <div className={cn(LAB_COLUMN, "flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-6 text-sm")}>
            {IN_TAURI && (
            <div className="flex min-w-0 flex-wrap gap-4">
            <div className="grid min-w-0 gap-1">
              <span>Lab run</span>
              <Choice
                label="Lab run"
                className="min-w-56 max-w-full"
                value={chosen?.id ?? ""}
                disabled={generating || !runs.length}
                placeholder={runs.length ? "Select a run" : "No saved runs"}
                onChange={(id) => id && choose(id)}
                options={runs.map((run) => ({ value: run.id, label: run.engine === "axon" ? `${run.corpus?.toUpperCase() ?? "Axon"} · ${run.id}` : "Legacy Python model" }))}
              />
            </div>
            {!!chosen?.epochs?.length && (
              <div className="grid gap-1">
                <span>Checkpoint</span>
                <Choice
                  label="Checkpoint"
                  className="min-w-56"
                  value={ref?.checkpoint ?? ""}
                  disabled={generating}
                  placeholder="Checkpoint unavailable"
                  onChange={(c) => c && choose(chosen.id, c)}
                  options={[{ value: "best", label: "Best validation checkpoint" }, ...chosen.epochs.map((epoch) => ({ value: `epoch-${epoch}`, label: `Epoch ${epoch}` }))]}
                />
              </div>
            )}
            </div>
            )}
            <nav aria-label="Views of the run" className="flex gap-5">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-current={view === v.id ? "page" : undefined}
                  onClick={() => setView(v.id)}
                  className={cn("border-b-2 pb-1 font-garamond text-lg leading-none transition-colors", view === v.id ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
                >
                  {v.name}
                </button>
              ))}
            </nav>
          </div>
        )}
        {tab === "corpus" && <CorpusView bundled={axonText} />}
        {tab === "train" && <TrainingView />}
        {tab === "model" && view === "portrait" && (
          // A legacy Python run keeps its own card; an Axon run, or none yet, gets the portrait.
          chosen && chosen.engine !== "axon"
            ? <ModelView />
            : <AxonView run={chosen} runRef={ref} available={available} onTrain={() => setTab("train")} onImport={selectImport} />
        )}
        {tab === "model" && view === "generate" && <InferenceView key={JSON.stringify(ref)} runRef={ref} corpus={chosen?.corpus} />}
        {tab === "model" && view === "inside" && (ref || !IN_TAURI || !runId
          ? <InsideView key={JSON.stringify(ref)} runRef={ref} corpus={chosen?.corpus} />
          : <p className={cn(LAB_COLUMN, "py-6 text-sm")}>Select an available run and checkpoint to look inside.</p>)}
        {tab === "lessons" && <LessonsView />}
      </div>
      </GlassScope>
    </div>
  );
}
