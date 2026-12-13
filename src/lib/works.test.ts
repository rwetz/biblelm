// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it } from "vitest";
import { centuryLabel, centuryOf, matches, paraKind, size, step, TRADITIONS, wordCount, workByline, type Work } from "./works";

const work = (sections: number[]): Work => ({
  id: "w",
  tradition: "reformed",
  title: "A Work",
  year: "1900",
  sources: [],
  licence: "Public domain",
  gist: "",
  words: 0,
  bytes: 0,
  parts: sections.map((n, i) => ({ id: `p${i}`, title: `Part ${i}`, words: 0, bytes: 0, sections: Array.from({ length: n }, (_, k) => ({ title: `S${k}` })) })),
});

describe("the Library", () => {
  it("turns past a part's end into the next part, and stops at the ends of the work", () => {
    const w = work([2, 3]);
    expect(step(w, 0, 0, 1)).toEqual([0, 1]);
    expect(step(w, 0, 1, 1)).toEqual([1, 0]);
    expect(step(w, 1, 0, -1)).toEqual([0, 1]);
    expect(step(w, 0, 0, -1)).toBeNull();
    expect(step(w, 1, 2, 1)).toBeNull();
  });

  it("tells headings, questions and answers from prose", () => {
    expect(paraKind("## Article 1. Whether God exists?")).toEqual({ kind: "heading", text: "Article 1. Whether God exists?" });
    expect(paraKind("Q. 1. What is the chief end of man?").kind).toBe("question");
    expect(paraKind("A. Man's chief end is to glorify God.").kind).toBe("answer");
    expect(paraKind("Quite so.").kind).toBe("prose");
  });

  it("says sizes and lengths as a reader would", () => {
    expect(size(30_000)).toBe("29 KB");
    expect(size(1_085_000)).toBe("1.0 MB");
    expect(size(12_650_000)).toBe("12 MB");
    expect(wordCount(4_870)).toBe("4,900 words");
    expect(wordCount(186_373)).toBe("186,000 words");
    expect(wordCount(2_186_616)).toBe("2.2 million words");
  });

  it("names the translator in the byline when there is one", () => {
    expect(workByline({ author: "John Calvin", translator: "Henry Beveridge", year: "1845" })).toBe("John Calvin, translated by Henry Beveridge, 1845");
    expect(workByline({ author: "The Church of England", year: "1863" })).toBe("The Church of England, 1863");
  });

  it("uses no em dashes in anything a person reads", () => {
    expect(JSON.stringify(TRADITIONS)).not.toContain("—");
  });
});

describe("the Library's facets", () => {
  it("dates a work to the century it was written in", () => {
    expect(centuryOf({ written: "1265 to 1274", year: "1920" })).toBe(13);
    expect(centuryOf({ year: "1885" })).toBe(19);
    expect(centuryOf({ written: "about 100", year: "1891" })).toBe(1);
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(centuryLabel)).toEqual(["1st century", "2nd century", "3rd century", "4th century", "11th century", "12th century", "13th century", "21st century", "22nd century"]);
  });

  it("finds a work by every word of a search", () => {
    const w = { title: "Summa Theologica", author: "Thomas Aquinas", gist: "Questions and answers.", tradition: "catholic", year: "1920" } as Work;
    expect(matches(w, "aquinas summa")).toBe(true);
    expect(matches(w, "Catholic")).toBe(true);
    expect(matches(w, "calvin")).toBe(false);
  });
});
