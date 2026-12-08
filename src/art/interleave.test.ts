import { describe, expect, it } from "vitest";
import { interleave } from "./Art";

describe("the Lab's rotation", () => {
  it("takes plates and paintings in turn, the longer list finishing the set", () => {
    expect(interleave(["a", "b"], [1, 2, 3, 4])).toEqual(["a", 1, "b", 2, 3, 4]);
    expect(interleave(["a", "b", "c"], [1])).toEqual(["a", 1, "b", "c"]);
    expect(interleave([], [])).toEqual([]);
  });
});
