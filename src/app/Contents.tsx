// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The sidebar as a book's contents (comparative versioning, the Lab's lessons
// round, 3B): four parts under rubric numerals, each page in Garamond with a
// gloss shown on hover, no icons. The Lab and Settings are tools, so they
// stand apart in a row after the parts; the ornament and vignette below
// (SidebarArt.tsx) measure from that row. Folded or in a narrow window the
// sidebar is the kit's icon rail instead (App.tsx), as a contents list
// cannot fold to icons.

import { cn, Icon, type IconName } from "@nexis/design";
import type { Page } from "@/store/study";

interface Entry {
  id: Page;
  label: string;
  gloss: string;
}

const PARTS: { numeral: string; name: string; pages: Entry[] }[] = [
  {
    numeral: "I",
    name: "The Word",
    pages: [
      { id: "home", label: "Home", gloss: "the day's plate" },
      { id: "read", label: "Read", gloss: "the text" },
      { id: "search", label: "Search", gloss: "by word or meaning" },
    ],
  },
  {
    numeral: "II",
    name: "The day",
    pages: [
      { id: "daily", label: "Daily", gloss: "the Office, plans" },
      { id: "notebooks", label: "Notebooks", gloss: "your studies" },
    ],
  },
  {
    numeral: "III",
    name: "Study",
    pages: [
      { id: "topics", label: "Topics", gloss: "themes and links" },
      { id: "atlas", label: "Atlas", gloss: "places, people" },
    ],
  },
  {
    numeral: "IV",
    name: "Shelves",
    pages: [
      { id: "gallery", label: "Gallery", gloss: "paintings, plates" },
      { id: "library", label: "Library", gloss: "the churches' books" },
      { id: "cabinet", label: "Sub Rosa", gloss: "under the rose" },
    ],
  },
];

const TOOLS: { id: Page; label: string; icon: IconName }[] = [
  { id: "lab", label: "Lab", icon: "brain" },
  { id: "settings", label: "Settings", icon: "settings" },
];

/** `shown`: whether a page is in the sidebar now (the Lab and Sub Rosa follow settings). */
export function Contents({ value, onChange, shown, label }: { value: Page; onChange: (p: Page) => void; shown: (p: Page) => boolean; label: string }) {
  const tools = TOOLS.filter((t) => shown(t.id));
  return (
    <nav data-slot="sidebar-nav" aria-label={label} className="flex h-full w-56 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-2 pb-2 pt-3">
        {PARTS.map((part) => {
          const pages = part.pages.filter((p) => shown(p.id));
          if (!pages.length) return null;
          return (
            <div key={part.numeral}>
              <p aria-hidden className="flex items-baseline gap-1.5 px-2.5 pb-0.5">
                <span className="w-5 font-garamond text-sm text-brand">{part.numeral}</span>
                <span className="font-garamond text-micro uppercase tracking-[0.18em] text-muted-foreground">{part.name}</span>
              </p>
              {pages.map((p) => {
                const on = p.id === value;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-current={on ? "page" : undefined}
                    aria-describedby={`contents-gloss-${p.id}`}
                    onClick={() => onChange(p.id)}
                    className={cn(
                      "group flex h-8 w-full items-baseline gap-1.5 rounded-[10px] px-2.5 pt-1 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40",
                      on ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                    )}
                  >
                    <span className="w-5 shrink-0" />
                    <span className="font-garamond text-lg leading-6">{p.label}</span>
                    {/* Kept out of the name ("Home", not "Home the day's plate"), read as its description. */}
                    <span id={`contents-gloss-${p.id}`} aria-hidden className="min-w-0 truncate font-garamond text-sm italic text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      {p.gloss}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
        {tools.length > 0 && (
          <div className="flex gap-1 border-t border-sidebar-border pt-2">
            {tools.map((t) => {
              const on = t.id === value;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => onChange(t.id)}
                  className={cn(
                    "flex h-8 items-center gap-2 rounded-[10px] px-2.5 font-garamond text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40",
                    on ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                  )}
                >
                  <Icon name={t.icon} size="sm" active={on} /> {t.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}
