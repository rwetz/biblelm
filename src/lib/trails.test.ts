import { describe, expect, it } from "vitest";
import { motifTag, trail } from "./trails";

describe("motif trails", () => {
  it("keeps the strongest fused verses and reads them in canonical order", () => {
    const t = trail({ word: [500, 20, 900], meaning: [20, 700], topic: [20, 500] }, 3);
    expect(t.map((s) => s.verse)).toEqual([20, 500, 700]);
    expect(t[0].evidence).toEqual(["word", "meaning", "topic"]);
    expect(t[2].evidence).toEqual(["meaning"]);
  });

  it("ignores a finder that found nothing", () => {
    expect(trail({ word: [3, 1], meaning: [] })).toEqual([
      { verse: 1, evidence: ["word"] },
      { verse: 3, evidence: ["word"] },
    ]);
  });

  it("makes a tag of a motif", () => {
    expect(motifTag("  Living Water! ")).toBe("living-water");
  });
});
