// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { stepRef } from "@/features/read/ReadView";
import { Translation, type TranslationMeta } from "./bible";
import { BOOKS, CATHOLIC_SHELVES, inReadingOrder, READING_ORDER, type Ref } from "./canon";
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

  it("finds a verse of Daniel once, and the additions too", () => {
    const refs = (q: string) => {
      const r = search(web, q, on);
      return r.kind === "search" ? r.results.map((v) => `${v.book}.${v.chapter}.${v.verse}`) : [];
    };
    expect(refs("den of lions").filter((r) => r.startsWith("DanGr.6"))).toEqual([]);
    expect(refs("den of lions").some((r) => r.startsWith("Dan.6"))).toBe(true);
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
