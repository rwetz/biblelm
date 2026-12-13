// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Atlas's tools over the engraved map (docs/GLASS-PLAN.md, step 6): find
// a place, and show only the places a book names. Two versions for
// comparison (src/compare).
//
// A, AtlasFloat: a glass field and a glass button that opens the books as a
// glass menu, each its own piece on the map, so the map shows between them.
//
// B, AtlasShelf: the same two on one glass shelf (a toolbar), a single object
// in the map's corner, quieter over the engraving.

import { Seek } from "@/app/Seek";
import { GlassButton, GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuRadioGroup, GlassDropdownMenuRadioItem, GlassDropdownMenuTrigger, GlassField, GlassToolbar, GlassToolbarButton, GlassToolbarSeparator, Icon } from "@nexis/design";

export interface AtlasToolsProps {
  query: string;
  onQuery: (q: string) => void;
  /** "" for every book. */
  book: string;
  onBook: (osis: string) => void;
  books: readonly { osis: string; name: string }[];
}

function Books({ book, onBook, books, children }: Pick<AtlasToolsProps, "book" | "onBook" | "books"> & { children: React.ReactNode }) {
  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger asChild>{children}</GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
        <GlassDropdownMenuRadioGroup value={book} onValueChange={onBook}>
          <GlassDropdownMenuRadioItem value="">Every book</GlassDropdownMenuRadioItem>
          {books.map((b) => (
            <GlassDropdownMenuRadioItem key={b.osis} value={b.osis}>
              {b.name}
            </GlassDropdownMenuRadioItem>
          ))}
        </GlassDropdownMenuRadioGroup>
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}

const bookName = (book: string, books: AtlasToolsProps["books"]) => books.find((b) => b.osis === book)?.name ?? "Every book";

export function AtlasFloat(p: AtlasToolsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <GlassField icon="search" aria-label="Find a place" placeholder="Find a place" value={p.query} onChange={(e) => p.onQuery(e.target.value)} className="w-56" />
      <Books {...p}>
        <GlassButton icon="chevron-down">{bookName(p.book, p.books)}</GlassButton>
      </Books>
    </div>
  );
}

export function AtlasShelf(p: AtlasToolsProps) {
  return (
    <GlassToolbar aria-label="Map">
      <span className="relative isolate flex items-center gap-2 pl-2">
        <Seek kind="ripple" />
        <Icon name="search" size="sm" className="text-foreground/70" />
        <input aria-label="Find a place" placeholder="Find a place" value={p.query} onChange={(e) => p.onQuery(e.target.value)} className="w-40 bg-transparent text-ui outline-none placeholder:text-foreground/55" />
      </span>
      <GlassToolbarSeparator />
      <Books {...p}>
        <GlassToolbarButton icon="chevron-down">{bookName(p.book, p.books)}</GlassToolbarButton>
      </Books>
    </GlassToolbar>
  );
}
