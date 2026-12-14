import { describe, expect, it } from "vitest";
import { sharpestTurns } from "./turns";

describe("sharpestTurns", () => {
  it("takes about one turn in twelve verses, the sharpest first", () => {
    const turn = Array.from({ length: 24 }, (_, k) => (k === 5 ? 0.9 : k === 17 ? 0.8 : 0.1));
    expect(sharpestTurns(turn)).toEqual([5, 17]);
  });
  it("never marks two verses side by side, nor the first", () => {
    const turn = [1, 0.1, 0.9, 0.85, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.8];
    expect(sharpestTurns(turn)).toEqual([2, 23]);
  });
  it("leaves a very short chapter alone", () => {
    expect(sharpestTurns([0, 0.5, 0.9])).toEqual([]);
  });
});
