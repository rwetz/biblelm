// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it } from "vitest";
import { rankCommands, type PaletteCommand } from "@nexis/design";
import { tidy } from "./Palette";

const cmd = (id: string, label: string, keywords?: string[]): PaletteCommand => ({ id, label, group: "Test", keywords, run: () => {} });
const labels = (q: string, cs: PaletteCommand[]) => tidy(rankCommands(cs, q), q).flatMap(([, items]) => items.map((x) => x.c.label));

describe("palette tidy", () => {
  it("drops letters scattered across a label when another command holds the words whole", () => {
    const cs = [cmd("a", "Follow a motif through Scripture"), cmd("b", "Study: Dating, singleness and marriage")];
    expect(labels("motif", cs)).toEqual(["Follow a motif through Scripture"]);
  });

  it("keeps a near spelling when nothing holds the words whole", () => {
    expect(labels("motf", [cmd("a", "Follow a motif through Scripture")])).toEqual(["Follow a motif through Scripture"]);
  });

  it("counts keywords as holding the words", () => {
    expect(labels("zipf", [cmd("a", "Lab: Lessons", ["zipf"]), cmd("b", "Lab: Zipf's law")])).toHaveLength(2);
  });
});
