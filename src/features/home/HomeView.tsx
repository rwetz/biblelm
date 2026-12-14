import { useMemo, useState } from "react";
import { now } from "@/lib/clock";
import { GlassChip } from "@nexis/design";
import { DitherHero, heroArt, useHeroes } from "@/art/Art";
import { roseHero, seasonalHero } from "@/lib/art";
import { formatRef, parseOsis, type Ref } from "@/lib/canon";
import { useCatalog } from "@/lib/hooks";
import { useStudy } from "@/store/study";
import { useQueryReading } from "@/features/search/JevReading";
import { SearchField } from "@/glass/HomeSearch";
import { DayKin } from "./DayKin";

// A year of well-loved verses, one a day (the list is references only; the
// words come from whichever translation you read). Home shows it under the
// plate, among its kin (DayKin); the sidebar's plate follows it (SidebarArt).
const DAILY = [
  "Gen.1.1", "Ps.23.1", "Ps.46.10", "Ps.119.105", "Ps.139.14", "Prov.3.5", "Isa.40.31", "Isa.41.10", "Isa.53.5",
  "Jer.29.11", "Lam.3.22", "Mic.6.8", "Matt.5.9", "Matt.6.33", "Matt.11.28", "Matt.28.20", "Mark.10.27", "Luke.1.37",
  "John.1.1", "John.1.5", "John.3.16", "John.8.12", "John.11.25", "John.14.6", "John.14.27", "John.15.13", "Rom.5.8",
  "Rom.8.28", "Rom.8.38", "Rom.12.2", "Rom.12.12", "1Cor.13.4", "1Cor.13.13", "1Cor.16.14", "2Cor.5.17", "2Cor.12.9",
  "Gal.2.20", "Gal.5.22", "Eph.2.8", "Eph.4.32", "Phil.4.6", "Phil.4.13", "Col.3.23", "1Thess.5.16", "2Tim.1.7",
  "Heb.11.1", "Heb.12.1", "Heb.13.8", "Jas.1.5", "1Pet.5.7", "1John.1.9", "1John.4.18", "1John.4.19", "Rev.21.4",
  "Deut.31.6", "Josh.1.9", "Ps.27.1", "Ps.34.18", "Ps.51.10", "Ps.90.12", "Ps.121.1", "Eccl.3.1", "Isa.9.6", "Zeph.3.17",
];

export function verseOfTheDay(date = now()): Ref {
  const day = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86_400_000);
  return parseOsis(DAILY[day % DAILY.length])!;
}

/**
 * Home is one screen: the season's plate whole, as large as the window allows,
 * and the search set under it (a field, and under that how the query reads
 * and where you were, as chips). The plate is drawn square, so nothing sits
 * on it: `FOOT` is the room kept under the picture for the search and the
 * picture's credit, which hangs under the card (a narrow plate is no wider
 * than the card, so the credit cannot sit at the picture's own edge).
 */
const FOOT = "8.75rem";
/** The plate dissolves into the page on every side. */
const HERO_FADE = { top: 0.14, right: 0.14, bottom: 0.14, left: 0.14 };

export function HomeView() {
  const heroes = useHeroes();
  const devHero = useStudy((s) => (s.devMode ? s.devHero : null));
  // The hero follows the church year in every scheme (one of the dithered
  // Doré heroes), or under the rose turns daily through its own.
  const rose = useStudy((s) => s.subRosa);
  const hero = useMemo(() => heroes.find((h) => h.id === devHero) ?? (rose ? roseHero(heroes) : undefined) ?? seasonalHero(heroes), [heroes, devHero, rose]);
  const { translation, history, read, searchFor, go } = useStudy();
  const [catalog] = useCatalog();
  const [q, setQ] = useState("");
  const abbr = catalog?.find((c) => c.id === translation)?.abbr;
  const sense = useQueryReading(q);
  const r = sense.reading;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <DitherHero hero={hero} height="auto" width="100%" minShown={1} fadeFrom={90} foot={FOOT} fade={HERO_FADE} caption={false} className="min-h-[26rem] flex-1">
        <div className="mt-auto flex flex-col items-center px-6 pb-2">
          <SearchField
            value={q}
            onValueChange={setQ}
            onSearch={searchFor}
            readings={sense.on}
            reading={r ? [r.choice, Math.max(0.1, r.probabilities[r.choice] ?? 0)] : undefined}
          >
            <GlassChip icon="document" onClick={() => go("settings")}>
              {abbr ?? "…"}
            </GlassChip>
            {history[0] && (
              <GlassChip icon="bookmark-add" onClick={() => read(history[0])}>
                Continue {formatRef(history[0])}
              </GlassChip>
            )}
          </SearchField>
          <p className="mt-2 h-4 w-full max-w-xl text-right font-garamond text-xs italic text-muted-foreground">{hero && heroArt(hero).credit}</p>
        </div>
      </DitherHero>
      <DayKin verse={verseOfTheDay()} />
    </div>
  );
}
