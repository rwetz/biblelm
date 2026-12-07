import { describe, expect, it } from "vitest";
import { auditLeakage, axonCut, groupedCorpus } from "./holdout";

const verses = [
  ...Array.from({ length: 40 }, (_, i) => ({ book: "Gen", text: `In the beginning verse ${i} of Genesis.` })),
  { book: "Ruth", text: "And Ruth said, Intreat me not to leave thee." },
  ...Array.from({ length: 40 }, (_, i) => ({ book: "Exod", text: `Now these are the names, verse ${i}.` })),
  { book: "Jonah", text: "Now the word of the LORD came unto Jonah." },
];

describe("book-grouped holdout", () => {
  it("moves the held-out books to the end and cuts exactly at them", () => {
    const g = groupedCorpus(verses)!;
    expect(g.heldBooks).toEqual(["Ruth", "Jonah"]);
    expect(g.text.endsWith("Intreat me not to leave thee.\nNow the word of the LORD came unto Jonah.")).toBe(true);
    const cut = axonCut([...g.text].length, g.valSplit);
    expect(cut).toBe(g.trainChars);
    expect([...g.text].slice(cut).join("").startsWith("And Ruth said")).toBe(true);
  });

  it("falls back when a text has none of the held-out books", () => {
    expect(groupedCorpus(verses.filter((v) => v.book === "Gen"))).toBeNull();
  });

  it("counts exact repeats and near parallels", () => {
    const train = ["The LORD is my shepherd; I shall not want.", "In the beginning God created the heaven and the earth."];
    const held = ["The LORD is my shepherd; I shall not want!", "In the beginning God created the heaven and the earth, said Moses.", "Blessed are the meek."];
    const l = auditLeakage(train, held);
    expect(l).toMatchObject({ held: 3, exact: 1, near: 1 });
  });
});
