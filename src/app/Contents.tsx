// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A page's parts as a short column of a book's contents, for setting over a
// picture's margin: numeral, name and a small dithered mark on each line, the
// gist on hover. The open one is inked like Sections' (numeral in the accent,
// mark fully resolved, drifting dots under it). Sizes are in rem, so it
// follows the interface size.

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
  return (
    <nav aria-label={label} className={cn("grid w-max gap-0.5", className)}>
      {sections.map((s, i) => {
        const on = s.id === value;
        return (
          <button
            key={s.id}
            type="button"
            title={s.gist}
            aria-current={on ? "page" : undefined}
            onClick={() => onChange(s.id)}
            className={cn("group relative grid grid-cols-[2.25rem_1fr_auto] items-center gap-2 rounded-lg px-3 py-1 text-left transition-colors hover:bg-muted/60", on && "bg-muted/60")}
          >
            <span className={cn("text-right font-garamond text-lg leading-none", on ? "text-brand" : "text-muted-foreground group-hover:text-foreground")}>{ROMAN[i] ?? i + 1}</span>
            <span className={cn("font-garamond text-lg leading-none", on ? "text-foreground" : "text-foreground/80")}>{s.name}</span>
            <Ornament name={s.mark} reveal={false} level={on ? 1 : 0.7} className="ml-3 h-5" />
            {on && <span aria-hidden className="palette-seek is-seeking absolute inset-x-3 bottom-0 h-0.5" />}
          </button>
        );
      })}
    </nav>
  );
}
