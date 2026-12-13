// The Library builder's helpers, on lines laid out like their sources.
import { describe, expect, it } from "vitest";
import { fromRoman, ordinal, preview, qa, runs } from "./works.mjs";

describe("numbers as the books print them", () => {
  it("reads ordinals and Roman numerals", () => {
    expect(["FIRST", "third", "TWENTY-FIRST", "thirty"].map(ordinal)).toEqual([1, 3, 21, 30]);
    expect(["I", "iv", "XIX", "XXXIX", "xl"].map(fromRoman)).toEqual([1, 4, 19, 39, 40]);
  });
});

describe("catechisms", () => {
  it("sets a question and its answer apart when the source runs them together", () => {
    const lines = qa(["21. Q. Is there but one God?", "A. Yes; there is but one God."], (l) => /^\d+\. Q\./.test(l), (l) => /^A\./.test(l));
    expect(lines).toEqual(["", "21. Q. Is there but one God?", "", "A. Yes; there is but one God."]);
  });

  it("groups questions in runs, each named by its first and last", () => {
    const paras = ["Q. 1. What?", "A. This.", "Q. 2. Why?", "A. So.", "Q. 3. How?", "A. Thus."];
    const isQ = (p) => +(/^Q\. (\d+)\./.exec(p)?.[1] ?? 0);
    expect(runs(paras, 2, isQ).map((r) => [r.title, r.paras.length])).toEqual([
      ["Questions 1 to 2", 4],
      ["Questions 3 to 3", 2],
    ]);
  });
});

describe("a card's preview", () => {
  const parts = [
    { id: "one", title: "Book One", sections: [{ title: "Preface", paras: ["Of little interest."] }] },
    { id: "two", title: "Book Two", sections: [{ title: "Article 1", paras: ["## Article 1. Whether it is so?", "Objection 1: Not so.", "I answer that, it is so \u2014 plainly.", "## Article 2. Whether again?", "More."] }] },
  ];

  it("starts where it is told, keeps the heading over it, and stops at the next", () => {
    expect(preview(parts, { part: "two", from: /^I answer/ })).toEqual({ from: "Book Two, Article 1", head: "Article 1. Whether it is so?", paras: ["I answer that, it is so, plainly."] });
  });

  it("cuts a long paragraph at a word with an ellipsis", () => {
    const long = [{ id: "x", title: "X", sections: [{ title: "S", paras: ["word ".repeat(200).trim()] }] }];
    const p = preview(long, {}, 50).paras[0];
    expect(p.endsWith("word…")).toBe(true);
    expect(p.length).toBeLessThanOrEqual(51);
  });
});
