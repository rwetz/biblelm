// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Settings' scheme picker: every scheme as a small window in its own colours
// (the sidebar, the page, a line of ink, the muted ink, the accent), by day
// on one row and by night on the next, so each theme's pair stands in a column.

import { cn } from "@nexis/design";
import { type Scheme, SCHEMES, type SchemeDef, swatch } from "@/app/scheme";

function Swatch({ s, on, onPick }: { s: SchemeDef; on: boolean; onPick: () => void }) {
  const c = swatch(s);
  return (
    <button
      type="button"
      aria-pressed={on}
      title={s.blurb}
      onClick={onPick}
      className={cn("group flex flex-col gap-1.5 rounded-xl p-1.5 text-left outline-none ring-1 transition-shadow focus-visible:ring-2 focus-visible:ring-ring", on ? "ring-2 ring-brand" : "ring-transparent hover:ring-border")}
    >
      <span aria-hidden className="flex h-14 overflow-hidden rounded-lg" style={{ background: c.paper, boxShadow: `inset 0 0 0 1px ${c.border}` }}>
        <span className="flex w-1/4 flex-col items-center gap-1 pt-2" style={{ background: c.side }}>
          <span className="size-1.5 rounded-full" style={{ background: c.accent }} />
          <span className="h-0.5 w-3/5 rounded-full opacity-50" style={{ background: c.ink }} />
          <span className="h-0.5 w-3/5 rounded-full opacity-50" style={{ background: c.ink }} />
        </span>
        <span className="flex flex-1 flex-col gap-1 p-2">
          <span className="h-1.5 w-3/4 rounded-full" style={{ background: c.ink }} />
          <span className="h-1 w-full rounded-full" style={{ background: c.muted }} />
          <span className="h-1 w-5/6 rounded-full" style={{ background: c.muted }} />
          <span className="mt-auto h-2 w-1/3 rounded-sm" style={{ background: c.accent }} />
        </span>
      </span>
      <span className={cn("truncate px-0.5 font-garamond text-[0.9375rem] leading-none", on ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>{s.label}</span>
    </button>
  );
}

export function SchemePicker({ value, onChange }: { value: Scheme; onChange: (s: Scheme) => void }) {
  return (
    <div role="group" aria-label="Scheme" className="@container flex flex-col gap-3 pb-4">
      {(["light", "dark"] as const).map((mode) => (
        <div key={mode}>
          <p className="small-head mb-1.5 text-muted-foreground">{mode === "light" ? "By day" : "By night"}</p>
          <div className="grid grid-cols-4 gap-1.5 @2xl:grid-cols-8">
            {SCHEMES.filter((s) => s.mode === mode).map((s) => (
              <Swatch key={s.id} s={s} on={s.id === value} onPick={() => onChange(s.id)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
