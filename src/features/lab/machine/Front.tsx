// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Lab's front page: the space of meaning itself as its plate, every verse
// of the 66 books turning slowly, dithered as the heroes are, with the title
// over its foot; and under it a card for each room with a small live drawing
// of that room's own data.

import { useMemo } from "react";
import { cn } from "@nexis/design";
import { DitherGL } from "@/art/DitherGL";
import { Barcode, cloudWorld, InkCanvas } from "@/art/ml";
import { lettersOf } from "@/lib/els";
import { useBible, useCanon, usePartsSpace, useVectors, vectorOf } from "@/lib/space";
import { zipf } from "@/lib/words";
import { useWeb } from "./Rooms";

/** The turning cloud filling its box, with `children` laid over it (they take no pointer, so dragging turns it). */
export function MeaningHero({ className, children }: { className?: string; children?: React.ReactNode }) {
  const space = usePartsSpace();
  const canon = useCanon();
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {space && canon && (
        <DitherGL
          label="Every verse of the Bible placed by its meaning, turning slowly"
          className="absolute inset-0"
          dot={2}
          gain={1.4}
          spin={0.05}
          deps={[space]}
          build={(T) => cloudWorld(T, space.proj, 3, canon, { size: 0.01, opacity: 0.22, z: 2.6 })}
        />
      )}
      {children}
    </div>
  );
}

export type CardRoom = "meaning" | "web" | "sentence" | "zipf" | "codes" | "retrieval";

const density = (proj: Float32Array, canon: Uint8Array, w: number, h: number, gain: number) => {
  const g = new Float32Array(w * h);
  for (let i = 0; i < canon.length; i++) {
    if (!canon[i]) continue;
    const x = Math.floor((proj[i * 3] / 2.4 + 0.5) * w);
    const y = Math.floor((0.5 - proj[i * 3 + 1] / 2.4) * h);
    if (x >= 0 && y >= 0 && x < w && y < h) g[y * w + x]++;
  }
  let max = 0;
  for (const v of g) max = Math.max(max, v);
  for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(g[i] / (max || 1)) * gain;
  return g;
};

/** Each room as a card with a live drawing of its own data. */
export function RoomCards({ onOpen, className }: { onOpen: (r: CardRoom) => void; className?: string }) {
  const bible = useBible();
  const space = usePartsSpace();
  const canon = useCanon();
  const x = useVectors();
  const web = useWeb(260);
  const z = useMemo(() => (bible ? zipf(bible.t) : null), [bible]);
  const letters = useMemo(() => (bible ? lettersOf(bible.t.chapter("Gen", 1).map((v) => v.text).join(" ")).slice(0, 18 * 8) : ""), [bible]);
  const john = useMemo(() => (x && bible ? vectorOf(x, bible.index.of("John.1.1") ?? 0) : null), [x, bible]);

  const card = (room: CardRoom, title: string, gist: string, drawing: React.ReactNode) => (
    <button key={room} type="button" onClick={() => onOpen(room)} className="group flex flex-col gap-2 rounded-xl bg-card/40 p-4 text-left ring-1 ring-border/60 transition-colors hover:ring-border">
      <div className="h-32 w-full">{drawing}</div>
      <h3 className="font-garamond text-xl leading-tight group-hover:text-brand">{title}</h3>
      <p className="font-garamond text-sm italic text-muted-foreground">{gist}</p>
    </button>
  );
  const quiet = <div className="size-full" />;

  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", className)}>
      {card(
        "meaning",
        "The space of meaning",
        "every verse placed by what it says",
        space && canon ? <InkCanvas className="size-full" dot={2} deps={[space]} ink={(w, h) => density(space.proj, canon, w, h, 1.4)} /> : quiet,
      )}
      {card(
        "web",
        "The web of Scripture",
        "the references readers draw, as arches",
        web ? (
          <svg viewBox="0 0 400 128" preserveAspectRatio="none" className="size-full" aria-hidden>
            {web.arcs.slice(0, 260).map(([a, b], k) => {
              const x1 = (a / web.chapters.length) * 400;
              const x2 = (b / web.chapters.length) * 400;
              const r = Math.abs(x2 - x1) / 2;
              return <path key={k} d={`M${x1},124 A${r},${Math.min(118, r * 0.9)} 0 0 1 ${x2},124`} className="fill-none stroke-foreground" strokeOpacity={0.14} vectorEffect="non-scaling-stroke" />;
            })}
            <line x1="0" y1="124.5" x2="400" y2="124.5" className="stroke-foreground" strokeOpacity={0.5} vectorEffect="non-scaling-stroke" />
          </svg>
        ) : (
          quiet
        ),
      )}
      {card("sentence", "How a sentence becomes a place", "the finder taken apart, station by station", <Barcode vector={john} className="size-full" />)}
      {card(
        "zipf",
        "Zipf's law",
        "how words are spent",
        z ? (
          <InkCanvas
            className="size-full"
            dot={2}
            deps={[z]}
            ink={(w, h) => {
              const g = new Float32Array(w * h);
              const lx = Math.log(z.ranks.length);
              const ly = Math.log(z.ranks[0]);
              z.ranks.forEach((c, r) => {
                const xx = Math.floor((Math.log(r + 1) / lx) * (w - 1));
                const y = Math.floor((1 - Math.log(c) / ly) * (h - 1));
                for (let d = 0; d < 2; d++) if (y + d < h) g[(y + d) * w + xx] = 1;
              });
              return g;
            }}
          />
        ) : (
          quiet
        ),
      )}
      {card(
        "codes",
        "Bible codes",
        "chance, counted honestly",
        <div className="grid size-full grid-cols-[repeat(18,minmax(0,1fr))] content-center font-mono text-[0.6rem] leading-tight text-muted-foreground">
          {[...letters].map((c, i) => (
            <span key={i} className={cn("text-center", i % 19 === 4 && i < 120 && "text-brand")}>
              {c}
            </span>
          ))}
        </div>,
      )}
      {card(
        "retrieval",
        "Retrieval",
        "how each finder reaches a verse",
        <div className="flex size-full flex-col justify-center gap-1.5">
          {[0.95, 0.8, 0.62, 0.45, 0.3].map((o, n) => (
            <span key={n} className="h-2 rounded-full bg-foreground" style={{ opacity: o, width: `${90 - n * 12}%` }} />
          ))}
        </div>,
      )}
    </div>
  );
}
