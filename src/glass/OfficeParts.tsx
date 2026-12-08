// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The day's Office over the day's painting (docs/GLASS-PLAN.md, "maybe"): the
// psalms and lessons appointed, each a way into Read. Two versions for
// comparison (src/compare).
//
// A, OfficeAccordion: the kit's glass accordion, one part open at a time,
// its passages and a button to read them; compact over the picture.
//
// B, OfficeList: every part at once on one regular glass pane, a line each,
// the whole day readable at a glance.

import { GlassAccordion, GlassButton, LiquidGlass } from "@nexis/design";

export interface OfficePart {
  id: string;
  /** "Psalms", "The first lesson". */
  name: string;
  /** As read: "Psalm 25". */
  passages: string[];
}

export function OfficeAccordion({ parts, onRead }: { parts: readonly OfficePart[]; onRead: (passage: string) => void }) {
  return (
    <GlassAccordion
      className="w-80"
      defaultOpen={parts[0]?.id}
      items={parts.map((p) => ({
        id: p.id,
        title: <span className="font-garamond text-lg">{p.name}</span>,
        content: (
          <div className="flex flex-wrap gap-2">
            {p.passages.map((ref) => (
              <GlassButton key={ref} size="sm" icon="arrow-right" onClick={() => onRead(ref)}>
                {ref}
              </GlassButton>
            ))}
          </div>
        ),
      }))}
    />
  );
}

export function OfficeList({ parts, onRead }: { parts: readonly OfficePart[]; onRead: (passage: string) => void }) {
  return (
    <LiquidGlass variant="regular" className="w-80 rounded-2xl p-2">
      <ul className="divide-y divide-(--glass-edge)">
        {parts.map((p) => (
          <li key={p.id} className="flex items-baseline justify-between gap-3 px-2 py-2">
            <span className="font-garamond text-sm italic text-foreground/75">{p.name}</span>
            <span className="flex flex-wrap justify-end gap-x-3">
              {p.passages.map((ref) => (
                <button key={ref} type="button" onClick={() => onRead(ref)} className="font-garamond text-lg underline-offset-4 hover:underline">
                  {ref}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </LiquidGlass>
  );
}
