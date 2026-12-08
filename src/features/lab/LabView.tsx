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
import { RoomDock } from "@/app/RoomDock";
import { RunPill } from "@/glass/RunProgress";
import { LeadedWindow } from "@/glass/Leaded";

type Tab = "home" | "train" | "model" | "lessons";
/** The Model room's views, all of the selected run. */
type View = "portrait" | "generate" | "inside";

/**
 * Where a palette command or another page asks the Lab to open. The rooms
 * were eight before they were folded into four; the old names still land
 * (the translations, once the Corpus room, head Training now).
 */
export type LabPlace = Tab | View | "axon" | "retrieval" | "corpus";
const placeOf = (p: LabPlace): { tab: Tab; view?: View; anchor?: string } =>
  p === "corpus" ? { tab: "train", anchor: "lab-corpus" }
  : p === "axon" || p === "portrait" ? { tab: "model", view: "portrait" }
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
  { id: "home", name: "Front page", gist: "where the Lab opens", mark: "quill" },
  { id: "train", name: "Training", gist: "the text, and teaching it to write", mark: "ophan" },
  { id: "model", name: "Model", gist: "the run, inside and out", mark: "winged-eye" },
  { id: "lessons", name: "Lessons", gist: "what the numbers teach", mark: "sun" },
];

/** The rooms, as a glass dock (src/app/RoomDock.tsx): upright in the right margin, along a row below xl. */
const Rooms = ({ value, onChange, vertical }: { value: Tab; onChange: (t: Tab) => void; vertical?: boolean }) => (
  <RoomDock label="Lab" sections={ROOMS} value={value} onChange={onChange} vertical={vertical} />
);

/**
 * The Lab's front page, and nothing else on it: the plate whole, filling the
 * window, the rose and title over its dissolving foot, and the rooms as a
 * glass dock standing upright in the right margin, centred on the picture
 * (the plate is held 9rem narrower to leave it free). On a narrow window the
 * dock lies under the title instead.
 */
function Masthead({ hero, tab, onTab }: { hero?: HeroArt; tab: Tab; onTab: (t: Tab) => void }) {
  const status = useAppStore((s) => s.trainStatus);
  const epochs = useAppStore((s) => s.trainConfig.epochs);
  const epoch = useAppStore((s) => s.trainMetrics.at(-1)?.epoch ?? 1);
  const training = status === "running" || status === "paused";
  return (
    <DitherHero
      hero={hero}
      height="auto"
      width="var(--plate-max)"
      minShown={1}
      fadeFrom={68}
      className="min-h-[26rem] flex-1 [--plate-max:100%] md:[--plate-max:calc(100%-9rem)]"
      // The Scriptorium's own window, leaded and arched, set in the plate's upper
      // left: decoration only, the one pane of textured glass on the screen, never under text.
      inPlate={<LeadedWindow className="absolute left-[16%] top-[9%] hidden h-[30%] w-auto aspect-[5/8] lg:block" />}
    >
      <div className={cn(LAB_COLUMN, "mt-auto flex flex-col items-start gap-4 pb-8 xl:max-w-none")}>
        <div className="flex min-w-0 items-center gap-3 md:gap-6">
          <RoseMark label="BibleLM" dot={2} className="size-24 shrink-0 md:size-32" />
          <h1 className="min-w-0 font-blackletter text-[3.5rem] leading-[1.05] md:text-7xl">The Lab</h1>
        </div>
        {/* No margin to stand in on a narrow window: it lies under the title. */}
        <div className="self-center md:hidden"><Rooms value={tab} onChange={onTab} /></div>
      </div>
      <div className="absolute right-(--gutter) top-1/2 hidden -translate-y-1/2 md:block"><Rooms vertical value={tab} onChange={onTab} /></div>
      {/* A run in progress, on one glass pill at the plate's head: how far through, nothing more. */}
      {training && (
        <div className="absolute right-(--gutter) top-6">
          <RunPill text="" epoch={Math.min(epoch, epochs)} epochs={epochs} onOpen={() => onTab("train")} />
        </div>
      )}
    </DitherHero>
  );
}

export function LabView() {
  const generating = useAppStore((s) => s.isGenerating);
  const clearOutput = useAppStore((s) => s.clearInferenceOutput);
  const [tab, setTab] = useState<Tab>("home");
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
  // the front page only. The working rooms give
  // the whole window to their tools, with the rooms fixed in the right margin.
  const hero = useRotatingHero(30_000);
  const home = tab === "home";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
      {home && <Masthead hero={hero} tab={tab} onTab={setTab} />}
      {/* In a working room the rooms stay put in the middle of the right margin while the page scrolls under them. */}
      {!home && (
        <div className="fixed right-(--gutter) top-1/2 z-20 hidden -translate-y-1/2 md:block">
          <Rooms vertical value={tab} onChange={setTab} />
        </div>
      )}
      {/* Logs, charts and outputs stay still (Nexis R6.17). */}
      {!home && (
      <GlassScope glass={false}>
      <div className="flex flex-1 flex-col pt-(--page-top) [--lab-col:96rem] md:pr-36">
        <div className={cn(LAB_COLUMN, "md:hidden")}><Rooms value={tab} onChange={setTab} /></div>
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
        {tab === "train" && <><CorpusView bundled={axonText} /><TrainingView /></>}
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
      )}
    </div>
  );
}
