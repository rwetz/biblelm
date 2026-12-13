import { describe, expect, it } from "vitest";
import { citedBook, findCites, roman } from "./workRefs";

describe("Scripture cited in the works", () => {
  it("reads small Roman numerals", () => {
    expect(roman("xviii")).toBe(18);
    expect(roman("iv")).toBe(4);
    expect(roman("q")).toBeNaN();
  });

  it("knows old abbreviations of books", () => {
    expect(citedBook("Rom")).toBe("Rom");
    expect(citedBook("Coloss")).toBe("Col");
    expect(citedBook("2 Cor")).toBe("2Cor");
    expect(citedBook("Jan")).toBeNull();
  });

  it("finds citations in each hand", () => {
    const refs = (t: string) => findCites(t).map((c) => [c.ref.book, c.ref.chapter, c.ref.verse, c.ref.verseEnd]);
    expect(refs("Proofs: Rom. 14:8; 1 Cor. 6:19-20")).toEqual([["Rom", 14, 8, undefined], ["1Cor", 6, 19, 20]]);
    expect(refs("as Paul saith, 2 Cor. 10, 4")).toEqual([["2Cor", 10, 4, undefined]]);
    expect(refs("(Acts xviii. 25)")).toEqual([["Acts", 18, 25, undefined]]);
  });

  it("leaves dates and other numbers alone", () => {
    expect(findCites("written Aug. 4, 1923 and Trin. xiv, 1")).toEqual([]);
  });
});
