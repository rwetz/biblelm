import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle, cn, GlassScope, Icon, IN_TAURI } from "@nexis/design";
import { Dither, DitherHero, useRotatingHero } from "@/art/Art";
import { RoseMark } from "@/art/RoseMark";
import { heroArtist, heroUrl, type Hero } from "@/lib/art";
import { useAppStore } from "@/store/appStore";
import { useStudy } from "@/store/study";
import { lab, listen, LAB_NEEDS_DESKTOP, type LabRun } from "@/lib/backend";
import { LAB_COLUMN } from "./LabSection";
import { CorpusView } from "./corpus/CorpusView";
import { TrainingView } from "./training/TrainingView";
import { InferenceView } from "./inference/InferenceView";
import { ModelView } from "./model/ModelView";
import { InsideView } from "./inside/InsideView";
import { LessonsView } from "./lessons/LessonsView";
import { AxonView } from "./AxonView";
import { Sections, type Section } from "@/app/Sections";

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

const LEDE = "A small language model trained from scratch on Scripture, and the tools to watch it learn. A study of the machine, not a voice for the text.";

/** The rooms of the Lab, as a book's contents: numeral, name, what happens there. */
const ROOMS: Section<Tab>[] = [
  { id: "corpus", name: "Corpus", gist: "the text it reads", mark: "quill" },
  { id: "train", name: "Training", gist: "teaching it to write", mark: "ophan" },
  { id: "model", name: "Model", gist: "the run, inside and out", mark: "winged-eye" },
  { id: "lessons", name: "Lessons", gist: "what the numbers teach", mark: "sun" },
];

/**
 * The Lab's front page, sized to the window: the title, lede and translations
 * on the left, the plate beside them as tall as they are (cropped to fit, never
 * stretched), and the alphabet as a type case across the page under both, so a
 * wide screen fills sideways rather than pushing the rooms below the fold.
 * On a narrow window it is one column and the plate keeps its own shape.
 */
function Frontispiece({ hero, bundled }: { hero?: Hero; bundled: boolean }) {
  const mode = useStudy((s) => s.illustrations);
  const show = hero && mode === "full";
  return (
    <div className="mx-auto grid w-full max-w-[120rem] shrink-0 gap-x-14 gap-y-8 px-(--gutter) pb-10 pt-(--page-top) lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="flex min-w-0 items-center gap-6 pt-2 lg:col-start-1 lg:row-start-1">
        <RoseMark label="BibleLM" dot={2} className="size-28 shrink-0 md:size-36" />
        <h1 className="min-w-0 font-blackletter text-[3.5rem] leading-[1.05]">The Lab</h1>
      </div>
      <p className="max-w-xl text-[0.9375rem] leading-relaxed text-muted-foreground lg:col-start-1 lg:row-start-2">{LEDE}</p>
      {/* What the model is made of: the translations it reads beside the plate, its whole alphabet under both. */}
      <CorpusView
        bundled={bundled}
        front={{ list: show ? "lg:col-start-1 lg:row-start-3" : "lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-end", alphabet: "lg:col-span-full lg:row-start-4" }}
      />
      {show && (
        <figure className="flex min-w-0 flex-col gap-2 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          {/* Below lg the plate keeps its shape; beside the text it fills the rows it spans, between a floor and the window's height. */}
          <div
            className="relative w-full aspect-(--plate) lg:aspect-auto lg:min-h-[min(34rem,calc(100vh-18rem))] lg:max-h-[calc(100vh-12rem)] lg:flex-1"
            style={{ "--plate": `${hero.width} / ${hero.height}` } as React.CSSProperties}
          >
            <Dither
              key={hero.id}
              src={heroUrl(hero)}
              algo={hero.algo === "bayer" ? "bayer" : hero.algo === "blue" ? "blue" : "atkinson"}
              label={`${hero.title}, after ${heroArtist(hero)}`}
              focusY={hero.focusY ?? 40}
              edges={{ top: 0.04, right: 0.04, bottom: 0.12, left: 0.08 }}
              className="absolute inset-0 text-foreground opacity-90 dark:opacity-85"
            />
          </div>
          <figcaption className="text-right font-garamond text-sm italic text-muted-foreground">
            {hero.title}
            {hero.work ? `, from ${hero.work}` : ""}, after {heroArtist(hero)}
          </figcaption>
        </figure>
      )}
    </div>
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
  // Doré's Milton and Coleridge, turning every half minute. The Corpus tab is
  // the Lab's front page and shows the picture whole; the working tabs keep a
  // band of it so the tools have the room. Switching swaps one for the other
  // and the new one gathers dot by dot, rather than animating a height.
  const hero = useRotatingHero(30_000);
  const home = tab === "corpus";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
      {home ? (
        <Frontispiece hero={hero} bundled={axonText} />
      ) : (
        <DitherHero hero={hero} height="clamp(7.5rem, 19vh, 10.5rem)" focusY={hero?.focusY ?? 40} clearLeft fadeFrom={50}>
          <div className={cn(LAB_COLUMN, "mt-auto pb-5")}>
            <h1 className="flex items-center gap-3 font-blackletter text-6xl leading-none"><RoseMark dot={2} className="size-14" />The Lab</h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">{LEDE}</p>
          </div>
        </DitherHero>
      )}
      {/* The picture scrolls away; the tabs stay. */}
      <div className="sticky top-0 z-30 shrink-0 border-b border-border/60 bg-background/95 backdrop-blur-sm">
        <div className={cn(LAB_COLUMN, "py-2")}>
          <Sections label="Lab" sections={ROOMS} value={tab} onChange={setTab} />
        </div>
      </div>
      {/* Logs, charts and outputs stay still; the tabs above are glass (Nexis R6.17). */}
      <GlassScope glass={false}>
      <div className="flex flex-1 flex-col">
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
            <label className="grid min-w-0 gap-1">
              <span>Lab run</span>
              <select className="max-w-full rounded-md border border-border bg-card px-3 py-2" value={chosen?.id ?? ""} disabled={generating} onChange={(event) => choose(event.target.value)}>
                <option value="" disabled>{runs.length ? "Select a run" : "No saved runs"}</option>
                {runs.map((run) => <option key={run.id} value={run.id}>{run.engine === "axon" ? `${run.corpus?.toUpperCase() ?? "Axon"} · ${run.id}` : "Legacy Python model"}</option>)}
              </select>
            </label>
            {!!chosen?.epochs?.length && (
              <label className="grid gap-1">
                <span>Checkpoint</span>
                <select className="rounded-md border border-border bg-card px-3 py-2" value={ref?.checkpoint ?? ""} disabled={generating} onChange={(event) => choose(chosen.id, event.target.value)}>
                  {!ref && <option value="" disabled>Checkpoint unavailable</option>}
                  <option value="best">Best validation checkpoint</option>
                  {chosen.epochs.map((epoch) => <option key={epoch} value={`epoch-${epoch}`}>Epoch {epoch}</option>)}
                </select>
              </label>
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
