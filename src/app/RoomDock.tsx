// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A page's parts as a glass dock: the kit's GlassDock (a shelf of launchers
// that swell toward the pointer), in BibleLM's hand. Each tile carries the
// part's dithered mark rather than an icon; the open part's mark is lit,
// inked in the accent with a glow of it and fully resolved, the others' marks
// quieter (the tiles all alike); and the dock stands upright in a
// picture's margin or lies along the foot of a column. Hovering a tile
// names it on a glass label, its gist in italic under the name.
//
// Why not GlassDock itself: it takes stock icons only, has no "you are here"
// and lies flat only. Logged for the kit in nexis-design docs/APP-FINDINGS.md;
// when it grows those, this becomes a thin wrapper.
//
// The mark is dithered once at the tile's resting size and scaled up as the
// tile swells, so a swell never redraws it and its dots grow chunkier, as
// a woodcut's would under a lens.

import { useRef, useState } from "react";
import { cn, glassClasses, useLiquidGlass } from "@nexis/design";
import { Ornament } from "@/art/Art";
import { useStudy } from "@/store/study";
import { useStill } from "@/lib/power";
import { ROMAN, type Section } from "./Sections";

const SIZE = 48; // px, at rest
const GROW = 20; // px more, under the pointer
const REACH = 110; // px within which a tile swells

export function RoomDock<Id extends string>({
  sections,
  value,
  onChange,
  label,
  vertical = false,
  className,
}: {
  sections: readonly Section<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Accessible name of the navigation. */
  label: string;
  /** Upright, for a margin; otherwise it lies along a row. */
  vertical?: boolean;
  className?: string;
}) {
  const own = useRef<HTMLElement>(null);
  const slots = useRef(new Map<Id, HTMLButtonElement>());
  const [at, setAt] = useState<number | null>(null);
  const [named, setNamed] = useState<Id | null>(null);
  const still = useStill(); // reduced motion, or saving battery
  const marks = useStudy((s) => s.illustrations !== "off" && s.ornaments);
  useLiquidGlass(own);

  const grow = (id: Id) => {
    const slot = slots.current.get(id);
    if (at === null || still || !slot) return 0;
    const box = slot.getBoundingClientRect();
    const d = Math.abs((vertical ? box.top + box.height / 2 : box.left + box.width / 2) - at);
    return Math.max(0, Math.cos(Math.min(1, d / REACH) * (Math.PI / 2)));
  };

  const step = (e: React.KeyboardEvent, i: number) => {
    const back = vertical ? "ArrowUp" : "ArrowLeft";
    const on = vertical ? "ArrowDown" : "ArrowRight";
    const d = e.key === on ? 1 : e.key === back ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    own.current?.querySelectorAll("button")[(i + d + sections.length) % sections.length]?.focus();
  };

  return (
    <nav
      ref={own}
      aria-label={label}
      data-slot="room-dock"
      className={cn(
        glassClasses("default"),
        // Concentric with the tiles: a tile's corner (30% of 48px, about 14px) plus the 8px padding.
        "inline-flex gap-2 rounded-[22px] p-2",
        vertical ? "flex-col items-center" : "items-end",
        className,
      )}
      onPointerMove={(e) => e.pointerType === "mouse" && setAt(vertical ? e.clientY : e.clientX)}
      onPointerLeave={() => {
        setAt(null);
        setNamed(null);
      }}
    >
      {sections.map((s, i) => {
        const on = s.id === value;
        const size = SIZE + GROW * grow(s.id);
        return (
          <button
            key={s.id}
            ref={(el) => {
              if (el) slots.current.set(s.id, el);
              else slots.current.delete(s.id);
            }}
            type="button"
            aria-label={s.name}
            aria-current={on ? "page" : undefined}
            // Chosen, the room opens under the pointer: put the label away so it does not sit over the page.
            onClick={() => {
              setNamed(null);
              onChange(s.id);
            }}
            onKeyDown={(e) => step(e, i)}
            onPointerMove={() => named !== s.id && setNamed(s.id)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && setNamed(s.id)}
            onBlur={() => setNamed(null)}
            className="group/dock relative grid place-items-center outline-none"
          >
            {named === s.id && (
              <span
                className={cn(
                  "pointer-events-none absolute z-10 grid w-max max-w-[16rem] gap-0.5 rounded-2xl bg-(--glass-active) px-3 py-1.5 text-left shadow-[inset_0_0_0_0.5px_var(--glass-edge)] backdrop-blur-lg animate-in fade-in-0 duration-150",
                  vertical ? "right-full top-1/2 mr-4 -translate-y-1/2 slide-in-from-right-1" : "bottom-full left-1/2 mb-3 -translate-x-1/2 slide-in-from-bottom-1",
                )}
              >
                <span className="font-garamond text-lg leading-tight">
                  <span className="mr-2 text-sm tracking-wide text-muted-foreground">{ROMAN[i] ?? i + 1}</span>
                  {s.name}
                </span>
                <span className="font-garamond text-sm italic leading-snug text-muted-foreground">{s.gist}</span>
              </span>
            )}
            <span
              className={cn(
                "grid place-items-center overflow-hidden rounded-[30%] transition-colors group-focus-visible/dock:ring-2 group-focus-visible/dock:ring-foreground/40",
                "bg-(--glass-selection) shadow-[inset_0_0_0_0.5px_var(--glass-edge)]",
                at === null && "transition-[width,height] duration-200 ease-(--ease-enter)",
              )}
              style={{ width: size, height: size }}
            >
              {marks ? (
                <span className="grid place-items-center transition-transform duration-75" style={{ transform: `scale(${size / SIZE})` }}>
                  {/* Keyed by whether it is open: a dithered mark is inked once, when drawn, so a mark whose colour changes is drawn again. */}
                  <Ornament key={on ? "open" : "shut"} name={s.mark} reveal={false} level={on ? 1 : 0.6} className={cn("h-7 [&_canvas]:[image-rendering:pixelated]", // You are here: the mark itself lit, inked in the accent with a glow of it; the tile stays as the others.
                    on ? "text-brand [filter:drop-shadow(0_0_5px_color-mix(in_oklab,var(--brand)_70%,transparent))]" : "opacity-70 transition-opacity group-hover/dock:opacity-100")} />
                </span>
              ) : (
                <span className={cn("font-garamond tracking-wide", on ? "text-brand" : "text-muted-foreground")} style={{ fontSize: size * 0.34 }}>
                  {ROMAN[i] ?? i + 1}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
