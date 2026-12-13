// Developer mode: every piece of art on demand, so a bad crop, a plate tied
// to the wrong verse or a dither that loses the picture can be found without
// waiting for the church year or reading to the right chapter.

import { useMemo } from "react";
import { Button, Icon, Slider, Switch, cn } from "@nexis/design";
import { Dither, Engraving, Ornament, useHeroes, usePlates } from "@/art/Art";
import { ORNAMENTS, type OrnamentName } from "@/art/ornaments";
import { heroUrl, plateUrl, seasonalHero } from "@/lib/art";
import { formatRef } from "@/lib/canon";
import { useStudy } from "@/store/study";
import { DevTools } from "./DevTools";
import { Group, Row } from "./SettingsView";

export function DeveloperSettings() {
  const { devMode, devHero, devPlate, set, read, go } = useStudy();
  const heroes = useHeroes();
  const plates = usePlates();
  const today = useMemo(() => seasonalHero(heroes), [heroes]);
  // The slider walks the list; a plate keeps its own number (Doré's run 1 to
  // 241, the woodcuts from 1001, Sub Rosa's from 2001), which is what the
  // sidebar is pinned to.
  const total = plates.length || 241;
  const at = Math.max(0, plates.findIndex((p) => p.n === (devPlate ?? plates[0]?.n)));
  const plate = plates[at];
  const choose = (i: number) => {
    const p = plates[Math.min(plates.length - 1, Math.max(0, i))];
    if (p) set({ devPlate: p.n });
  };
  const step = (d: number) => choose(at + d);

  return (
    <>
      <Group id="devmode" title="Developer mode">
        <Row id="Developer mode" description="Pick the art, the day and the spirit yourself instead of the church year and your reading, and test what is otherwise left to the calendar.">
          <Switch aria-label="Developer mode" checked={devMode} onCheckedChange={(on) => set({ devMode: on })} />
        </Row>
      </Group>

      {/* Always drawn, so the tree's "Art on demand" has somewhere to go. */}
      <Group id="art" title="Art on demand">
        {!devMode ? (
          <div className="flex items-center gap-4 py-4">
            <p className="min-w-0 flex-1 text-body text-muted-foreground">
              Every Home hero, plate, painting and ornament on demand, a pretend date, any spirit of the day, a dither bench, box outlines and the stored state. Shown while developer mode is on.
            </p>
            <Button variant="outline" size="sm" onClick={() => set({ devMode: true })}>
              Turn it on
            </Button>
          </div>
        ) : (
          <>
            <section data-setting="Home hero" className="py-4">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium">Home hero</p>
                <button
                  type="button"
                  onClick={() => set({ devHero: null })}
                  className={cn("text-xs hover:underline", devHero ? "text-brand" : "text-muted-foreground")}
                >
                  Follow the church year{today ? ` (today: ${today.title})` : ""}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {heroes.map((h) => {
                  const on = (devHero ?? today?.id) === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => set({ devHero: h.id })}
                      className={cn(
                        "overflow-hidden rounded-lg text-left ring-1 transition-colors hover:ring-foreground/40",
                        on ? "ring-2 ring-brand" : "ring-foreground/10",
                      )}
                    >
                      <Dither src={heroUrl(h)} algo={h.algo === "bayer" ? "bayer" : "atkinson"} reveal={false} className="h-24 w-full text-foreground" />
                      <span className="block truncate px-2 py-1 text-caption text-muted-foreground">{h.title}</span>
                    </button>
                  );
                })}
              </div>
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => go("home")}>
                <Icon name="home" size="sm" /> See it on Home
              </Button>
            </section>

            <section data-setting="Plates" className="py-4">
              <div className="mb-2 flex items-center gap-3">
                <p className="text-sm font-medium">Plates</p>
                <span className="text-xs text-muted-foreground">
                  {at + 1} of {total}, shown in the sidebar while chosen
                </span>
                <span className="flex-1" />
                <Button variant="ghost" size="icon-sm" aria-label="Previous plate" onClick={() => step(-1)}>
                  <Icon name="chevron-left" />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label="Next plate" onClick={() => step(1)}>
                  <Icon name="chevron-right" />
                </Button>
              </div>
              <Slider value={[at + 1]} min={1} max={total} step={1} onValueChange={([v]) => v !== undefined && choose(v - 1)} />
              {plate && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <figure>
                    <Engraving plate={plate} size="thumb" className="w-full" />
                    <figcaption className="mt-1 text-caption text-muted-foreground">Engraving, as beside the text ({plate.full.width} px scan)</figcaption>
                  </figure>
                  <figure>
                    <Dither key={plate.id} src={plateUrl(plate.full)} algo="floyd" dot={1} focusY={30} className="aspect-[4/5] w-full text-foreground" />
                    <figcaption className="mt-1 text-caption text-muted-foreground">Dithered, as in the sidebar and empty states</figcaption>
                  </figure>
                  <div className="col-span-2 flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-garamond text-lg">{plate.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {plate.ref ? formatRef(plate.ref) : `No parsed reference (${plate.refText})`} · {plate.id}
                      </p>
                    </div>
                    {plate.ref && (
                      <Button variant="secondary" size="sm" onClick={() => read(plate.ref!, { select: true })}>
                        Open the passage
                      </Button>
                    )}
                    {devPlate && (
                      <Button variant="ghost" size="sm" onClick={() => set({ devPlate: null })}>
                        Sidebar follows reading again
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </section>

            <section data-setting="Ornament sheet" className="py-4">
              <p className="mb-2 text-sm font-medium">Ornaments</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {(Object.keys(ORNAMENTS) as OrnamentName[]).map((name) => (
                  <div key={name} className="flex flex-col items-center gap-1 rounded-lg p-2 ring-1 ring-foreground/10">
                    <div className="grid h-20 w-full place-items-center">
                      <Ornament name={name} className={ORNAMENTS[name].w > ORNAMENTS[name].h * 1.5 ? "w-full" : "h-20"} />
                    </div>
                    <span className="text-caption text-muted-foreground">{ORNAMENTS[name].title}</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </Group>

      {devMode && <DevTools />}
    </>
  );
}
