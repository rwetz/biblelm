// Daily: the habits of a reading life in one place. Where today falls in the
// Roman calendar (the wreath in Advent, the O Antiphons, the Mass readings of
// the major days), the Daily Office for today (1979 Book of Common Prayer), a painting to look at, the plans you
// follow, the verses you are learning by heart (FSRS), and a thread of
// verses near in meaning from the first lesson to the Gospel (Thread.tsx).

import { now } from "@/lib/clock";
import { DayKin } from "@/features/home/DayKin";
import { verseOfTheDay } from "@/features/home/HomeView";
import { useEffect, useMemo, useState } from "react";
import { Button, Checkbox, Icon, SectionLabel, Spinner, cn } from "@nexis/design";
import { DitherHero, usePaintings } from "@/art/Art";
import { paintingCredit, paintingForDay, paintingUrl } from "@/lib/art";
import type { Translation } from "@/lib/bible";
import { formatRef, parseOsis, type Ref } from "@/lib/canon";
import { isDue, preview, type Card, type Grade } from "@/lib/fsrs";
import { lessonRef, loadLectionary, officeFor, psalmRef, readingsFor, type Lectionary } from "@/lib/lectionary";
import { adventWreath, oAntiphon, romanDay, type Readings, type Season } from "@/lib/liturgy";
import { AdventWreath } from "@/art/Wreath";
import { OfficeList, type OfficePart } from "@/glass/OfficeParts";
import { PLANS, planDay, planDays, portionLabel, todayISO } from "@/lib/plans";
import { useTranslation } from "@/lib/hooks";
import { useNotebooks } from "@/store/notebooks";
import { useStudy } from "@/store/study";
import { VerseText } from "@/features/read/ReadView";
import { PageMark } from "@/art/SidebarArt";
import { Thread } from "./Thread";

export function DailyView() {
  const translation = useStudy((s) => s.translation);
  const [t] = useTranslation(translation);
  const paintings = usePaintings();
  const [lect, setLect] = useState<Lectionary | null | undefined>(undefined);
  useEffect(() => {
    loadLectionary().then(setLect, () => setLect(null));
  }, []);
  // The day's painting is of one of the day's readings when one is painted,
  // so it waits for the lectionary rather than changing under you.
  const readings = useMemo(() => (lect ? readingsFor(lect) : []), [lect]);
  const painting = useMemo(() => (lect === undefined ? undefined : paintingForDay(paintings, now(), readings)), [lect, paintings, readings]);
  // The band behind the title is always a painting in colour (an etching's
  // bright paper would sit under the words), and never the one to look at
  // today beside the readings, so the page does not show one picture twice.
  const band = useMemo(
    () => (painting ? paintingForDay(paintings.filter((p) => p.colour && p.id !== painting.id), now(), readings) ?? painting : undefined),
    [painting, paintings, readings],
  );
  const roman = romanDay();
  const date = now().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <DitherHero hero={band} height={lect ? "clamp(20rem, 46vh, 28rem)" : "clamp(11rem, 30vh, 17rem)"} clearLeft fadeFrom={42} caption={false}>
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-wrap items-end justify-between gap-x-8 gap-y-4 px-(--gutter) pb-5">
          <div className="art-words">
          <h1 className="flex items-center gap-3 font-blackletter text-5xl"><PageMark page="daily" />Daily</h1>
          <p className="mt-1 font-garamond text-lg italic text-muted-foreground">
            {date}
            {` · ${roman.name}`}
          </p>
          </div>
          {/* The day's psalms and lessons on one pane of glass over the painting, a line each. */}
          <Office lect={lect} />
        </div>
      </DitherHero>
      {/* The verse of the day among the verses nearest it in meaning (moved here from Home, which keeps its plate whole). */}
      <DayKin verse={verseOfTheDay()} />
      <div className="mx-auto grid w-full max-w-5xl gap-10 px-(--gutter) pb-20 pt-6 md:grid-cols-[1fr_18rem]">
        <div className="space-y-10">
          <ChurchYear />
          <Thread readings={readings} t={t} />
          <Plans t={t} />
          <ByHeart t={t} />
        </div>
        <aside>
          {painting && <TodaysPainting id={painting.id} />}
        </aside>
      </div>
    </div>
  );
}

function Office({ lect }: { lect: Lectionary | null | undefined }) {
  const read = useStudy((s) => s.read);
  if (lect === undefined) return <Spinner />;
  if (lect === null) return <p className="text-sm text-muted-foreground">The lectionary is not built yet: run <code>node scripts/data/daily.mjs</code>.</p>;
  const { year, day, holy } = officeFor(lect);
  const e = holy ?? day;
  if (!e) return null;
  const NAMES: Record<string, string> = { first: "First lesson", second: "Second lesson", gospel: "Gospel" };
  const refs = new Map<string, Ref | null>();
  const psalms = (ps: readonly string[]) => ps.map((p) => (refs.set(`Psalm ${p}`, psalmRef(p)), `Psalm ${p}`));
  const lesson = (v: string) => (refs.set(v, lessonRef(v)), v);
  const parts: OfficePart[] = [
    { id: "morning", name: "Morning psalms", passages: psalms(e.psalms.morning) },
    { id: "evening", name: "Evening psalms", passages: psalms(e.psalms.evening) },
    ...Object.entries(e.lessons).map(([k, v]) => ({ id: k, name: NAMES[k] ?? k, passages: [lesson(v)] })),
    ...Object.entries(e.evening ?? {}).map(([k, v]) => ({ id: `e${k}`, name: "Evening", passages: [lesson(v)] })),
  ];
  return (
    <OfficeList
      className="glass-over-art w-[min(100%,24rem)]"
      parts={parts}
      onRead={(label) => {
        const r = refs.get(label);
        if (r) read(r, { select: !!r.verse });
      }}
      head={
        <>
          <p className="flex items-baseline gap-2">
            <span className="font-garamond text-xl">The Daily Office</span>
            <span className="text-caption text-foreground/70">Year {year === 1 ? "One" : "Two"}</span>
          </p>
          {e.title && <p className="font-garamond text-sm italic text-foreground/80">{e.title}</p>}
        </>
      }
      foot="From the Daily Office Lectionary of the 1979 Book of Common Prayer."
    />
  );
}

const SEASON_LINE: Record<Season, string> = {
  Advent: "Advent",
  Christmas: "Christmas Time",
  Lent: "Lent",
  Triduum: "The Paschal Triduum",
  Easter: "Easter Time",
  "Ordinary Time": "Ordinary Time",
};
const PARTS: [keyof Readings, string][] = [["first", "First reading"], ["psalm", "Psalm"], ["second", "Second reading"], ["gospel", "Gospel"]];

/**
 * The day in the Roman calendar (src/lib/liturgy.ts): its name, season and
 * colour, whether it is a holy day of obligation; in Advent the wreath and
 * the days left to Christmas, from the 17th the day's O Antiphon; on the
 * major days the Mass readings, each a way into Read.
 */
function ChurchYear() {
  const read = useStudy((s) => s.read);
  const day = romanDay();
  const wreath = adventWreath();
  const antiphon = oAntiphon();
  const open = (label: string) => {
    const r = lessonRef(label);
    if (r) read(r, { select: !!r.verse });
  };
  const days = wreath && !wreath.christ ? wreath.daysToChristmas : 0;
  return (
    <section className="flex flex-wrap items-start gap-x-8 gap-y-4">
      {wreath && <AdventWreath lit={wreath.lit} christ={wreath.christ} className="w-56 shrink-0 sm:w-64" />}
      <div className="min-w-0 flex-1 basis-72">
        <SectionLabel>
          {SEASON_LINE[day.season]} · {day.colour}
          {day.season !== "Ordinary Time" || day.rank !== "weekday" ? ` · Year ${day.cycle}` : ""}
        </SectionLabel>
        <h2 className="mt-1 font-garamond text-3xl leading-tight">{day.name}</h2>
        {day.also && <p className="font-garamond text-lg italic text-muted-foreground">{day.also}</p>}
        {(days > 0 || day.obligation) && (
          <p className="mt-1 text-sm text-muted-foreground">
            {days > 0 && (days === 1 ? "Christmas Eve: Christmas is tomorrow." : `${days} days to Christmas.`)}
            {days > 0 && day.obligation && " "}
            {day.obligation && "A holy day of obligation."}
          </p>
        )}
        {antiphon && (
          <figure className="mt-4 border-l border-border pl-4">
            <p className="font-blackletter text-2xl">{antiphon.latin}</p>
            <blockquote className="mt-1 font-garamond text-lg italic leading-snug">{antiphon.text}</blockquote>
            <figcaption className="mt-2 flex flex-wrap gap-x-3 text-sm">
              <span className="text-muted-foreground">The O Antiphon for today, from the Latin. From</span>
              {antiphon.refs.map((r) => (
                <button key={r} type="button" onClick={() => open(r)} className="font-garamond underline-offset-4 hover:underline">{r}</button>
              ))}
            </figcaption>
          </figure>
        )}
        {day.readings && (
          <div className="mt-4 space-y-3">
            {day.readings.length > 1
              ? // Several Masses (Christmas): one line each, first reading to Gospel.
                day.readings.map((m, i) => (
                  <div key={i} className="flex flex-wrap items-baseline gap-x-3">
                    <span className="w-28 shrink-0 font-garamond text-sm italic text-muted-foreground">{m.mass}</span>
                    {PARTS.filter(([k]) => m[k]).map(([k, name]) => (
                      <button key={k} type="button" title={name} onClick={() => open(m[k]!)} className="font-garamond text-lg underline-offset-4 hover:underline">{m[k]}</button>
                    ))}
                  </div>
                ))
              : day.readings.map((m, i) => (
                  <div key={i}>
                    <p className="font-garamond text-sm italic text-muted-foreground">{m.mass ?? "At Mass"}</p>
                    <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
                      {PARTS.filter(([k]) => m[k]).map(([k, name]) => (
                        <div key={k} className="contents">
                          <dt className="text-sm text-muted-foreground">{name}</dt>
                          <dd>
                            <button type="button" onClick={() => open(m[k]!)} className="font-garamond text-lg underline-offset-4 hover:underline">{m[k]}</button>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
            <p className="text-caption text-muted-foreground">References from the Roman Lectionary's table of readings, numbered as in the King James Version.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function TodaysPainting({ id }: { id: string }) {
  const p = usePaintings().find((x) => x.id === id);
  const openLook = useStudy((s) => s.openLook);
  if (!p) return null;
  return (
    <section>
      <SectionLabel>To look at today</SectionLabel>
      <button type="button" onClick={() => openLook({ kind: "painting", id })} className="group mt-2 block text-left">
        <img src={paintingUrl(p.thumb)} loading="lazy" decoding="async" alt={`${p.title}, ${paintingCredit(p)}`} className={cn("w-full rounded-sm", !p.colour && "engraving")} />
        <p className="mt-2 font-garamond text-lg leading-snug group-hover:underline">{p.title}</p>
        <p className="text-xs text-muted-foreground">
          {paintingCredit(p)}
          {p.ref && <> · {formatRef(p.ref)}</>}
        </p>
      </button>
      <Button variant="outline" size="sm" className="mt-3" onClick={() => openLook({ kind: "painting", id })}>
        <Icon name="expand" /> Look
      </Button>
    </section>
  );
}

function Plans({ t }: { t: Translation | null }) {
  const { startPlan, stopPlan, markPlanDay } = useNotebooks();
  const plans = useNotebooks((s) => s.plans) ?? [];
  const read = useStudy((s) => s.read);
  if (!t) return null;
  const active = new Set(plans.map((p) => p.plan));
  return (
    <section>
      <h2 className="font-garamond text-3xl">Reading plans</h2>
      <div className="mt-3 space-y-4">
        {plans.map((pp) => {
          const plan = PLANS.find((x) => x.id === pp.plan);
          if (!plan) return null;
          const days = planDays(plan.id, t);
          const today = Math.min(plan.days, Math.max(1, planDay(pp.started)));
          const behind = Array.from({ length: today - 1 }, (_, i) => i + 1).filter((d) => !pp.done.includes(d)).length;
          const portion = days[today - 1] ?? [];
          return (
            <div key={pp.id} className="rounded-lg border border-border/60 p-4">
              <div className="flex items-baseline gap-2">
                <p className="font-garamond text-xl">{plan.name}</p>
                <span className="text-xs text-muted-foreground">
                  Day {today} of {plan.days}
                  {behind > 0 && ` · ${behind} to catch up`}
                </span>
                <span className="flex-1" />
                <Button variant="ghost" size="xs" onClick={() => stopPlan(pp.id)}>Stop</Button>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-foreground/60" style={{ width: `${(pp.done.length / plan.days) * 100}%` }} />
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Checkbox checked={pp.done.includes(today)} onCheckedChange={(on) => markPlanDay(pp.id, today, !!on)} aria-label="Read today" />
                <button type="button" className="font-garamond text-lg hover:underline" onClick={() => portion[0] && read(portion[0])}>
                  {portionLabel(portion)}
                </button>
              </div>
            </div>
          );
        })}
        <div className="grid gap-2 sm:grid-cols-2">
          {PLANS.filter((p) => !active.has(p.id)).map((p) => (
            <button key={p.id} type="button" onClick={() => startPlan(p.id, todayISO())} className="rounded-lg border border-dashed border-border p-3 text-left hover:border-foreground/40">
              <span className="flex items-center gap-1.5 font-garamond text-lg"><Icon name="add" size="xs" /> {p.name}</span>
              <span className="text-xs text-muted-foreground">{p.blurb}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** First letters of each word: the classic memory prompt. */
const initials = (text: string) => text.replace(/([A-Za-z])[A-Za-z']*/g, "$1");

function ByHeart({ t }: { t: Translation | null }) {
  const memory = useNotebooks((s) => s.memory) ?? [];
  const reviewCard = useNotebooks((s) => s.reviewCard);
  const toggleMemory = useNotebooks((s) => s.toggleMemory);
  const [revealed, setRevealed] = useState<{ id: string; reps: number } | null>(null);
  const due = memory.filter((c) => isDue(c)).sort((a, b) => a.due - b.due);
  const card: Card | undefined = due[0];
  const shown = !!card && revealed?.id === card.id && revealed.reps === card.reps;
  if (!t) return null;
  const refOf = (c: Card) => {
    const r = parseOsis(c.ref);
    const e = c.end ? parseOsis(c.end) : undefined;
    return r ? { ...r, ...(e ? { verseEnd: e.verse } : {}) } : null;
  };
  const r = card ? refOf(card) : null;
  const verses = r ? t.range(r) : [];
  const text = verses.map((v) => v.text).join(" ");
  const next = card ? preview(card) : null;
  const when = (d: number) => (d <= 0 ? "soon" : d === 1 ? "tomorrow" : d < 30 ? `in ${d} days` : `in ${Math.round(d / 30)} months`);
  const GRADES: [Grade, string][] = [[1, "Again"], [2, "Hard"], [3, "Good"], [4, "Easy"]];

  return (
    <section>
      <div className="flex items-baseline gap-3">
        <h2 className="font-garamond text-3xl">By heart</h2>
        <span className="text-xs text-muted-foreground">
          {memory.length} verse{memory.length === 1 ? "" : "s"}
          {due.length > 0 && ` · ${due.length} to say today`}
        </span>
      </div>
      {!memory.length && (
        <p className="mt-2 text-sm text-muted-foreground">
          Choose "Learn by heart" in a verse's panel. Each verse comes back just before you would forget it, sooner when it is hard and later when it is easy.
        </p>
      )}
      {card && r && (
        <div className="mt-3 rounded-lg border border-border/60 p-5">
          <p className="text-xs font-semibold text-brand">{formatRef(r)}</p>
          <div className="scripture mt-2 !text-[1.15rem] !leading-8">
            {shown ? (
              verses.map((v) => (
                <span key={v.verse}>
                  <VerseText raw={v.raw} />{" "}
                </span>
              ))
            ) : (
              <span className="tracking-wider text-muted-foreground">{initials(text)}</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {!shown ? (
              <Button variant="brand" size="sm" onClick={() => setRevealed({ id: card.id, reps: card.reps })}>Show the verse</Button>
            ) : (
              GRADES.map(([g, label]) => (
                <Button key={g} variant={g === 3 ? "brand" : "outline"} size="sm" onClick={() => reviewCard(card.id, g)}>
                  {label} <span className="text-caption opacity-70">{when(next![g])}</span>
                </Button>
              ))
            )}
            <span className="flex-1" />
            <Button variant="ghost" size="xs" onClick={() => toggleMemory(card.ref, card.end)}>Stop learning</Button>
          </div>
        </div>
      )}
      {memory.length > 0 && !card && <p className="mt-2 text-sm text-muted-foreground">Nothing to say today. The next verse comes back {when(Math.ceil((Math.min(...memory.map((c) => c.due)) - Date.now()) / 86_400_000))}.</p>}
    </section>
  );
}
