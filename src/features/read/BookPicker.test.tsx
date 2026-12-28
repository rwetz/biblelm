// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Translation } from "@/lib/bible";
import { BookPicker } from "./BookPicker";

afterEach(cleanup);

const text = (ids: string[]) =>
  ({ hasBook: (b: string) => ids.includes(b), chapters: () => [1, 2] }) as unknown as Translation;

const open = (ids: string[], books: string[]) =>
  render(<BookPicker t={text(ids)} books={books} bookId="Gen" chapter={1} onGo={() => {}} open onOpenChange={() => {}} />);

describe("BookPicker", () => {
  it("leaves out a testament the text does not have", () => {
    // The Septuagint: the Old Testament only, Esther and Daniel in Greek.
    const lxx = ["Gen", "Exod", "Ezra", "Neh", "AddEsth", "Ezek", "DanGr"];
    open(lxx, ["Gen", "Exod", "Ezra", "Neh", "Ezek"]);
    expect(screen.getByText("Old Testament")).toBeTruthy();
    expect(screen.queryByText("New Testament")).toBeNull();
  });

  it("puts the Greek Esther and Daniel in their books' places", () => {
    const lxx = ["Gen", "Ezra", "Neh", "AddEsth", "Ezek", "DanGr"];
    open(lxx, ["Gen", "Ezra", "Neh", "Ezek"]);
    expect(screen.getByRole("button", { name: "Esther (Greek)" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Daniel (Greek)" })).toBeTruthy();
  });

  it("shows both testaments for a whole Bible", () => {
    open(["Gen", "Esth", "Dan", "Matt"], ["Gen", "Esth", "Dan", "Matt"]);
    expect(screen.getByText("New Testament")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Esther" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Esther (Greek)" })).toBeNull();
  });

  it("sets the deuterocanon among the books, as a Catholic Bible does", () => {
    const ids = ["Neh", "Tob", "Esth", "AddEsth", "Song", "Wis", "Matt"];
    open(ids, ids);
    expect(screen.queryByText("Deuterocanon")).toBeNull();
    expect(screen.getAllByRole("button").map((b) => b.textContent).filter((x) => x && !/Genesis/.test(x))).toEqual(["Nehemiah", "Tobit", "Esther", "Esther (Greek)", "Song of Solomon", "Wisdom", "Matthew"]);
  });
});
