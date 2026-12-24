// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { chapterNotes, shortRef } from "@/features/read/Printed";
import { stepRef } from "@/features/read/ReadView";
import { noteCovers, spansLabel, type Note } from "@/store/notebooks";
import { Translation, type TranslationMeta } from "./bible";
import { BOOKS, bookName, CATHOLIC_SHELVES, formatRef, inReadingOrder, isAddition, kjvRef, longerRef, READING_ORDER, setReading, type Ref } from "./canon";
import { planDays } from "./plans";
import { search } from "./search";

const at = (book: string, chapter: number, verse = 0): Ref => ({ book, chapter, verse });

describe("the reading order", () => {
  it("holds every book once", () => {
    expect([...READING_ORDER].sort()).toEqual(BOOKS.map((b) => b.osis).sort());
  });

  it("sets the deuterocanon where a Catholic Bible does", () => {
    expect(inReadingOrder(["Neh", "Esth", "Job", "Song", "Isa", "Lam", "Ezek", "Mal", "Tob", "Jdt", "Wis", "Sir", "Bar", "1Macc", "2Macc", "Matt"])).toEqual(
      ["Neh", "Tob", "Jdt", "Esth", "1Macc", "2Macc", "Job", "Song", "Wis", "Sir", "Isa", "Lam", "Bar", "Ezek", "Mal", "Matt"],
    );
  });
});

const DATA = `${process.cwd()}/public/data`;
const have = existsSync(`${DATA}/bible/web.json`);

describe.skipIf(!have && !process.env.BIBLELM_REQUIRE_DATA)("the Catholic canon", () => {
  const load = (id: string) => {
    const metas = JSON.parse(readFileSync(`${DATA}/translations.json`, "utf8")) as TranslationMeta[];
    return new Translation(metas.find((m) => m.id === id)!, JSON.parse(readFileSync(`${DATA}/bible/${id}.json`, "utf8")));
  };
  const web = have ? load("web") : (null as unknown as Translation);
  const on = new Set(CATHOLIC_SHELVES);

  it("is 73 books in the WEB and the Douay-Rheims", () => {
    expect(search(web, "how many books", on)).toMatchObject({ count: 73 });
    expect(search(load("dra"), "how many books", on)).toMatchObject({ count: 73 });
    expect(search(web, "how many chapters", on)).toMatchObject({ count: 1_328 });
  });

  it("lists Esther and Daniel once, longer on the Catholic canon and shorter on the 66 books", () => {
    const books = web.readingBooks(CATHOLIC_SHELVES);
    expect(books).toHaveLength(73);
    expect(books).toContain("DanGr");
    expect(books).not.toContain("Dan");
    const short = web.readingBooks(["protestant"]);
    expect(short).toHaveLength(66);
    expect(short).toContain("Dan");
    expect(web.place(at("Dan", 3, 25), CATHOLIC_SHELVES)).toEqual(at("DanGr", 3, 92));
    expect(web.place(at("DanGr", 3, 92), ["protestant"])).toEqual(at("Dan", 3, 25));
    expect(web.place(at("DanGr", 13, 5), ["protestant"])).toEqual(at("DanGr", 13, 5));
  });

  it("goes from the shorter form to the longer and back, verse for verse", () => {
    for (const b of ["Dan", "Esth"])
      for (const c of web.chapters(b))
        for (const v of web.chapter(b, c)) expect(kjvRef(longerRef(at(b, c, v.verse)))).toEqual(at(b, c, v.verse));
    expect(web.verse(at("DanGr", 3, 92))?.text).toBe(web.verse(at("Dan", 3, 25))?.text);
  });

  it("shows the KJV and the Douay-Rheims beside the longer Daniel", () => {
    expect(load("kjv").verse(at("DanGr", 3, 92))).toMatchObject({ book: "Dan", verse: 25 });
    expect(load("kjv").verse(at("DanGr", 3, 24))).toMatchObject({ book: "PrAzar", verse: 1 });
    expect(load("dra").verse(at("DanGr", 3, 92))).toMatchObject({ book: "Dan", verse: 92 });
    expect(load("kjv").verse(at("AddEsth", 2, 1))).toMatchObject({ book: "Esth" });
    expect(load("kjv").verse(at("AddEsth", 4, 30))).toMatchObject({ book: "AddEsth", chapter: 14, verse: 2 });
  });

  it("finds a verse of Daniel once, and the additions too", () => {
    const refs = (q: string) => {
      const r = search(web, q, on);
      return r.kind === "search" ? r.results.map((v) => `${v.book}.${v.chapter}.${v.verse}`) : [];
    };
    expect(refs("den of lions").some((r) => r.startsWith("DanGr.6"))).toBe(true);
    expect(refs("den of lions").some((r) => r.startsWith("Dan."))).toBe(false);
    const short = search(web, "den of lions", new Set(["protestant" as const]));
    expect(short.kind === "search" && short.results.some((v) => v.book === "Dan")).toBe(true);
    expect(short.kind === "search" && short.other.every((v) => v.book !== "DanGr" || isAddition(v))).toBe(true);
    expect(refs("Susanna").some((r) => r.startsWith("DanGr.13"))).toBe(true);
  });

  it("finds the additions by the KJV's names for them", () => {
    expect(web.verse(at("Sus", 1, 5))).toMatchObject({ book: "DanGr", chapter: 13, verse: 5 });
    expect(web.verse(at("PrAzar", 1, 68))?.text).toMatch(/who worship the Lord/);
    expect(web.verse(at("PrAzar", 1, 45))).toBeUndefined();
    expect(load("dra").verse(at("Bel", 1, 5))).toMatchObject({ book: "Dan", chapter: 14 });
    expect(load("kjv").verse(at("Sus", 1, 5))).toMatchObject({ book: "Sus" });
    expect(search(web, "Susanna 5", on)).toMatchObject({ kind: "passage", ref: at("DanGr", 13, 5) });
  });

  it("turns from Nehemiah to Tobit, and from Malachi to Matthew", () => {
    expect(stepRef(web, CATHOLIC_SHELVES, at("Neh", 13), 1)).toEqual(at("Tob", 1));
    expect(stepRef(web, CATHOLIC_SHELVES, at("Mal", 4), 1)).toEqual(at("Matt", 1));
    expect(stepRef(web, ["protestant"], at("Neh", 13), 1)).toEqual(at("Esth", 1));
  });

  it("reads all of it in a year, and leaves the 66-book plan as it was", () => {
    const days = planDays("catholic-year", web);
    const books = new Set(days.flat().map((r) => r.book));
    expect(days.every((d) => d.length > 0)).toBe(true);
    expect(books.size).toBe(73);
    expect(books.has("Esth") || books.has("Dan")).toBe(false);
    expect(new Set(planDays("year", web).flat().map((r) => r.book)).size).toBe(66);
  });
});

describe("notes on Esther and Daniel", () => {
  afterEach(() => setReading("kjv", ["protestant"]));
  const note = (start: string, end?: string) => ({ id: start, notebook: "n", start, end, body: "", tags: [], created: 0, updated: 0 }) as Note;

  it("are found on either form, whichever they were written on", () => {
    expect(noteCovers(note("Dan.3.24", "Dan.3.26"), "DanGr.3.92")).toBe(true);
    expect(noteCovers(note("DanGr.6.10"), "Dan.6.10")).toBe(true);
    expect(noteCovers(note("Dan.3.24"), "DanGr.3.24")).toBe(false);
    expect(chapterNotes([note("Dan.3.25")], "n", "DanGr", 3)[0]?.verse).toBe(92);
    expect(chapterNotes([note("DanGr.3.92")], "n", "Dan", 3)[0]?.verse).toBe(25);
    expect(chapterNotes([note("DanGr.3.30")], "n", "Dan", 3)).toEqual([]);
    expect(chapterNotes([note("Rom.8.28")], "n", "Rom", 8)[0]?.verse).toBe(28);
  });

  it("are named as the canon being read has them", () => {
    const label = (o: string) => formatRef({ book: o.split(".")[0], chapter: +o.split(".")[1], verse: +o.split(".")[2] });
    expect(formatRef(at("Dan", 3, 25))).toBe("Daniel 3:25");
    expect(bookName("DanGr")).toBe("Daniel (Greek)");
    setReading("web", CATHOLIC_SHELVES);
    expect(formatRef(at("Dan", 3, 25))).toBe("Daniel 3:92");
    expect(formatRef(at("Sus", 1, 5))).toBe("Daniel 13:5");
    expect(bookName("DanGr")).toBe("Daniel");
    expect(shortRef(at("Dan", 3, 25))).toBe("Dan 3.92");
    expect(spansLabel([{ start: "Dan.3.24", end: "Dan.3.25" }], label)).toBe("Daniel 3:91–92");
  });
});
