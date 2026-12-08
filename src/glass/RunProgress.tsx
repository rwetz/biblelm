// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A training run in progress, shown on the Lab's front page over the plate
// (docs/GLASS-PLAN.md, step 7). The machine shows no scores or timings: only
// how far through the run it is, in words and as a bar. Two versions for
// comparison (src/compare).
//
// A, RunCard: a small regular glass pane, what is being learned, the epoch in
// words, a glass progress bar, and a way to its room.
//
// B, RunPill: one glass pill, a thin bar along its foot; the least on the
// picture, the most glanceable.

import { GlassBadge, GlassButton, GlassProgress, LiquidGlass } from "@nexis/design";

export interface RunProps {
  /** What it learns from: "the King James Version". */
  text: string;
  epoch: number;
  epochs: number;
  /** Through the current epoch, 0..100; leave out while it is starting. */
  percent?: number;
  onOpen: () => void;
}

const overall = ({ epoch, epochs, percent }: RunProps) => (percent === undefined ? undefined : Math.round(((epoch - 1 + percent / 100) / epochs) * 100));

export function RunCard(p: RunProps) {
  return (
    <LiquidGlass variant="regular" className="flex w-80 flex-col gap-2 rounded-2xl p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-garamond text-lg leading-tight">Learning to write {p.text}</p>
      </div>
      <p className="font-garamond text-sm italic text-foreground/75">
        Pass {p.epoch} of {p.epochs} through the text
      </p>
      <GlassProgress value={overall(p)} label="Training" />
      <GlassButton size="sm" icon="arrow-right" onClick={p.onOpen} className="self-end">
        Training room
      </GlassButton>
    </LiquidGlass>
  );
}

export function RunPill(p: RunProps) {
  return (
    <button type="button" onClick={p.onOpen} className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <LiquidGlass className="flex flex-col gap-1.5 rounded-full px-4 pb-2 pt-2">
        <span className="flex items-center gap-2 text-ui">
          <GlassBadge variant="primary">Training</GlassBadge>
          <span className="font-garamond">
            pass {p.epoch} of {p.epochs}
          </span>
        </span>
        <GlassProgress value={overall(p)} label="Training" className="h-1" />
      </LiquidGlass>
    </button>
  );
}
