// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The reading text's size, in the Read page's glass toolbar
// (docs/GLASS-PLAN.md, step 5), in two versions for comparison (src/compare).
//
// A, SizeStepper: smaller and larger a step at a time, the size named between
// them, and the kit's glass HUD over the page while it changes, so you see
// the level without looking away from the text.
//
// B, SizeSlider: a glass slider between a small and a large letter, the whole
// range at once; its thumb swells into a lens while held.

import { useEffect, useRef, useState } from "react";
import { GlassHud, GlassSlider, GlassStepper, LiquidGlass } from "@nexis/design";

export const SIZES = { min: 14, max: 28 };

export interface SizeProps {
  value: number;
  onChange: (px: number) => void;
}

/** Shown for a moment after each change. */
export function useHudShown(value: number, ms = 1200) {
  const [shown, setShown] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setShown(true);
    const t = setTimeout(() => setShown(false), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return shown;
}

const percent = (px: number) => Math.round(((px - SIZES.min) / (SIZES.max - SIZES.min)) * 100);

export function SizeStepper({ value, onChange, hudClassName }: SizeProps & { hudClassName?: string }) {
  const shown = useHudShown(value);
  return (
    <>
      <GlassStepper label="Text size" value={value} onValueChange={onChange} min={SIZES.min} max={SIZES.max} format={(n) => `${n} px`} />
      <GlassHud visible={shown} icon="text" value={percent(value)} label="Text size" className={hudClassName} />
    </>
  );
}

export function SizeSlider({ value, onChange }: SizeProps) {
  return (
    <LiquidGlass className="flex w-72 items-center gap-3 rounded-full px-4 py-1">
      <span aria-hidden className="font-garamond text-sm">A</span>
      <GlassSlider label="Text size" min={SIZES.min} max={SIZES.max} step={1} value={[value]} onValueChange={([v]) => v !== undefined && onChange(v)} />
      <span aria-hidden className="font-garamond text-2xl">A</span>
    </LiquidGlass>
  );
}
