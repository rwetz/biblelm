// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝


import { describe, expect, it } from "vitest";
import { Translation, type TranslationMeta } from "@/lib/bible";
import { parseOsis } from "@/lib/canon";
import type { Graph } from "@/lib/xrefs";
import { SHEET_TEMPLATES, paginateSheet, sheetBlocks, sheetPassage, sheetReferences, sheetVerseInput, type SheetBlock, type SheetPart } from "./studySheet";

const metadata = (name: string, companion = false): TranslationMeta => ({
  id: name, abbr: name, name, year: "", language: "English", books: [], note: "", source: "",
  licence: "", companion, verses: 0,
});

function makeEdition() {
  const meta = metadata("Study edition");
  const edition = new Translation(meta, {
    ...meta,
    books: [
      { osis: "John", chapters: [{ c: 3, v: Array.from({ length: 22 }, (_, i) => [i + 1, `Text of verse ${i + 1}.`]) }] },
      { osis: "Rom", chapters: [{ c: 8, v: [[1, "Verse one"], [3, "Verse three"]] }] },
    ],
  });
  edition.borrow(metadata("Companion edition", true), { books: [
    { osis: "1En", chapters: [{ c: 1, v: [[1, "The companion text."]] }] },
  ] });
  return edition;
}

describe("study sheet passages", () => {
  it("normalizes duplicates, overlaps and order, with separate runs", () => {
    const result = sheetPassage(makeEdition(), "John", 3, "19-22, 1–14, 9-16, 1");
    const numbers = [...Array.from({ length: 16 }, (_, i) => i + 1), 19, 20, 21, 22];
    expect(result.selected?.map((v) => v.verse)).toEqual(numbers);
    expect(result.reference).toBe("John 3:1–16, 19–22");
    expect(sheetVerseInput("John", 3, numbers)).toBe("1-16, 19-22");
    expect(sheetBlocks("plate", result.selected!, [], [], []).filter((block) => block.kind === "omission")).toHaveLength(1);
  });

  it("rejects malformed ranges, missing verses within a range and unavailable chapters", () => {
    const edition = makeEdition();
    for (const input of ["", ",", "abc", "3-1", "0", "1-3", "1-10000000000", "9"]) {
      expect(sheetPassage(edition, "Rom", 8, input).error).toBeDefined();
    }
    expect(sheetPassage(edition, "Rom", 8, "abc").error).toMatch(/“abc”/);
    expect(sheetPassage(edition, "Rom", 8, "9").error).toMatch(/ends at verse 3/);
    expect(sheetPassage(edition, "Rom", 9, "1").error).toMatch(/chapter is unavailable/);
    expect(sheetPassage(edition, "Rom", 8, "1, 3").selected?.map((v) => v.text)).toEqual(["Verse one", "Verse three"]);
  });

  it("trims a range that runs past the chapter's end, and forgives a trailing comma", () => {
    const edition = makeEdition();
    expect(sheetPassage(edition, "John", 3, "20-999").reference).toBe("John 3:20–22");
    expect(sheetPassage(edition, "John", 3, "1,").selected?.map((v) => v.verse)).toEqual([1]);
  });

  it("credits and quotes the edition that provides a companion book", () => {
    const result = sheetPassage(makeEdition(), "1En", 1, "1");
    expect(result.source).toBe("Companion edition");
    expect(result.selected?.[0]?.text).toBe("The companion text.");
  });

  it("includes checked notes only in journal and group templates", () => {
    const selected = sheetPassage(makeEdition(), "John", 3, "1").selected!;
    const notes = [{ label: "A notebook", text: "Private note" }];
    const group = sheetBlocks("group", selected, [], [], ["A question?"]);
    expect(group).toContainEqual({ kind: "writing", label: "A question?", lines: 4 });
    expect(group.some((block) => block.kind === "note")).toBe(false);
    expect(sheetBlocks("passage", selected, notes, [], []).some((block) => block.kind === "note")).toBe(false);
    expect(sheetBlocks("journal", selected, notes, [], [])).toContainEqual({ kind: "note", ...notes[0] });
  });

  it("keeps separate prompts in order and appends closing reflections on every template", () => {
    const selected = sheetPassage(makeEdition(), "John", 3, "1, 4").selected!;
    for (const { value } of SHEET_TEMPLATES) {
      const blocks = sheetBlocks(value, selected, [], [], [" First question? ", "", "Second question?"], "What will you carry forward?");
      expect(blocks.at(-1)).toEqual({ kind: "writing", heading: "Closing reflections", label: "What will you carry forward?", lines: 4 });
      if (value === "group") {
        expect(blocks.slice(3, -1)).toEqual([
          { kind: "writing", label: "First question?", lines: 4 },
          { kind: "writing", label: "Second question?", lines: 4 },
        ]);
      }
      if (value === "plate") expect(blocks[1]).toEqual({ kind: "omission", label: "Verses 2–3 omitted" });
    }
    expect(sheetBlocks("plate", selected, [], [], [], "   ").at(-1)?.kind).toBe("verse");
  });

  it("keeps distinct cross-reference ranges and excludes passages not in the edition", () => {
    const refs = ["John.3.1", "John.3.2", "John.3.3", "Rom.8.1", "Rom.8.3", "1En.1.1"];
    const graph: Graph = {
      index: { refs, of: (ref) => { const index = refs.indexOf(ref); return index < 0 ? undefined : index; }, ref: (i) => parseOsis(refs[i])! },
      size: refs.length,
      out: () => [
        { from: 0, to: 1, toEnd: 1, votes: 2 },
        { from: 0, to: 1, toEnd: 2, votes: 3 },
        { from: 0, to: 3, toEnd: 4, votes: 3 },
        { from: 0, to: 5, toEnd: 5, votes: 1 },
      ],
    };
    const edition = makeEdition();
    const selected = sheetPassage(edition, "John", 3, "1").selected!;
    const choices = sheetReferences(graph, edition, selected);
    expect(choices.map((ref) => ref.verses.length)).toEqual([2, 1, 1]);
    expect(choices[2].label).toContain("Companion edition");
  });
});

describe("study sheet pagination", () => {
  const measure = ({ block }: SheetPart) =>
    block.kind === "writing" ? 12 : block.kind === "omission" ? 3 : block.text.length + (block.label ? 2 : 0);

  it("keeps the omission marker with the following verse and moves whole writing areas", () => {
    const blocks: SheetBlock[] = [
      { kind: "verse", text: "First line", number: 1 },
      { kind: "omission" },
      { kind: "verse", text: "Next", number: 4 },
      { kind: "writing", label: "Notes", lines: 4 },
    ];
    const result = paginateSheet(blocks, 14, 14, measure);
    expect(result.map((page) => page.map((part) => part.block))).toEqual([[blocks[0]], blocks.slice(1, 3), [blocks[3]]]);
  });

  it("carries a long block across pages with no missing or repeated text", () => {
    const long = { kind: "note", label: "Note", text: "A long note 📝, with blank and narrow lines.\n".repeat(8) } as const;
    const pages = paginateSheet([long], 24, 33, measure);
    expect(pages.every((page) => page.length === 1)).toBe(true);
    const parts = pages.flat().map(({ block }) => block.kind === "note" ? block : null);
    expect(parts.map((part) => part?.text).join("")).toBe(long.text);
    expect(parts.map((part) => part?.label).filter(Boolean)).toEqual(["Note"]);
    expect(pages.every((page, i) => page.reduce((sum, part) => sum + measure(part), 0) <= (i === 0 ? 24 : 33))).toBe(true);
  });
});
