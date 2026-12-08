// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A page's parts as a short column of a book's contents, for setting in a
// picture's margin: a hairline rule down the left, and on each line a numeral,
// the name and a small dithered mark. The open part is marked on the rule in
// the accent, its numeral inked, and its gist set under it in italic, the way
// a contents page glosses a chapter. Up and down arrows move between parts.
// Sizes are in rem, so it follows the interface size. Sections.tsx is the
// row form.

import { useRef } from "react";
import { cn } from "@nexis/design";
import { Ornament } from "@/art/Art";
import { ROMAN, type Section } from "./Sections";

export function Contents<Id extends string>({
  sections,
  value,
  onChange,
  label,
  className,
}: {
  sections: readonly Section<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Accessible name of the navigation. */
  label: string;
  className?: string;
}) {
  const nav = useRef<HTMLElement>(null);
  const step = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    nav.current?.querySelectorAll("button")[(i + d + sections.length) % sections.length]?.focus();
  };
  return (
    <nav ref={nav} aria-label={label} className={cn("grid w-max border-l border-border", className)}>
      {sections.map((s, i) => {
        const on = s.id === value;
        return (
          <button
            key={s.id}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => onChange(s.id)}
            onKeyDown={(e) => step(e, i)}
            className="group relative grid grid-cols-[1.75rem_minmax(0,1fr)_1.5rem] items-baseline gap-x-3 py-1.5 pl-4 pr-1 text-left outline-none focus-visible:bg-muted/50"
          >
            {/* The mark on the rule: the accent for the open part, a ghost of it on hover. */}
            <span aria-hidden className={cn("absolute -left-px inset-y-1.5 w-0.5 rounded-full transition-colors", on ? "bg-brand" : "bg-transparent group-hover:bg-foreground/30")} />
            <span className={cn("text-right font-garamond text-sm tracking-wide transition-colors", on ? "text-brand" : "text-muted-foreground/80 group-hover:text-muted-foreground")}>{ROMAN[i] ?? i + 1}</span>
            <span className={cn("font-garamond text-xl leading-tight transition-colors", on ? "text-foreground" : "text-foreground/65 group-hover:text-foreground")}>{s.name}</span>
            <Ornament name={s.mark} reveal={false} level={on ? 1 : 0.55} className="h-5 self-center justify-self-center" />
            {/* The gloss opens under the open part only. */}
            <span className={cn("col-start-2 col-span-2 grid transition-[grid-template-rows] duration-300", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
              <span className="overflow-hidden font-garamond text-sm italic leading-snug text-muted-foreground">{s.gist}</span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
