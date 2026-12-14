// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Settings, The printed page: the three choices in how Read is set as a
// printed Bible, each shown as both of its looks side by side, in small, with
// the reader's own text, translation and face, so the choice is made by eye.

import { Fragment, useEffect, useState } from "react";
import { cn } from "@nexis/design";
import { bookCross } from "@/art/SidebarArt";
import { VerseText } from "@/features/read/ReadView";
import { Finis, Manicule, RefsEntry, Taper, TaperMark, useChapterRefs } from "@/features/read/Printed";
import { loadTranslation, type Verse } from "@/lib/bible";
import { bookName } from "@/lib/canon";
import { useStudy } from "@/store/study";
import { Group, Row } from "./SettingsView";

/** A chapter in the reader's translation, KJV if it lacks the book. */
function useVerses(book: string, chapter: number): Verse[] {
  const translation = useStudy((s) => s.translation);
  const [vs, setVs] = useState<Verse[]>([]);
  useEffect(() => {
    let live = true;
    loadTranslation(translation)
      .then((t) => (t.hasBook(book) ? t : loadTranslation("kjv")))
      .then((t) => live && setVs(t.chapter(book, chapter)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [translation, book, chapter]);
  return vs;
}

/** One look of a choice: a small page in the reader's face, ringed when chosen. */
function Look({ on, label, onPick, children }: { on: boolean; label: string; onPick: () => void; children: React.ReactNode }) {
  const face = useStudy((s) => s.face);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn("group flex min-w-0 flex-col gap-2 rounded-xl p-2 text-left outline-none ring-1 transition-shadow focus-visible:ring-2 focus-visible:ring-ring", on ? "ring-2 ring-brand" : "ring-border/60 hover:ring-border")}
    >
      <span aria-hidden className="block h-48 overflow-hidden rounded-lg bg-background px-4 py-3 ring-1 ring-border/50" data-reading-face={face} style={{ ["--scripture-size" as string]: "0.75rem" }}>
        {children}
      </span>
      <span className={cn("px-0.5 font-garamond text-[0.9375rem] leading-none", on ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>{label}</span>
    </button>
  );
}

const Verses = ({ vs }: { vs: Verse[] }) => (
  <>
    {vs.map((v) => (
      <Fragment key={v.verse}>
        <VerseText number={v.verse} raw={v.raw} />{" "}
      </Fragment>
    ))}
  </>
);

// ── the references ───────────────────────────────────────────────────────────

function RefsPreview() {
  const refsColumn = useStudy((s) => s.refsColumn);
  const columns = useStudy((s) => s.columns);
  const set = useStudy((s) => s.set);
  const vs = useVerses("John", 1).slice(0, 5);
  const refs = useChapterRefs(vs, true, 2);
  const left = vs.slice(0, 3);
  const right = vs.slice(3);
  return (
    <div className="grid grid-cols-2 gap-3">
      <Look on={refsColumn} label="Between the columns" onPick={() => set({ refsColumn: true, columns: true })}>
        <span className="grid grid-cols-[1fr_6rem_1fr] gap-3">
          <span className="scripture block">
            <Verses vs={left} />
          </span>
          <span className="block space-y-1.5 border-x border-border/70 px-2 [&_p]:text-[0.55rem]">
            {vs.map((v) => refs.get(v.verse) && <RefsEntry key={v.verse} verse={v.verse} refs={refs.get(v.verse)!} />)}
          </span>
          <span className="scripture block">
            <Verses vs={right} />
          </span>
        </span>
      </Look>
      <Look on={!refsColumn} label="In the verse panel only" onPick={() => set({ refsColumn: false })}>
        <span className="scripture printed block columns-2 gap-4 [column-rule:1px_solid_var(--border)]">
          <Verses vs={vs} />
        </span>
      </Look>
      {!columns && <p className="col-span-2 text-xs text-muted-foreground">The references are set between two columns; choosing them turns two columns on.</p>}
    </div>
  );
}

// ── a book's ending ──────────────────────────────────────────────────────────

function EndingPreview() {
  const bookEnd = useStudy((s) => s.bookEnd);
  const set = useStudy((s) => s.set);
  const vs = useVerses("John", 21);
  const last = vs.slice(-1);
  const mark = bookCross("John");
  return (
    <div className="grid grid-cols-2 gap-3">
      <Look on={bookEnd === "finis"} label="The cross and Finis" onPick={() => set({ bookEnd: "finis" })}>
        <span className="scripture printed block">
          <Verses vs={last} />
        </span>
        <span className="block origin-top scale-[0.55]">
          <Finis mark={mark} className="my-2" />
        </span>
      </Look>
      <Look on={bookEnd === "taper"} label="Narrowing to a point" onPick={() => set({ bookEnd: "taper" })}>
        <Taper className="scripture">
          <Verses vs={last.slice(-1)} />
        </Taper>
        <span className="block origin-top scale-[0.6]">
          <TaperMark mark={mark} name={bookName("John")} />
        </span>
      </Look>
    </div>
  );
}

// ── your notes ───────────────────────────────────────────────────────────────

const SAMPLE = "Your note sits here, beside the verse it is on.";

function NotesPreview() {
  const notesAt = useStudy((s) => s.notesAt);
  const set = useStudy((s) => s.set);
  const vs = useVerses("John", 3).slice(15, 17);
  return (
    <div className="grid grid-cols-2 gap-3">
      <Look on={notesAt === "margin"} label="In the margin" onPick={() => set({ notesAt: "margin" })}>
        <span className="grid grid-cols-[1fr_8rem] gap-4">
          <span className="scripture printed block">
            {vs.map((v, i) => (
              <Fragment key={v.verse}>
                <span data-hl={i === 0 || undefined}>
                  <VerseText number={v.verse} raw={v.raw} />
                </span>{" "}
              </Fragment>
            ))}
          </span>
          <span className="block pt-0.5 font-garamond text-[0.65rem] italic leading-snug text-muted-foreground">
            <Manicule />
            {SAMPLE}
          </span>
        </span>
      </Look>
      <Look on={notesAt === "foot"} label="At the foot of the chapter" onPick={() => set({ notesAt: "foot" })}>
        <span className="scripture printed block">
          {vs.map((v, i) => (
            <Fragment key={v.verse}>
              <span data-hl={i === 0 || undefined}>
                <VerseText number={v.verse} raw={v.raw} />
                {i === 0 && <sup className="ml-0.5 font-garamond text-[0.7em] italic text-brand">a</sup>}
              </span>{" "}
            </Fragment>
          ))}
        </span>
        <span className="mt-2 block border-t border-border/70 pt-1 font-garamond text-[0.65rem] italic text-muted-foreground">
          <span className="not-italic text-brand">a</span> <span className="not-italic">16</span> {SAMPLE}
        </span>
      </Look>
    </div>
  );
}

/** Settings, Reading: the printed page. Each choice names what is chosen, with both its looks under it, full width, as the scheme picker does. */
export function PrintedSettings() {
  const study = useStudy();
  const chosen = (text: string) => <span className="font-garamond text-lg">{text}</span>;
  return (
    <Group id="printed" title="The printed page">
      <Row id="References between the columns" description="In two columns, the strongest cross references of each verse, set level with it in a narrow column between them, as a reference Bible prints them.">
        {chosen(study.refsColumn ? "Between the columns" : "In the verse panel only")}
      </Row>
      <div className="pb-4">
        <RefsPreview />
      </div>
      <Row id="A book's ending" description="How the last chapter of a book closes.">
        {chosen(study.bookEnd === "taper" ? "Narrowing to a point" : "The cross and Finis")}
      </Row>
      <div className="pb-4">
        <EndingPreview />
      </div>
      <Row id="Your notes in the chapter" description="Where your notes show as you read: beside their verses where the window has room for a margin, else at the foot.">
        {chosen(study.notesAt === "foot" ? "At the foot" : "In the margin")}
      </Row>
      <div className="pb-4">
        <NotesPreview />
      </div>
    </Group>
  );
}
