// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Look's furniture over a painting shown whole (docs/GLASS-PLAN.md, step 2),
// in two versions for comparison (src/compare):
//
// A, LookCapsule: everything gathered at the foot. The caption on a regular
// glass pane at the left; at the centre the place in the set as page dots
// over one glass toolbar (previous, open the passage, next, close). The
// picture's middle and edges are left clear.
//
// B, LookEdges: each control where the hand expects it. Previous and next at
// the edges, halfway down; close at the top right; the caption and the open
// button at the foot; the dots under them.

import { GlassBadge, GlassButton, GlassPageControl, GlassToolbar, GlassToolbarButton, GlassToolbarSeparator, LiquidGlass } from "@nexis/design";

export interface LookChromeProps {
  title: string;
  /** Who made it, and when: "Rembrandt, 1635". */
  byline: string;
  /** The passage it shows, as read: "Genesis 22". */
  passage?: string;
  index: number;
  count: number;
  onIndex: (i: number) => void;
  onOpenPassage?: () => void;
  onClose: () => void;
}

/** Past this many, dots stop being countable: the place is told in words. */
const DOTS = 12;

function Place({ index, count, onIndex }: Pick<LookChromeProps, "index" | "count" | "onIndex">) {
  return count <= DOTS ? (
    <GlassPageControl count={count} value={index} onValueChange={onIndex} label="Paintings" />
  ) : (
    <GlassBadge className="tabular-nums">
      {index + 1} of {count}
    </GlassBadge>
  );
}

function Caption({ title, byline, passage }: Pick<LookChromeProps, "title" | "byline" | "passage">) {
  return (
    <>
      <p className="font-garamond text-xl leading-tight">{title}</p>
      <p className="font-garamond text-sm italic text-foreground/75">
        {byline}
        {passage && <> · {passage}</>}
      </p>
    </>
  );
}

export function LookCapsule(p: LookChromeProps) {
  const step = (d: number) => p.onIndex((p.index + d + p.count) % p.count);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-end justify-between gap-4 p-5">
      <LiquidGlass variant="regular" className="pointer-events-auto max-w-[22rem] rounded-2xl px-4 py-3">
        <Caption {...p} />
      </LiquidGlass>
      <div className="pointer-events-auto absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3">
        <Place {...p} />
        <GlassToolbar aria-label="Look">
          <GlassToolbarButton icon="chevron-left" aria-label="Previous" onClick={() => step(-1)} />
          {p.onOpenPassage && (
            <GlassToolbarButton icon="arrow-right" onClick={p.onOpenPassage}>
              Open the passage
            </GlassToolbarButton>
          )}
          <GlassToolbarButton icon="chevron-right" aria-label="Next" onClick={() => step(1)} />
          <GlassToolbarSeparator />
          <GlassToolbarButton icon="close" aria-label="Close" onClick={p.onClose} />
        </GlassToolbar>
      </div>
    </div>
  );
}

export function LookEdges(p: LookChromeProps) {
  const step = (d: number) => p.onIndex((p.index + d + p.count) % p.count);
  return (
    <div className="pointer-events-none absolute inset-0">
      <GlassButton size="lg" icon="close" aria-label="Close" onClick={p.onClose} className="pointer-events-auto absolute right-4 top-4" />
      <GlassButton size="lg" icon="chevron-left" aria-label="Previous" onClick={() => step(-1)} className="pointer-events-auto absolute left-4 top-1/2 -translate-y-1/2" />
      <GlassButton size="lg" icon="chevron-right" aria-label="Next" onClick={() => step(1)} className="pointer-events-auto absolute right-4 top-1/2 -translate-y-1/2" />
      <div className="pointer-events-auto absolute inset-x-0 bottom-4 flex flex-col items-center gap-3">
        <LiquidGlass variant="regular" className="flex items-center gap-4 rounded-full py-2 pl-5 pr-2">
          <div className="min-w-0">
            <Caption {...p} />
          </div>
          {p.onOpenPassage && (
            <GlassButton variant="primary" icon="arrow-right" onClick={p.onOpenPassage}>
              Open
            </GlassButton>
          )}
        </LiquidGlass>
        <Place {...p} />
      </div>
    </div>
  );
}
