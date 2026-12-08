// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Where you are, over a chapter's frontispiece painting (docs/GLASS-PLAN.md,
// step 5), in two versions for comparison (src/compare).
//
// A, ReadCrumbs: the kit's glass breadcrumb, translation, book, chapter, the
// chapter last and lit; a crumb opens its picker (the translation's, the
// book's).
//
// B, ReadPill: one glass button naming the place, "Genesis 1", that opens the
// book picker, with the translation as a badge beside it. Fewer pieces; the
// translation is a step further away.

import { GlassBadge, GlassBreadcrumb, GlassButton } from "@nexis/design";

type Part = "translation" | "book" | "chapter";

export interface PlaceProps {
  translation: string;
  book: string;
  chapter: number;
  onPick: (what: Part) => void;
  className?: string;
}

export function ReadCrumbs({ translation, book, chapter, onPick, className }: PlaceProps) {
  return (
    <GlassBreadcrumb
      className={className}
      label="Where you are"
      items={[
        { id: "translation", label: translation },
        { id: "book", label: book },
        { id: "chapter", label: `Chapter ${chapter}` },
      ]}
      onSelect={(c) => onPick(c.id as Part)}
    />
  );
}

export function ReadPill({ translation, book, chapter, onPick }: PlaceProps) {
  return (
    <div className="flex items-center gap-2">
      <GlassButton icon="chevron-down" onClick={() => onPick("book")} className="font-garamond text-lg">
        {book} {chapter}
      </GlassButton>
      <GlassBadge>{translation}</GlassBadge>
    </div>
  );
}
