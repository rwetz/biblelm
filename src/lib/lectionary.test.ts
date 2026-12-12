import { describe, expect, it } from "vitest";
import { lessonSpan } from "./lectionary";
import { inPassage, paintingForDay, type Painting } from "./art";

const ref = (book: string, chapter: number, verse: number) => ({ book, chapter, verse });

describe("a lesson's whole stretch", () => {
  it("runs across chapters", () => {
    expect(lessonSpan("Luke 20:41-21:4")).toEqual({ book: "Luke", from: { chapter: 20, verse: 41 }, to: { chapter: 21, verse: 4 } });
  });
  it("runs over its gaps and leaves out bracketed verses", () => {
    expect(lessonSpan("Isa 5:8-12, 18-23")?.to).toEqual({ chapter: 5, verse: 23 });
    expect(lessonSpan("Isa 42:(1-9)10-17")?.from).toEqual({ chapter: 42, verse: 10 });
    expect(lessonSpan("Gal 3:23-29; 4:4-7")?.to).toEqual({ chapter: 4, verse: 7 });
  });
  it("reads a numbered book and a whole psalm", () => {
    expect(lessonSpan("2 Thess 2:13-3:5")).toMatchObject({ book: "2Thess", to: { chapter: 3, verse: 5 } });
    const ps = lessonSpan("Ps 51")!;
    expect(inPassage(ref("Ps", 51, 19), ps)).toBe(true);
    expect(inPassage(ref("Ps", 52, 1), ps)).toBe(false);
  });
});

describe("the day's painting follows the readings", () => {
  const all = [
    { id: "a", ref: ref("Gen", 1, 1) },
    { id: "lepers", ref: ref("Luke", 17, 15) },
    { id: "b", ref: ref("Exod", 3, 2) },
  ] as Painting[];
  it("shows a painting of a passage read today", () => {
    const readings = [lessonSpan("Isa 1:1-9")!, lessonSpan("Luke 17:11-19")!];
    expect(paintingForDay(all, new Date(2026, 9, 23), readings)?.id).toBe("lepers");
  });
  it("falls back to the day's turn when nothing read is painted", () => {
    expect(paintingForDay(all, new Date(2026, 9, 23), [lessonSpan("Isa 1:1-9")!])).toBe(paintingForDay(all, new Date(2026, 9, 23)));
  });
});
