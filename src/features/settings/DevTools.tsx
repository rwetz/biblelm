// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Developer mode's test bench, beside "Art on demand" (DeveloperPanel.tsx):
// a pretend date for everything fixed by the day, the spirit of the day on
// demand (with its turning seal), every painting as it is drawn, a dither
// bench for a plate, box outlines, and the stored state. Nothing here touches
// your notes: they live in Rust (store/notebooks.ts), not in these preferences.

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Button, Icon, Input, Slider, Switch, cn } from "@nexis/design";
import { Dither, Painting, usePaintings, usePlates } from "@/art/Art";
import type { DitherAlgo } from "@/art/dither";
import { paintingUrl, plateUrl } from "@/lib/art";
import { loadBestiary, loadSeals, rankLine, type Seal, type Spirit } from "@/lib/bestiary";
import { formatRef } from "@/lib/canon";
import { isoDay, now, shiftDay } from "@/lib/clock";
import { romanDay } from "@/lib/liturgy";
import { holyDaysOf } from "@/lib/holidays";
import { omenOfTheDay, spiritOfTheDay } from "@/lib/omen";
import { useStudy } from "@/store/study";
import { ordinal, SealMark } from "@/features/cabinet/Bestiary";
import { verseOfTheDay } from "@/features/home/HomeView";
import { Group, Row } from "./SettingsView";

const TurningSeal = lazy(() => import("@/art/TurningSeal").then((m) => ({ default: m.TurningSeal })));

const head = "text-sm font-medium";
const note = "text-xs text-muted-foreground";

export function DevTools() {
  return (
    <>
      <TheDay />
      <TheSpirit />
      <Paintings />
      <Bench />
      <Layout />
      <Stored />
    </>
  );
}

/** A pretend date: the church year, Daily, the verse of the day, the omen and the front room all follow it. */
function TheDay() {
  const { devDate, set, go } = useStudy();
  const day = devDate ?? isoDay(new Date());
  const label = useMemo(() => romanDay(now()).name, [devDate]); // eslint-disable-line react-hooks/exhaustive-deps
  const omen = omenOfTheDay(now());
  const move = (n: number) => set({ devDate: shiftDay(day, n) });
  return (
    <Group id="clock" title="The day">
      <Row id="Pretend date" description="Everything fixed by the date follows this day: the church year, Daily's readings and painting, the verse of the day, the omen and the cabinet's front room. The time of day stays real.">
        <Input type="date" aria-label="Pretend date" value={day} onChange={(e) => e.target.value && set({ devDate: e.target.value })} className="w-40" />
      </Row>
      <div className="flex flex-wrap items-center gap-2 pb-4">
        <Button variant="ghost" size="sm" onClick={() => move(-7)}>
          <Icon name="chevron-left" size="sm" /> A week back
        </Button>
        <Button variant="ghost" size="sm" onClick={() => move(-1)}>
          A day back
        </Button>
        <Button variant="ghost" size="sm" onClick={() => move(1)}>
          A day on
        </Button>
        <Button variant="ghost" size="sm" onClick={() => move(7)}>
          A week on <Icon name="chevron-right" size="sm" />
        </Button>
        <span className="flex-1" />
        {devDate && (
          <Button variant="outline" size="sm" onClick={() => set({ devDate: null })}>
            Back to today
          </Button>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pb-4 text-sm">
        <dt className="text-muted-foreground">Church year</dt>
        <dd>{label ?? "…"}</dd>
        <dt className="text-muted-foreground">Verse of the day</dt>
        <dd>{formatRef(verseOfTheDay(now()))}</dd>
        <dt className="text-muted-foreground">Omen</dt>
        <dd>{omen.kind === "verse" ? formatRef(omen.ref) : `The ${ordinal(omen.n)} spirit`}</dd>
      </dl>
      <div className="flex flex-wrap gap-2 pb-4">
        <Button variant="secondary" size="sm" onClick={() => go("daily")}>
          <Icon name="calendar" size="sm" /> Open Daily
        </Button>
        <Button variant="secondary" size="sm" onClick={() => go("home")}>
          <Icon name="home" size="sm" /> Open Home
        </Button>
      </div>
      <HolyDays year={Number(day.slice(0, 4))} pick={(iso) => set({ devDate: iso })} current={day} />
    </Group>
  );
}

/** Every holy day the app dresses for this year: one click pretends it is that day. */
function HolyDays({ year, pick, current }: { year: number; pick: (iso: string) => void; current: string }) {
  const days = useMemo(() => holyDaysOf(year), [year]);
  return (
    <div className="pb-4">
      <p className="pb-2 text-sm text-muted-foreground">The holy days of {year}, each dressed in its own colour and drawing:</p>
      <div className="flex flex-wrap gap-1.5">
        {days.map((h) => {
          const iso = isoDay(h.date);
          return (
            <Button key={iso} variant={iso === current ? "brand" : "outline"} size="xs" onClick={() => pick(iso)} title={h.date.toLocaleDateString(undefined, { month: "long", day: "numeric" })}>
              {h.name}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

/** Any of the 72 spirits as the spirit of the day, with its seal turning as the front room draws it. */
function TheSpirit() {
  const { devSpirit, subRosa, set, openCabinet } = useStudy();
  const n = devSpirit ?? spiritOfTheDay();
  const [seals, setSeals] = useState<Seal[]>([]);
  const [spirits, setSpirits] = useState<Spirit[]>([]);
  const [turning, setTurning] = useState(true);
  useEffect(() => {
    loadSeals().then(setSeals, () => {});
    loadBestiary().then(setSpirits, () => {});
  }, []);
  const seal = seals.find((s) => s.n === n);
  const spirit = spirits.find((s) => s.n === n);
  const pick = (v: number) => set({ devSpirit: ((((v - 1) % 72) + 72) % 72) + 1 });
  const label = spirit ? `The seal of ${spirit.name}` : "A seal";
  return (
    <Group id="spirit" title="The spirit of the day">
      <div data-setting="Spirit" className="flex items-center gap-3 pt-4">
        <p className={head}>Spirit</p>
        <span className={note}>
          {n} of 72{devSpirit ? ", pinned" : ", from the date"}
          {seal && seal.files.length > 1 ? `, ${seal.files.length} seals` : ""}
        </span>
        <span className="flex-1" />
        <Button variant="ghost" size="icon-sm" aria-label="Previous spirit" onClick={() => pick(n - 1)}>
          <Icon name="chevron-left" />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Next spirit" onClick={() => pick(n + 1)}>
          <Icon name="chevron-right" />
        </Button>
      </div>
      <Slider className="mt-2" value={[n]} min={1} max={72} step={1} onValueChange={([v]) => v !== undefined && pick(v)} />
      <div className="flex flex-col gap-6 py-4 sm:flex-row sm:items-center">
        <div className="aspect-square w-56 shrink-0">
          {seal && turning ? (
            <Suspense fallback={<SealMark seal={seal} label={label} className="size-full" />}>
              <TurningSeal key={n} seal={seal} label={label} onFail={() => setTurning(false)} className="size-full" />
            </Suspense>
          ) : (
            <SealMark seal={seal} label={label} className="size-full" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-blackletter text-4xl">{spirit?.name ?? "…"}</p>
          {spirit && <p className="mt-1 font-garamond text-lg text-muted-foreground">{rankLine(spirit)}, the {ordinal(n)} spirit</p>}
          <div className="mt-3 flex items-center gap-2">
            <Switch aria-label="Turning seal" checked={turning} onCheckedChange={setTurning} />
            <span className="text-sm">Turning seal</span>
          </div>
          {seal && seal.files.length > 1 && (
            <div className="mt-3 flex gap-2">
              {seal.files.map((_, k) => (
                <SealMark key={k} seal={seal} k={k} label={`${label}, ${k + 1} of ${seal.files.length}`} className="size-20" />
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {devSpirit && (
              <Button variant="outline" size="sm" onClick={() => set({ devSpirit: null })}>
                Follow the date
              </Button>
            )}
            {subRosa && (
              <Button variant="secondary" size="sm" onClick={() => openCabinet({ text: null, section: 0, shelf: "room" })}>
                See it in the front room
              </Button>
            )}
          </div>
        </div>
      </div>
    </Group>
  );
}

/** Every painting, drawn the way a chapter's frontispiece draws it. */
function Paintings() {
  const { openLook, read } = useStudy();
  const paintings = usePaintings();
  const [i, setI] = useState(0);
  const at = Math.min(i, Math.max(0, paintings.length - 1));
  const p = paintings[at];
  const pick = (v: number) => setI(Math.min(paintings.length - 1, Math.max(0, v)));
  return (
    <Group id="paintings" title="Paintings">
      <div data-setting="Painting" className="flex items-center gap-3 pt-4">
        <p className={head}>Painting</p>
        <span className={note}>
          {paintings.length ? at + 1 : 0} of {paintings.length}
        </span>
        <span className="flex-1" />
        <Button variant="ghost" size="icon-sm" aria-label="Previous painting" onClick={() => pick(at - 1)}>
          <Icon name="chevron-left" />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Next painting" onClick={() => pick(at + 1)}>
          <Icon name="chevron-right" />
        </Button>
      </div>
      {paintings.length > 0 && <Slider className="mt-2" value={[at + 1]} min={1} max={paintings.length} step={1} onValueChange={([v]) => v !== undefined && pick(v - 1)} />}
      {p && (
        <div className="py-4">
          <Painting
            key={p.id}
            src={paintingUrl(p.full)}
            dot={2}
            look={{ colour: p.colour, focusX: p.focusX, focusY: p.focusY, edges: { bottom: 0.25 }, shadow: p.dark, grain: 0.06 }}
            label={p.title}
            className="h-72 w-full"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-garamond text-lg">{p.title}</p>
              <p className={note}>
                {p.artist}, {p.year} · {p.colour ? "colour" : "print"} · {p.full.width} by {p.full.height} · {p.ref ? formatRef(p.ref) : p.about ?? "no reference"} · {p.id}
                {p.rose ? " · Sub Rosa" : ""}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => openLook({ kind: "painting", id: p.id })}>
              Look at it
            </Button>
            {p.ref && (
              <Button variant="ghost" size="sm" onClick={() => read(p.ref!)}>
                Open its chapter
              </Button>
            )}
          </div>
        </div>
      )}
    </Group>
  );
}

const ALGOS: { id: DitherAlgo; label: string }[] = [
  { id: "atkinson", label: "Atkinson" },
  { id: "floyd", label: "Floyd-Steinberg" },
  { id: "bayer", label: "Bayer" },
  { id: "blue", label: "Blue noise" },
];

/** The chosen plate (Art on demand) under every dither, at any dot size. */
function Bench() {
  const { devPlate } = useStudy();
  const plates = usePlates();
  const plate = plates.find((p) => p.n === devPlate) ?? plates[0];
  const [dot, setDot] = useState(1.5);
  const [focusY, setFocusY] = useState(30);
  return (
    <Group id="bench" title="Dither bench">
      <div data-setting="Dithers" className="flex items-center gap-3 pt-4">
        <p className={head}>{plate ? plate.title : "Plate"}</p>
        <span className={note}>the plate chosen above</span>
      </div>
      <div className="grid gap-x-6 gap-y-2 pt-3 sm:grid-cols-2">
        <label className="text-sm">
          Dot size, {dot} px
          <Slider className="mt-2" value={[dot]} min={1} max={4} step={0.5} onValueChange={([v]) => v !== undefined && setDot(v)} />
        </label>
        <label className="text-sm">
          Crop, {focusY}% down
          <Slider className="mt-2" value={[focusY]} min={0} max={100} step={5} onValueChange={([v]) => v !== undefined && setFocusY(v)} />
        </label>
      </div>
      {plate && (
        <div className="grid grid-cols-2 gap-4 py-4 lg:grid-cols-4">
          {ALGOS.map((a) => (
            <figure key={a.id}>
              <Dither src={plateUrl(plate.full)} algo={a.id} dot={dot} focusY={focusY} reveal={false} className="aspect-[4/5] w-full text-foreground" />
              <figcaption className="mt-1 text-caption text-muted-foreground">{a.label}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </Group>
  );
}

function Layout() {
  const { devOutlines, set } = useStudy();
  return (
    <Group id="outlines" title="Box outlines">
      <Row id="Outline every box" description="Outline every box on every page, to see what is pushing what.">
        <Switch aria-label="Box outlines" checked={devOutlines} onCheckedChange={(on) => set({ devOutlines: on })} />
      </Row>
    </Group>
  );
}

const PREFS = "biblelm:study";

/** What the app keeps in this browser, and ways to start parts of it over. Notes are never touched. */
function Stored() {
  const { quiz, set } = useStudy();
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  const plates = usePlates();
  const paintings = usePaintings();
  const facts = useMemo(() => {
    let bytes = 0;
    try {
      for (let k = 0; k < localStorage.length; k++) {
        const key = localStorage.key(k)!;
        bytes += key.length + (localStorage.getItem(key)?.length ?? 0);
      }
    } catch {
      // Storage blocked.
    }
    let gl = false;
    try {
      gl = !!document.createElement("canvas").getContext("webgl2");
    } catch {
      gl = false;
    }
    return { bytes, gl };
  }, []);
  const answered = Object.keys(quiz).length;
  const copy = async () => {
    await navigator.clipboard.writeText(JSON.stringify(JSON.parse(localStorage.getItem(PREFS) ?? "{}"), null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const reset = () => {
    if (!sure) return setSure(true);
    localStorage.removeItem(PREFS);
    location.reload();
  };
  return (
    <Group id="stored" title="Stored state">
      <dl data-setting="Preferences and resets" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 py-4 text-sm">
        <dt className="text-muted-foreground">Kept in this browser</dt>
        <dd>{(facts.bytes / 1024).toFixed(1)} KB of preferences and caches</dd>
        <dt className="text-muted-foreground">Plates, paintings</dt>
        <dd>
          {plates.length}, {paintings.length}
        </dd>
        <dt className="text-muted-foreground">Quiz answers</dt>
        <dd>{answered}</dd>
        <dt className="text-muted-foreground">WebGL 2</dt>
        <dd>{facts.gl ? "Available" : "Not available: the seal stays still"}</dd>
      </dl>
      <div className="flex flex-wrap gap-2 pb-4">
        <Button variant="secondary" size="sm" onClick={() => set({ welcomed: false })}>
          Show the welcome again
        </Button>
        <Button variant="secondary" size="sm" disabled={!answered} onClick={() => set({ quiz: {} })}>
          Forget the quiz answers
        </Button>
        <Button variant="secondary" size="sm" onClick={copy}>
          <Icon name={copied ? "check" : "copy"} size="sm" /> {copied ? "Copied" : "Copy preferences"}
        </Button>
        <Button variant={sure ? "destructive" : "outline"} size="sm" onClick={reset} onBlur={() => setSure(false)} className={cn(sure && "font-medium")}>
          {sure ? "Reset preferences, keep notes" : "Reset preferences"}
        </Button>
      </div>
    </Group>
  );
}
