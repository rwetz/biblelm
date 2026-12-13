// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// The cabinet's front room: a display case of the day, one piece from each
// shelf in a bento of tiles, each opening its shelf. The day's spirit has the
// largest tile and the one moving thing, its seal turning as an engraving
// (TurningSeal, loaded only here). Everything is fixed by the date, like the
// verse of the day, so the room is the same all day. See docs/SUBROSA.md.

import { now } from "@/lib/clock";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { cn } from "@nexis/design";
import { Ornament } from "@/art/Art";
import { loadBestiary, loadSeals, rankLine, type Seal, type Spirit } from "@/lib/bestiary";
import { DOSSIERS, SYMBOLS } from "@/lib/dossiers";
import { EXAMPLES, numberOf } from "@/lib/gematria";
import { localDay } from "@/lib/art";
import { byline, loadLibraryText, type LibraryEntry } from "@/lib/library";
import { spiritOfTheDay } from "@/lib/omen";
import { QUESTIONS } from "@/lib/quiz";
import type { CabinetShelf } from "@/store/study";
import { ordinal, SealMark } from "./Bestiary";
import { TagCounts } from "./Claims";

const TurningSeal = lazy(() => import("@/art/TurningSeal").then((m) => ({ default: m.TurningSeal })));

/** The day's pick from a list, the same all day. */
const ofTheDay = <T,>(list: readonly T[], salt = 0): T => list[(((localDay(now()) + salt) % list.length) + list.length) % list.length];

const tile = "room-tile flex flex-col rounded-2xl border border-border/70 bg-card/40 p-5 text-left";
const open = "group transition-colors hover:border-foreground/30 hover:bg-card/70 focus-visible:outline-2 focus-visible:outline-ring";

function Head({ children }: { children: React.ReactNode }) {
  return <p className="small-head text-muted-foreground">{children}</p>;
}

export function FrontRoom({
  library,
  beside,
  onShelf,
  onOpen,
  onCurio,
  onSpirit,
}: {
  library: LibraryEntry[];
  beside: { osis: string; name: string; line: string }[];
  onShelf: (s: CabinetShelf) => void;
  onOpen: (text: string) => void;
  onCurio: (id: string) => void;
  onSpirit: (n: number) => void;
}) {
  const symbol = useMemo(() => ofTheDay(SYMBOLS.filter((s) => s.mark), 3), []);
  const dossier = useMemo(() => ofTheDay(DOSSIERS, 5), []);
  const number = useMemo(() => ofTheDay(EXAMPLES, 1), []);
  const book = useMemo(() => ofTheDay(beside, 2), [beside]);
  return (
    <div className="grid auto-rows-[minmax(10rem,auto)] gap-4 md:grid-cols-2 xl:grid-cols-4">
      <SpiritTile n={spiritOfTheDay()} onSpirit={onSpirit} className="md:col-span-2 xl:row-span-2" />

      <button type="button" onClick={() => onCurio(symbol.id)} className={cn(tile, open)}>
        <Head>A sign</Head>
        {symbol.mark && <Ornament name={symbol.mark} reveal={false} className="mx-auto my-4 h-16" />}
        <span className="mt-auto block font-garamond text-2xl leading-tight group-hover:underline">{symbol.title}</span>
        <span className="mt-1 line-clamp-3 block font-garamond text-[0.9375rem] leading-snug text-foreground/85">{symbol.lede}</span>
      </button>

      <button type="button" onClick={() => onShelf("numbers")} className={cn(tile, open)}>
        <Head>A number</Head>
        <span dir="auto" className="mt-3 block font-garamond text-3xl leading-tight">{number.word}</span>
        <span className="block font-garamond text-sm italic text-muted-foreground">{number.say}</span>
        <span className="mt-auto pt-3 font-garamond text-5xl leading-none tabular-nums">{numberOf(number.word)}</span>
        <span className="mt-2 line-clamp-3 block text-sm leading-snug text-muted-foreground">{number.gist}</span>
      </button>

      <QuizTile onShelf={onShelf} className="md:col-span-2" />

      <button type="button" onClick={() => onCurio(dossier.id)} className={cn(tile, open, "md:col-span-2")}>
        <Head>A question</Head>
        <span className="mt-3 block font-garamond text-3xl leading-tight group-hover:underline">{dossier.title}</span>
        <span className="mt-2 block max-w-xl font-garamond text-lg leading-snug text-foreground/85">{dossier.lede}</span>
        <span className="mt-auto">
          <TagCounts c={dossier} />
        </span>
      </button>

      <div className={cn(tile, "md:col-span-2")}>
        <Head>The library</Head>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {library.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => onOpen(t.id)} className="group block w-full text-left">
                <span className="block font-garamond text-lg leading-tight group-hover:underline">{t.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{byline(t)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <button type="button" onClick={() => onShelf("lodge")} className={cn(tile, open)}>
        <Head>The lodge</Head>
        <Ornament name="square-compasses" reveal={false} className="mx-auto my-4 h-14" />
        <span className="mt-auto block font-garamond text-lg leading-snug text-foreground/85">The Masons' degrees, officers and numbers, and why they build Solomon's Temple.</span>
      </button>

      {book && (
        <button type="button" onClick={() => onShelf("beside")} className={cn(tile, open, "md:col-span-2")}>
          <Head>Beyond the canon</Head>
          <span className="mt-3 block font-blackletter text-3xl leading-tight group-hover:underline">{book.name}</span>
          <span className="mt-2 block max-w-xl font-garamond text-lg leading-snug text-foreground/85">{book.line}</span>
          <span className="mt-auto pt-3 text-xs text-muted-foreground">{beside.length} books beside the Bible, read in the reader</span>
        </button>
      )}

      <button type="button" onClick={() => onShelf("bestiary")} className={cn(tile, open)}>
        <Head>The bestiary</Head>
        <Ornament name="hexagram" reveal={false} className="mx-auto my-4 h-14" />
        <span className="mt-auto block font-garamond text-lg leading-snug text-foreground/85">All seventy-two spirits of the Goetia, by rank, with their seals.</span>
      </button>
    </div>
  );
}

function SpiritTile({ n, onSpirit, className }: { n: number; onSpirit: (n: number) => void; className?: string }) {
  const [spirit, setSpirit] = useState<Spirit | null>(null);
  const [seal, setSeal] = useState<Seal | undefined>();
  const [words, setWords] = useState<string | null>(null);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    let live = true;
    loadBestiary().then((all) => {
      const s = all.find((x) => x.n === n) ?? null;
      if (!live || !s) return;
      setSpirit(s);
      loadLibraryText("goetia").then((g) => live && setWords(g.sections.find((x) => x.title === s.section)?.paras[0] ?? null), () => {});
    }, () => {});
    loadSeals().then((all) => live && setSeal(all.find((x) => x.n === n)), () => {});
    return () => {
      live = false;
    };
  }, [n]);
  const lede = words?.split(/(?<=\.)\s+/).slice(0, 2).join(" ");
  const label = spirit ? `The seal of ${spirit.name}` : "A seal";
  const still = <SealMark seal={seal} label={label} className="size-full" />;
  return (
    <button type="button" onClick={() => onSpirit(n)} className={cn(tile, open, "items-center text-center", className)}>
      <span className="self-start">
        <Head>The spirit of the day</Head>
      </span>
      <div className="my-2 aspect-square w-full max-w-[17rem]">
        {seal && !flat ? (
          <Suspense fallback={still}>
            <TurningSeal seal={seal} label={label} onFail={() => setFlat(true)} className="size-full" />
          </Suspense>
        ) : (
          still
        )}
      </div>
      {spirit ? (
        <>
          <span className="small-head block text-muted-foreground">The {ordinal(n)} spirit</span>
          <span className="block font-blackletter text-5xl leading-tight group-hover:underline">{spirit.name}</span>
          <span className="block text-sm text-muted-foreground">
            {rankLine(spirit)}, {spirit.legions} legions
          </span>
          {lede && <span className="mx-auto mt-3 block max-w-lg font-garamond text-lg leading-snug text-foreground/85">{lede}</span>}
          <span className="mt-auto pt-3 text-[11px] text-muted-foreground">The Goetia, 1904. Not Scripture.</span>
        </>
      ) : (
        <span className="text-sm text-muted-foreground">Loading…</span>
      )}
    </button>
  );
}

/** One question of the quiz, answered in the tile; the shelf keeps the full round. */
function QuizTile({ onShelf, className }: { onShelf: (s: CabinetShelf) => void; className?: string }) {
  const q = useMemo(() => ofTheDay(QUESTIONS, 7), []);
  const [said, setSaid] = useState<boolean | null>(null);
  const right = said === q.scripture;
  return (
    <div className={cn(tile, className)}>
      <Head>Scripture or myth?</Head>
      <p className="mt-3 font-garamond text-2xl leading-snug">{q.claim}</p>
      {said === null ? (
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <button type="button" onClick={() => setSaid(true)} className="rounded-full border border-border px-4 py-1.5 text-sm transition-colors hover:bg-muted">
            In Scripture
          </button>
          <button type="button" onClick={() => setSaid(false)} className="rounded-full border border-border px-4 py-1.5 text-sm transition-colors hover:bg-muted">
            Not in Scripture
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <p className="font-garamond text-lg italic">{right ? "Yes." : "Not so."} {q.scripture ? "It is in Scripture." : "It is not in Scripture."}</p>
          <p className="mt-1 font-garamond text-[0.9375rem] leading-snug text-foreground/85">{q.answer}</p>
          <button type="button" onClick={() => onShelf("quiz")} className="mt-3 text-sm underline underline-offset-2 hover:text-foreground">
            More questions
          </button>
        </div>
      )}
    </div>
  );
}
