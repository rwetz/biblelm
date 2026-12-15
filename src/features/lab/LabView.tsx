import { useEffect, useState } from "react";
import { cn, GlassScope } from "@nexis/design";
import { DitherHero, useRotatingHero } from "@/art/Art";
import type { HeroArt } from "@/art/Art";
import { RoseMark } from "@/art/RoseMark";
import { onPageRequest } from "@/lib/pageEvents";
import { LAB_COLUMN } from "./LabSection";
import { LessonsView, type Lesson } from "./lessons/LessonsView";
import { LabSection } from "./LabSection";
import { RoomCards } from "./machine/Front";
import { FinderBench, FinderStations, MeaningCloud, WebRing } from "./machine/Rooms";
import type { Section } from "@/app/Sections";
import { RoomDock } from "@/app/RoomDock";

/** The rooms on the space of meaning (./machine/Rooms.tsx). */
type Room = "meaning" | "web" | "sentence";
type Tab = "home" | Lesson | Room;

/**
 * Where a palette command or another page asks the Lab to open. Names from
 * before the GPT was taken out still land somewhere sensible.
 */
export type LabPlace = Tab | "lessons";
const TABS: readonly string[] = ["home", "meaning", "web", "zipf", "codes", "retrieval", "sentence"];
const placeOf = (p: string): Tab => (TABS.includes(p) ? (p as Tab) : p === "lessons" ? "zipf" : "home");

/** The rooms of the Lab, as a book's contents: numeral, name, what happens there (on hover). */
const ROOMS: Section<Tab>[] = [
  { id: "home", name: "Front page", gist: "where the Lab opens", mark: "quill" },
  { id: "meaning", name: "The space of meaning", gist: "every verse placed by what it says", mark: "eye" },
  { id: "web", name: "The web", gist: "the references as arches", mark: "wheels" },
  { id: "sentence", name: "A sentence, placed", gist: "the finder taken apart", mark: "lamp" },
  { id: "zipf", name: "Zipf's law", gist: "how words are spent", mark: "ophan" },
  { id: "codes", name: "Bible codes", gist: "chance, counted honestly", mark: "winged-eye" },
  { id: "retrieval", name: "Retrieval", gist: "how the finders find", mark: "sun" },
];

/** The rooms, as a glass dock (src/app/RoomDock.tsx): upright in the right margin, along a row below md. */
const Rooms = ({ value, onChange, vertical }: { value: Tab; onChange: (t: Tab) => void; vertical?: boolean }) => (
  <RoomDock label="Lab" sections={ROOMS} value={value} onChange={onChange} vertical={vertical} />
);

/**
 * The Lab's front page: an engraving whole, filling the window and turning
 * every half minute, the rose and title over its dissolving foot, and the
 * rooms as a glass dock standing upright in the right margin (the plate is
 * held 9rem narrower to leave it free; on a narrow window the dock lies under
 * the title instead). Under it, a card for each room with a live drawing of
 * its own data; the space of meaning turns in its card.
 */
function Masthead({ hero, tab, onTab }: { hero?: HeroArt; tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <>
      <DitherHero
        hero={hero}
        height="auto"
        width="var(--plate-max)"
        minShown={1}
        fadeFrom={68}
        fade={{ top: 0.14, right: 0.14, bottom: 0.14, left: 0.14 }}
        className="min-h-full shrink-0 [--plate-max:100%] md:[--plate-max:calc(100%-9rem)]"
      >
        <div className={cn(LAB_COLUMN, "mt-auto flex flex-col items-start gap-4 pb-8 xl:max-w-none")}>
          <div className="art-words flex flex-col items-start gap-4">
            <div className="flex min-w-0 items-center gap-3 md:gap-6">
              <RoseMark label="BibleLM" dot={2} className="size-24 shrink-0 md:size-32" />
              <h1 className="min-w-0 font-blackletter text-[3.5rem] leading-[1.05] md:text-7xl">The Lab</h1>
            </div>
            <p className="max-w-xl font-garamond text-lg leading-snug text-foreground/85">
              Small lessons in what numbers can and cannot find in a text: every verse placed by what it says, how words are spent, what chance hides
              in letters, and how each finder in search reaches a verse.
            </p>
          </div>
          {/* No margin to stand in on a narrow window: it lies under the title. */}
          <div className="self-center md:hidden"><Rooms value={tab} onChange={onTab} /></div>
        </div>
      </DitherHero>
      <div className="fixed right-(--gutter) top-1/2 z-20 hidden -translate-y-1/2 md:block"><Rooms vertical value={tab} onChange={onTab} /></div>
      <GlassScope glass={false}>
        <div className={cn(LAB_COLUMN, "pb-16 pt-4 md:pr-36 xl:max-w-none")}>
          <RoomCards onOpen={onTab} />
        </div>
      </GlassScope>
    </>
  );
}

/** A room on the space of meaning, in the Lab's column. */
function MachineRoom({ room }: { room: Room }) {
  if (room === "meaning")
    return (
      <LabSection title="The space of meaning" lede="Search reads every verse of the 66 books into 384 numbers, a place in a space of 384 directions. Here it is seen along the three in which the parts of the Bible differ most. Verses near each other say similar things. Search, and the verses found light up.">
        <MeaningCloud />
      </LabSection>
    );
  if (room === "web")
    return (
      <LabSection title="The web of Scripture" lede="The 1,189 chapters of the canon in a ring, and over it the strongest of the cross references readers have voted for, each an arch from one chapter to another. Point at the ring to light one book's references.">
        <WebRing />
      </LabSection>
    );
  return (
    <>
      <LabSection title="How a sentence becomes a place" lede="What search does with your words, station by station: the pieces it cuts them into, the 384 numbers it reads them into, where those numbers fall among the verses, and the verses nearest.">
        <FinderStations />
      </LabSection>
      <LabSection title="Two sentences on the bench" lede="Read two sentences into numbers side by side: how alike they are, and the verses met walking from the one to the other.">
        <FinderBench />
      </LabSection>
    </>
  );
}

export function LabView() {
  const [tab, setTab] = useState<Tab>("home");
  // The command palette opens a room directly, even before this page has loaded.
  useEffect(() => onPageRequest<string>("biblelm:lab-tab", (place) => setTab(placeOf(place))), []);
  // Doré's Milton and Coleridge and John Martin, turning every half minute, on
  // the front page only. The rooms give the whole window to their lesson,
  // with the dock fixed in the right margin.
  const hero = useRotatingHero(30_000);
  const home = tab === "home";
  const machine = tab === "meaning" || tab === "web" || tab === "sentence";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
      {home && <Masthead hero={hero} tab={tab} onTab={setTab} />}
      {/* In a room the dock stays put in the middle of the right margin while the page scrolls under it. */}
      {!home && (
        <div className="fixed right-(--gutter) top-1/2 z-20 hidden -translate-y-1/2 md:block">
          <Rooms vertical value={tab} onChange={setTab} />
        </div>
      )}
      {/* Charts and tables stay still (Nexis R6.17). */}
      {!home && (
        <GlassScope glass={false}>
          <div className="flex flex-1 flex-col pt-(--page-top) [--lab-col:96rem] md:pr-36">
            <div className={cn(LAB_COLUMN, "md:hidden")}><Rooms value={tab} onChange={setTab} /></div>
            {machine ? <MachineRoom room={tab} /> : <LessonsView lesson={tab as Lesson} />}
          </div>
        </GlassScope>
      )}
    </div>
  );
}
