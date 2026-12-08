import { describe, expect, it } from "vitest";
import { compare, goldVerses, verdict } from "./workshop";

const refs = ["Gen.4.3", "Gen.4.4", "Gen.4.5", "John.11.35", "Ezek.37.1"];
const of = (osis: string) => { const i = refs.indexOf(osis); return i < 0 ? undefined : i; };

describe("retrieval workshop", () => {
  it("expands labelled ranges and keeps only eligible verses", () => {
    expect([...goldVerses(["Gen.4.3-5", "John.11.35", "Rev.1.1"], of)]).toEqual([0, 1, 2, 3]);
    expect([...goldVerses(["Gen.4.3-5"], of, (v) => v !== 1)]).toEqual([0, 2]);
  });

  it("sets every method's passages side by side with ranks and labels", () => {
    const c = compare({ exact: [3], meaning: [4, 0, 9], topic: [0, 7], fused: [0, 4, 7, 9] }, new Set([0, 1, 3]));
    expect(c.rows.map((r) => r.verse)).toEqual([0, 4, 3, 7, 9]);
    expect(c.rows[0].ranks).toEqual({ meaning: 2, topic: 1, fused: 1 });
    expect(c.found).toEqual({ exact: 1, meaning: 1, topic: 1, fused: 1 });
    expect(c.missed).toEqual([1]);
    expect(c.alone).toEqual({ exact: 1, meaning: 2, topic: 1, fused: 0 });
    expect(verdict(c)).toBe("Every finder reached at least one labelled passage.");
  });

  it("honours the depth and says where the finders part ways", () => {
    const c = compare({ exact: [], meaning: [5, 6, 0], topic: [8], fused: [5, 8, 6, 0] }, new Set([0]), 2);
    expect(c.found.meaning).toBe(0);
    expect(c.missed).toEqual([0]);
    expect(verdict(c)).toBe("No finder reached a labelled passage.");
    expect(verdict(compare({ exact: [], meaning: [0], topic: [], fused: [0] }, new Set([0])))).toBe("Only meaning reached a labelled passage.");
    expect(verdict(compare({ exact: [0], meaning: [0], topic: [], fused: [0] }, new Set([0])))).toBe("The word search and meaning reached labelled passages; the topic index did not.");
  });
});
