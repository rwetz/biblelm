// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// One pane of textured glass as decoration over a plate (docs/GLASS-PLAN.md,
// step 7): never under text, one to a screen. Two versions for comparison
// (src/compare), both a tall window set in the plate's side.
//
// A, LeadedWindow: the kit's glass block, pillowed squares in a lead grid,
// the nearest thing it has to a church window's leaded panes.
//
// B, ReededWindow: reeded glass, upright ribs, each showing a squeezed slice
// of the plate behind; more modern, more motion as the picture turns.

import { cn, GlassBlock, ReededGlass } from "@nexis/design";

export function LeadedWindow({ className }: { className?: string }) {
  return <GlassBlock pitch={44} className={cn("rounded-t-[999px] rounded-b-xl", className)} />;
}

export function ReededWindow({ className }: { className?: string }) {
  return <ReededGlass pitch={14} className={cn("rounded-t-[999px] rounded-b-xl", className)} />;
}
