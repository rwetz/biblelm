// Settings, Sub Rosa: the switch, and a doorway to the cabinet beside it, so
// the page shows what is kept there before you go in: the day's seal, still,
// and the shelves by name. The room itself is the cabinet's front room
// (src/features/cabinet/FrontRoom.tsx). See docs/SUBROSA.md.

import { Fragment, useEffect, useState } from "react";
import { Button, Switch } from "@nexis/design";
import { useSubRosa } from "@/app/subrosa";
import { loadBestiary, loadSeals, type Seal, type Spirit } from "@/lib/bestiary";
import { spiritOfTheDay } from "@/lib/omen";
import { useStudy } from "@/store/study";
import { ordinal, SealMark } from "@/features/cabinet/Bestiary";
import { Group, Row } from "./SettingsView";

const SHELVES = ["The library", "Dossiers", "Symbols", "The lodge", "The bestiary", "Numbers", "Scripture or myth?", "Beyond the canon"];

export function SubRosaSettings() {
  const [on, setOn] = useSubRosa();
  const openCabinet = useStudy((s) => s.openCabinet);
  const n = spiritOfTheDay();
  const [seal, setSeal] = useState<Seal>();
  const [spirit, setSpirit] = useState<Spirit>();
  useEffect(() => {
    let live = true;
    loadSeals().then((all) => live && setSeal(all.find((x) => x.n === n)), () => {});
    loadBestiary().then((all) => live && setSpirit(all.find((x) => x.n === n)), () => {});
    return () => {
      live = false;
    };
  }, [n]);
  return (
    <Group id="rose" title="Under the rose">
      <Row
        id="Sub Rosa"
        description={
          on
            ? "You are under the rose. Turn it off to come back to your own theme and shelves."
            : "Green-black glass in place of the page, and every book on the shelf. One click in, one click out."
        }
      >
        <Switch aria-label="Sub Rosa" checked={on} onCheckedChange={setOn} />
      </Row>
      <div className="my-4 flex flex-col items-center gap-6 rounded-2xl border border-border/70 bg-card/40 p-6 sm:flex-row sm:items-center">
        <SealMark seal={seal} label={spirit ? `The seal of ${spirit.name}` : "A seal"} className="size-36 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="small-head text-muted-foreground">The cabinet</p>
          <p className="mt-1 font-garamond text-2xl leading-tight">
            {spirit ? (
              <>
                Today the room shows <span className="font-blackletter">{spirit.name}</span>, the {ordinal(spirit.n)} spirit, and its seal.
              </>
            ) : (
              "A room of curiosities, one piece from each shelf every day."
            )}
          </p>
          <p className="mt-2 font-garamond text-[0.9375rem] leading-snug text-muted-foreground">
            {SHELVES.map((s, i) => (
              <Fragment key={s}>
                <span className="whitespace-nowrap">{s}</span>
                {i < SHELVES.length - 1 && " · "}
              </Fragment>
            ))}
          </p>
          <div className="mt-4">
            {on ? (
              <Button size="sm" onClick={() => openCabinet({ text: null, section: 0, shelf: "room" })}>
                Go into the room
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setOn(true);
                  openCabinet({ text: null, section: 0, shelf: "room" });
                }}
              >
                Turn on and go in
              </Button>
            )}
          </div>
        </div>
      </div>
    </Group>
  );
}
