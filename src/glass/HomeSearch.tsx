// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Home's search over the hero (docs/GLASS-PLAN.md, step 3), in two versions
// for comparison (src/compare). Both show how the query reads as it is typed,
// the four ways (exact words, a theme, a story or person, a question), each
// with its dithered sigil; the one it reads as is chosen, its sigil formed as
// far as the reading is sure (never a number).
//
// A, SearchField: the parts float apart on the picture. A glass field with the
// go button inside it, and under it the four readings as glass chips.
//
// B, SearchPane: one heavier pane of glass holding all of it, as the solid
// card does today, the readings set inside it under a hairline.

import { useState } from "react";
import { cn, GlassBadge, GlassChip, GlassField, GlassToolbarButton, LiquidGlass } from "@nexis/design";
import { Seek } from "@/app/Seek";
import { Sigil } from "@/art/Sigil";
import { INTENTS } from "@/features/search/JevReading";

export interface SearchProps {
  /** Which way the query reads, and how sure: [intent id, 0..1]. */
  reading?: [string, number];
  /** Show the four readings at all (only while Jev is on). Default true. */
  readings?: boolean;
  translation?: string;
  onSearch: (q: string) => void;
  /** The query, when the page holds it (it reads it as it is typed). */
  value?: string;
  onValueChange?: (q: string) => void;
  /** More glass chips after the readings: the translation, where you were. */
  children?: React.ReactNode;
}

function useQuery(onSearch: (q: string) => void, value?: string, onValueChange?: (q: string) => void) {
  const [own, setOwn] = useState("");
  const q = value ?? own;
  const setQ = (v: string) => (onValueChange ? onValueChange(v) : setOwn(v));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) onSearch(q.trim());
  };
  return { q, setQ, submit };
}

export function SearchField({ reading, readings = true, translation, onSearch, value, onValueChange, children }: SearchProps) {
  const { q, setQ, submit } = useQuery(onSearch, value, onValueChange);
  return (
    <form onSubmit={submit} className="flex w-full max-w-xl flex-col items-center gap-3">
      {/* Rounded as the field is, so the haze laid over it (rounded-[inherit]) stays inside its pill. */}
      <div className="relative w-full rounded-full">
      <GlassField
        icon="search"
        aria-label="Search the Scriptures"
        placeholder="Search the Scriptures, or type a reference"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        // home-search (styles.css): a paper ground under the glass, so the field
        // stands out from the dithered picture it sits on, glass on or off.
        className="home-search h-12 w-full text-base"
        end={<GlassToolbarButton type="submit" icon="arrow-right" aria-label="Search" className="-mr-2 h-9 min-w-9" disabled={!q.trim()} />}
      />
        <Seek kind="haze" over />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {readings &&
          INTENTS.map(([id, label, sigil]) => {
            const on = reading?.[0] === id;
            // A reading, not a control: it shows how the query is taken.
            return (
              <GlassChip key={id} selected={on} tabIndex={-1} aria-pressed={undefined} className="pointer-events-none gap-1.5">
                <Sigil name={sigil} size={16} level={on ? reading![1] : 0.35} />
                {label}
              </GlassChip>
            );
          })}
        {translation && <GlassBadge>{translation}</GlassBadge>}
        {children}
      </div>
    </form>
  );
}

export function SearchPane({ reading, translation, onSearch, value, onValueChange }: SearchProps) {
  const { q, setQ, submit } = useQuery(onSearch, value, onValueChange);
  return (
    <form onSubmit={submit} className="w-full max-w-xl">
      <LiquidGlass variant="regular" className="flex flex-col gap-2 rounded-2xl p-3">
        <div className="flex items-center gap-2 px-1">
          <span aria-hidden className="text-foreground/70">
            <Sigil name="book" size={18} level={1} />
          </span>
          <input
            aria-label="Search the Scriptures"
            placeholder="Search the Scriptures, or type a reference"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-lg outline-none placeholder:text-foreground/55"
          />
          <GlassToolbarButton type="submit" icon="arrow-right" aria-label="Search" disabled={!q.trim()} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-(--glass-edge) px-1 pt-2 text-ui">
          {INTENTS.map(([id, label, sigil]) => {
            const on = reading?.[0] === id;
            return (
              <span key={id} className={cn("flex items-center gap-1.5", on ? "text-foreground" : "text-foreground/60")}>
                <Sigil name={sigil} size={14} level={on ? reading![1] : 0.35} />
                {label}
              </span>
            );
          })}
          <span className="ml-auto text-foreground/70">{translation}</span>
        </div>
      </LiquidGlass>
    </form>
  );
}
