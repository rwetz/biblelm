// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it } from "vitest";
import { distinctNear } from "./space";

const v = (book: string, chapter: number, text: string) => ({ book, chapter, text });

describe("distinctNear", () => {
  it("leaves out the reader's chapter and near-duplicates", () => {
    const items = [
      v("Heb", 9, "For where a testament is, there must also of necessity be the death of the testator."),
      v("Ezek", 18, "All his transgressions that he hath committed, they shall not be mentioned unto him"),
      v("Ezek", 33, "None of his sins that he hath committed shall be mentioned unto him"),
      v("Rom", 5, "For scarcely for a righteous man will one die"),
    ];
    const kept = distinctNear(items, (x) => x, { book: "Heb", chapter: 9 }, 5);
    expect(kept.map((x) => x.book + x.chapter)).toEqual(["Ezek18", "Rom5"]);
  });

  it("stops at k", () => {
    const items = [v("Gen", 1, "a b c"), v("Exod", 1, "d e f"), v("Lev", 1, "g h i")];
    expect(distinctNear(items, (x) => x, { book: "Num", chapter: 1 }, 2)).toHaveLength(2);
  });
});
