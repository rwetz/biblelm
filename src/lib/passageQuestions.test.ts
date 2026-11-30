// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it, vi } from "vitest";
import { Translation, type TranslationMeta } from "./bible";
import type { Shelf } from "./canon";
import { answerPassage } from "./passageQuestions";
import { semanticSearch } from "./semantic";

vi.mock("./semantic", () => ({ semanticSearch: vi.fn().mockRejectedValue(new Error("No model data")) }));

const shelves = new Set<Shelf>(["protestant"]);
const meta: TranslationMeta = {
  id: "kjv", name: "King James Version", abbr: "KJV", language: "English", year: "1611",
  note: "", books: ["Gen", "John"], verses: 12, source: "", licence: "Public domain",
};
const t = new Translation(meta, {
  ...meta,
  books: [
    { osis: "Gen", chapters: [{ c: 1, v: [[1, "In the beginning God created the heaven and the earth."], [2, "And the earth was without form, and void."], [3, "And God said, Let there be light: and there was light."], [4, "And God saw the light, that it was good."]] }] },
    { osis: "John", chapters: [{ c: 3, v: [
      [1, "There was a man of the Pharisees, named Nicodemus, a ruler of the Jews:"],
      [3, "Jesus answered and said unto him, ⸢Except a man be born again, he cannot see the kingdom of God.⸣"],
      [4, "Nicodemus saith unto him, How can a man be born when he is old?"],
      [10, "Jesus answered and said unto him, Art thou a master of Israel, and knowest not these things?"],
      [15, "That whosoever believeth in him should not perish, but have eternal life."],
      [16, "For God so loved the world, that he gave his only begotten Son."],
    ] }] },
  ],
});

describe("passage questions", () => {
  it("grounds a context note in the selected chapter", async () => {
    const result = await answerPassage("What's the context of this verse?", t, { book: "John", chapter: 3, verse: 16 }, [16], shelves);
    expect(result.explanation).toContain("Nicodemus");
    expect(result.sources.map((v) => v.verse)).toEqual([1, 3, 15]);
    expect(semanticSearch).not.toHaveBeenCalled();
  });

  it("names the cited speaker, preserves an ambiguous speech boundary, and does not extend speech into narration", async () => {
    const explicit = await answerPassage("Who's speaking right now?", t, { book: "Gen", chapter: 1, verse: 3 }, [3], shelves);
    expect(explicit.explanation).toContain("God as the speaker");
    expect(explicit.sources.map((v) => v.verse)).toEqual([3]);
    const ambiguous = await answerPassage("Who is speaking?", t, { book: "John", chapter: 3, verse: 16 }, [16], shelves);
    expect(ambiguous.explanation).toContain("Editions differ");
    const unclear = await answerPassage("Who's speaking?", t, { book: "Gen", chapter: 1, verse: 4 }, [4], shelves);
    expect(unclear.heading).toBe("Speaker unclear");
  });

  it("passes an anchored prompt to local retrieval and can fall back to real matching verses", async () => {
    const result = await answerPassage("Where does light appear?", t, { book: "Gen", chapter: 1, verse: 2 }, [2], shelves);
    expect(semanticSearch).toHaveBeenCalledWith(expect.stringContaining("And the earth was without form"), shelves, 16);
    expect(result.sources.map((v) => v.verse)).toEqual([3, 4]);
  });
});
