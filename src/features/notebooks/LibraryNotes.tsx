// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A notebook's notes, highlights and bookmarks on the Library's works, under
// its notes on Scripture: each names its place and opens the work there, with
// the paragraph picked. Notes are edited in place, as Scripture notes are.

import { useMemo } from "react";
import { Button, Icon, SectionLabel } from "@nexis/design";
import { sendToPage } from "@/lib/pageEvents";
import { placed, useNotebooks, type WorkAnchor } from "@/store/notebooks";
import { useStudy } from "@/store/study";
import { NoteBody } from "./NoteBody";

/** Open a work at a marked place (LibraryView takes "biblelm:work-open"). */
export function openWorkAt(at: WorkAnchor) {
  useStudy.getState().go("library");
  sendToPage("biblelm:work-open", { work: at.work, part: at.part, section: at.section, para: at.para });
}

const byPlace = (a: { at: WorkAnchor }, b: { at: WorkAnchor }) => a.at.label.localeCompare(b.at.label) || a.at.section - b.at.section || a.at.para - b.at.para;

export function LibraryNotes({ notebook, filter = "" }: { notebook: string; filter?: string }) {
  const { workNotes, workMarks, updateWorkNote, deleteWorkNote } = useNotebooks();
  const q = filter.toLowerCase();
  const notes = useMemo(
    () => workNotes.filter((n) => n.notebook === notebook && placed(n) && (!q || n.body.toLowerCase().includes(q) || n.at.label.toLowerCase().includes(q))).sort(byPlace),
    [workNotes, notebook, q],
  );
  const marks = useMemo(() => workMarks.filter((m) => m.notebook === notebook && placed(m)).sort(byPlace), [workMarks, notebook]);
  const bookmarks = marks.filter((m) => m.kind === "bookmark");
  const highlights = marks.filter((m) => m.kind === "highlight");
  if (!notes.length && !marks.length) return null;
  return (
    <section className="mt-10">
      <SectionLabel>In the Library</SectionLabel>
      <div className="mt-3 space-y-3">
        {notes.map((n) => (
          <article key={n.id} className="group rounded-xl bg-card p-4 ring-1 ring-foreground/6">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => openWorkAt(n.at)} className="min-w-0 text-left font-garamond text-lg text-brand hover:underline">
                {n.at.label}
              </button>
              <span className="flex-1" />
              <span className="text-caption text-muted-foreground">{new Date(n.updated).toLocaleDateString()}</span>
              <Button variant="ghost" size="icon-xs" aria-label="Delete note" className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => deleteWorkNote(n.id)}>
                <Icon name="delete" size="xs" />
              </Button>
            </div>
            <p className="mt-1 border-l-2 border-border pl-3 font-garamond text-sm italic text-muted-foreground">{n.at.quote}...</p>
            <NoteBody
              value={n.body}
              onChange={(body) => updateWorkNote(n.id, { body })}
              className="mt-2 min-h-12 font-garamond text-base leading-7"
              editClassName="mt-2 min-h-20 resize-y border-none bg-transparent p-0 font-garamond text-base leading-7 shadow-none focus-visible:ring-0"
            />
          </article>
        ))}
      </div>
      {[
        { title: `${bookmarks.length} ${bookmarks.length === 1 ? "bookmark" : "bookmarks"}`, items: bookmarks, icon: "bookmark-add" as const },
        { title: `${highlights.length} highlighted ${highlights.length === 1 ? "passage" : "passages"}`, items: highlights, icon: "format-highlight" as const },
      ]
        .filter((g) => g.items.length)
        .map((g) => (
          <div key={g.icon} className="mt-6">
            <SectionLabel>{g.title}</SectionLabel>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {g.items.map((m) => (
                <button key={m.id} type="button" title={m.kind === "highlight" ? `${m.at.quote}...` : undefined} onClick={() => openWorkAt(m.at)} className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs hover:bg-accent">
                  <Icon name={g.icon} size="xs" className="text-muted-foreground" />
                  {m.at.label}
                </button>
              ))}
            </div>
          </div>
        ))}
    </section>
  );
}
