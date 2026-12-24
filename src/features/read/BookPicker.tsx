// Go to a book and chapter: the books under their sections, as the contents
// page of a printed Bible lays them out, then that book's chapters as a grid.
// Replaces a 66-row dropdown that had to be scrolled to find anything.

import { useState } from "react";
import { Button, Icon, Popover, PopoverContent, PopoverTrigger, cn } from "@nexis/design";
import { book as bookOf, bookName, SHELVES } from "@/lib/canon";
import type { Translation } from "@/lib/bible";

const SECTIONS: { testament: "OT" | "NT"; title: string; books: string[] }[] = [
  { testament: "OT", title: "Law", books: ["Gen", "Exod", "Lev", "Num", "Deut"] },
  { testament: "OT", title: "History", books: ["Josh", "Judg", "Ruth", "1Sam", "2Sam", "1Kgs", "2Kgs", "1Chr", "2Chr", "Ezra", "Neh", "Tob", "Jdt", "Esth", "AddEsth", "1Macc", "2Macc"] },
  { testament: "OT", title: "Poetry and wisdom", books: ["Job", "Ps", "Prov", "Eccl", "Song", "Wis", "Sir"] },
  { testament: "OT", title: "Major prophets", books: ["Isa", "Jer", "Lam", "Bar", "EpJer", "Ezek", "Dan", "DanGr", "PrAzar", "Sus", "Bel"] },
  { testament: "OT", title: "Minor prophets", books: ["Hos", "Joel", "Amos", "Obad", "Jonah", "Mic", "Nah", "Hab", "Zeph", "Hag", "Zech", "Mal"] },
  { testament: "NT", title: "Gospels", books: ["Matt", "Mark", "Luke", "John"] },
  { testament: "NT", title: "History", books: ["Acts"] },
  { testament: "NT", title: "Letters of Paul", books: ["Rom", "1Cor", "2Cor", "Gal", "Eph", "Phil", "Col", "1Thess", "2Thess", "1Tim", "2Tim", "Titus", "Phlm"] },
  { testament: "NT", title: "Other letters", books: ["Heb", "Jas", "1Pet", "2Pet", "1John", "2John", "3John", "Jude"] },
  { testament: "NT", title: "Prophecy", books: ["Rev"] },
];
const LISTED = new Set(SECTIONS.flatMap((s) => s.books));
// A text that has only the Greek Esther or Daniel (the Septuagint) lists it
// in that book's place: in that text it is Esther, or Daniel.
const GREEK: Record<string, string> = { Esth: "AddEsth", Dan: "DanGr" };

export function BookPicker({
  t,
  books,
  bookId,
  chapter,
  onGo,
  open: openProp,
  onOpenChange,
}: {
  t: Translation;
  /** The books on the enabled shelves, in canonical order. */
  books: string[];
  bookId: string;
  chapter: number;
  onGo: (book: string, chapter: number) => void;
  /** Open from elsewhere too (the crumbs over a frontispiece). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [own, setOwn] = useState(false);
  const open = openProp ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [picked, setPicked] = useState<string | null>(null);
  const have = new Set(books);
  const slot = (b: string) => (have.has(b) ? b : GREEK[b] && t.hasBook(GREEK[b]) ? GREEK[b] : null);
  const sections = SECTIONS.map((s) => ({ ...s, books: [...new Set(s.books.map(slot).filter((b): b is string => !!b))] }));
  const placed = new Set(sections.flatMap((s) => s.books));
  const extra = books.filter((b) => !LISTED.has(b) && !placed.has(b));
  // A testament the text does not have (the Septuagint has no New) is left out, not shown empty.
  const testaments = (["OT", "NT"] as const).filter((tm) => sections.some((s) => s.testament === tm && s.books.length));
  const extraSections = SHELVES.filter((s) => s.id !== "protestant")
    .map((s) => ({ title: s.label, books: extra.filter((b) => bookOf(b)?.shelf === s.id) }))
    .filter((s) => s.books.length);

  const choose = (b: string) => {
    const chs = t.chapters(b);
    if (chs.length <= 1) {
      onGo(b, chs[0] ?? 1);
      setOpen(false);
    } else setPicked(b);
  };

  const alone = testaments.length === 1;
  const column = (testament: "OT" | "NT") => (
    <div key={testament} className="min-w-0 space-y-3">
      <p className="font-garamond text-lg text-foreground">{testament === "OT" ? "Old Testament" : "New Testament"}</p>
      {sections.filter((s) => s.testament === testament).map((s) => (
        <Section key={s.title} title={s.title} books={s.books} current={bookId} onPick={choose} cols={alone ? 4 : testament === "OT" ? 3 : 2} />
      ))}
    </div>
  );

  const showing = picked ?? null;
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setPicked(null);
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="secondary" size="sm" className="min-w-0 justify-between gap-2 @xl:min-w-40" aria-label="Book and chapter">
          <span className="truncate">
            {bookName(bookId)} {chapter}
          </span>
          <Icon name="chevron-down" size="xs" className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-[78vh] w-[min(52rem,calc(100vw-2rem))] overflow-y-auto p-5">
        {showing ? (
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Button variant="ghost" size="icon-sm" aria-label="Back to the books" onClick={() => setPicked(null)}>
                <Icon name="chevron-left" />
              </Button>
              <p className="font-garamond text-xl text-foreground">{bookName(showing)}</p>
              <span className="text-xs text-muted-foreground">{t.chapters(showing).length} chapters</span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1">
              {t.chapters(showing).map((c) => {
                const on = showing === bookId && c === chapter;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      onGo(showing, c);
                      setOpen(false);
                    }}
                    className={cn(
                      "h-9 rounded-lg text-sm tabular-nums transition-colors outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40",
                      on ? "bg-brand/12 font-semibold text-brand" : "text-muted-foreground",
                    )}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className={cn("grid gap-6", !alone && "sm:grid-cols-[3fr_2fr]")}>{testaments.map(column)}</div>
            {extraSections.length > 0 && (
              <div className="grid gap-6 border-t border-border/60 pt-4 sm:grid-cols-2">
                {extraSections.map((s) => (
                  <Section key={s.title} title={s.title} books={s.books} current={bookId} onPick={choose} />
                ))}
              </div>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Section({ title, books, current, onPick, cols = 2 }: { title: string; books: string[]; current: string; onPick: (b: string) => void; cols?: 2 | 3 | 4 }) {
  if (!books.length) return null;
  return (
    <section>
      <p className="small-head mb-1 text-muted-foreground">{title}</p>
      <div className={cn("grid gap-x-1", cols === 4 ? "grid-cols-2 sm:grid-cols-4" : cols === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {books.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => onPick(b)}
            className={cn(
              "truncate rounded-md px-2 py-1 text-left text-sm transition-colors outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40",
              b === current ? "bg-brand/12 font-medium text-brand" : "text-foreground/80",
            )}
          >
            {bookName(b)}
          </button>
        ))}
      </div>
    </section>
  );
}
