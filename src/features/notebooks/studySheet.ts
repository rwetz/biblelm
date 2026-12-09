// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { type Translation, type Verse } from "@/lib/bible";
import { formatRef, osisOf, parseOsis, type Ref } from "@/lib/canon";
import type { Graph } from "@/lib/xrefs";
import { spansLabel, spansOf } from "@/store/notebooks";

export const SHEET_TEMPLATES = [
  { value: "passage", label: "Passage study" },
  { value: "margin", label: "Wide margin" },
  { value: "journal", label: "Study journal" },
  { value: "references", label: "Cross references" },
  { value: "group", label: "Group guide" },
  { value: "plate", label: "Scripture plate" },
] as const;
export type SheetTemplate = (typeof SHEET_TEMPLATES)[number]["value"];
export type OrnamentPlacement = "top" | "bottom";
export type SheetPaper = "letter" | "a4";
export type StudySheetSeed = { translation: string; ref: Ref; verses?: number[] };

export type SheetBlock =
  | { kind: "verse" | "note"; text: string; label?: string; number?: number }
  | { kind: "writing"; label: string; lines: number; heading?: string }
  | { kind: "omission"; label?: string };

export function sheetVerseInput(book: string, chapter: number, verses: number[]) {
  return spansOf(book, chapter, verses).map((span) => {
    const start = parseOsis(span.start)!.verse;
    return span.end ? `${start}-${parseOsis(span.end)!.verse}` : String(start);
  }).join(", ");
}

export function sheetPassage(translation: Translation, book: string, chapter: number, input: string) {
  const chapterVerses = translation.chapter(book, chapter);
  if (!chapterVerses.length) return { error: "This chapter is unavailable in this edition." } as const;

  // A range that runs past the chapter's end is trimmed to it ("40-999" in a
  // chapter of 57 verses is 40-57); one that starts past the end is an error.
  const end = chapterVerses[chapterVerses.length - 1].verse;
  const verses = new Set<number>();
  const parts = input.split(",").map((part) => part.trim()).filter(Boolean);
  if (!parts.length) return { error: "Enter verse numbers or ranges, such as 9-13, 16-21." } as const;
  for (const inputRange of parts) {
    const match = inputRange.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!match) return { error: `“${inputRange}” is not a verse or a range. Use numbers, such as 9-13, 16-21.` } as const;
    const first = Number(match[1]);
    const last = Math.min(Number(match[2] ?? match[1]), end);
    if (first < 1 || Number(match[2] ?? first) < first) return { error: "Each range needs a valid starting and ending verse." } as const;
    if (first > end) return { error: `This chapter ends at verse ${end}.` } as const;
    const range = chapterVerses.filter((v) => v.verse >= first && v.verse <= last);
    if (range.length !== last - first + 1) return { error: `Verses ${inputRange} are unavailable in this edition.` } as const;
    range.forEach((v) => verses.add(v.verse));
  }
  const selected = chapterVerses.filter((v) => verses.has(v.verse));
  const spans = spansOf(book, chapter, selected.map((v) => v.verse));
  const reference = spansLabel(spans, (osis) => formatRef(parseOsis(osis)!));
  return { selected, reference, source: translation.sourceOf(book).name } as const;
}

export function sheetReferences(graph: Graph, translation: Translation, selected: readonly Verse[]) {
  const selectedIds = new Set(selected.map(osisOf));
  const choices = new Map<string, { id: string; label: string; verses: Verse[]; votes: number }>();
  for (const v of selected) {
    const index = graph.index.of(osisOf(v));
    if (index === undefined) continue;
    for (const link of graph.out(index)) {
      const start = graph.index.ref(link.to);
      const end = graph.index.ref(link.toEnd);
      if (start.book !== end.book || start.chapter !== end.chapter) continue;
      const ref = { ...start, verseEnd: end.verse };
      const id = `${osisOf(start)}:${end.verse}`;
      if (choices.has(id)) continue;
      const verses = translation.range(ref);
      if (verses.length !== end.verse - start.verse + 1 || verses.some((v) => selectedIds.has(osisOf(v)))) continue;
      choices.set(id, { id, label: `${formatRef(ref)} · ${translation.sourceOf(start.book).abbr}`, verses, votes: link.votes });
    }
  }
  return [...choices.values()].sort((a, b) => b.votes - a.votes).slice(0, 16);
}

export function sheetBlocks(template: SheetTemplate, selected: readonly Verse[], notes: readonly { label: string; text: string }[], references: readonly ReturnType<typeof sheetReferences>[number][], questions: readonly string[], closing = "") {
  const blocks: SheetBlock[] = [];
  selected.forEach((v, i) => {
    if (i && v.verse !== selected[i - 1].verse + 1) {
      const first = selected[i - 1].verse + 1;
      const last = v.verse - 1;
      const label = first === last ? `Verse ${first} omitted` : `Verses ${first}–${last} omitted`;
      blocks.push({ kind: "omission", ...(template === "plate" && { label }) });
    }
    blocks.push({ kind: "verse", number: v.verse, text: v.text });
  });
  if (template === "journal" || template === "group") {
    for (const note of notes) blocks.push({ kind: "note", label: note.label, text: note.text });
  }
  if (template === "references") {
    for (const { label, verses } of references) {
      verses.forEach((v, i) => blocks.push({ kind: "verse", ...(i === 0 && { label }), number: v.verse, text: v.text }));
    }
  }

  const prompts: Record<SheetTemplate, readonly string[]> = {
    passage: ["Observation · What do you notice?", "Interpretation · What does the passage mean in context?", "Application · How might you respond?"],
    margin: ["Additional notes", "Questions to revisit"],
    journal: ["Reflection", "Prayer", "Further reflection"],
    references: ["What connects these passages?", "Further connections"],
    group: questions,
    plate: [],
  };
  for (const prompt of prompts[template]) {
    const label = prompt.trim();
    if (label) blocks.push({ kind: "writing", label, lines: 4 });
  }
  if (closing.trim()) blocks.push({ kind: "writing", heading: "Closing reflections", label: closing.trim(), lines: 4 });
  return blocks;
}

export type SheetPart = { index: number; block: SheetBlock };

/** Keep verses and prompts together where possible. Split only text too tall to fit an empty page. */
export function paginateSheet(blocks: SheetBlock[], firstHeight: number, laterHeight: number, measure: (part: SheetPart) => number): SheetPart[][] {
  const pages: SheetPart[][] = [[]];
  let remaining = firstHeight;
  const nextPage = () => {
    pages.push([]);
    remaining = laterHeight;
  };
  for (const [index, block] of blocks.entries()) {
    let part: SheetPart = { index, block };
    if (block.kind === "omission" && blocks[index + 1]) {
      const withNextVerse = measure(part) + measure({ index: index + 1, block: blocks[index + 1] });
      if (withNextVerse > remaining && withNextVerse <= laterHeight) nextPage();
    }
    while (true) {
      const height = measure(part);
      if (height <= remaining) {
        pages[pages.length - 1].push(part);
        remaining -= height;
        break;
      }
      if (pages[pages.length - 1].length || (pages.length === 1 && height <= laterHeight)) {
        nextPage();
        continue;
      }

      const textBlock = part.block;
      if (textBlock.kind !== "verse" && textBlock.kind !== "note") throw new Error("A writing area does not fit the paper.");
      const chars = Array.from(textBlock.text);
      let low = 0;
      let high = chars.length;
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        const sample = { ...textBlock, text: chars.slice(0, mid).join("") };
        if (measure({ index, block: sample }) <= remaining) low = mid;
        else high = mid;
      }
      if (!low) throw new Error("The selected paper has no room for the text.");
      const prefix = chars.slice(0, low).join("");
      const split = prefix.match(/^([\s\S]*\s)\S*$/)?.[1] ?? prefix;
      pages[pages.length - 1].push({ index, block: { ...textBlock, text: split } });
      part = { index, block: { kind: textBlock.kind, text: textBlock.text.slice(split.length) } };
      nextPage();
    }
  }
  return pages;
}
