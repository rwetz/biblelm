// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it } from "vitest";
import { findPhrase, joinVerses } from "./phraseScan";

const t = joinVerses(["The LORD is my shepherd", "Overlord, the lord of the lords", "Charity suffereth long", "the", "lord"]);

describe("findPhrase", () => {
  it("counts every occurrence from the start of a word, ignoring case", () => {
    expect(findPhrase(t, "Lord", 50)).toEqual({ count: 4, verses: [0, 1, 4] });
    expect(findPhrase(t, "the lord", 50)).toEqual({ count: 3, verses: [0, 1] });
  });
  it("matches the opening of a longer word, but not across verses", () => {
    expect(findPhrase(t, "char", 50)).toEqual({ count: 1, verses: [2] });
    expect(findPhrase(t, "long the", 50)).toEqual({ count: 0, verses: [] });
  });
  it("keeps counting past the limit on verses", () => {
    expect(findPhrase(t, "lord", 1)).toEqual({ count: 4, verses: [0] });
  });
  it("finds nothing for an empty phrase or one that does not open with a letter", () => {
    expect(findPhrase(t, "", 50).count).toBe(0);
    expect(findPhrase(t, ", the", 50).count).toBe(0);
  });
  it("keeps verse places when lower case changes a verse's length", () => {
    expect(findPhrase(joinVerses(["İİİ", "x", "lord"]), "lord", 5).verses).toEqual([2]);
  });
});
