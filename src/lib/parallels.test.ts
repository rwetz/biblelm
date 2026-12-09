import { describe, expect, it } from "vitest";
import { markShared, phrases, sharedStems, stem } from "./parallels";

describe("parallel passages", () => {
  it("stems plurals and the -eth ending, not double s", () => {
    expect(stem("Lambs")).toBe("lamb");
    expect(stem("loveth")).toBe("lov");
    expect(stem("glass")).toBe("glass");
  });

  it("finds the meaningful words two verses share", () => {
    const a = "The LORD is my shepherd; I shall not want.";
    const b = "I am the good shepherd: the good shepherd giveth his life for the sheep.";
    expect([...sharedStems(a, b)]).toEqual(["shepherd"]);
  });

  it("marks shared words and keeps every character of the verse", () => {
    const text = "Behold the Lamb of God, which taketh away the sin of the world.";
    const runs = markShared(text, sharedStems(text, "Christ our passover lamb is sacrificed for the sins of the world"));
    expect(runs.map((r) => r.text).join("")).toBe(text);
    expect(runs.filter((r) => r.shared).map((r) => r.text)).toEqual(["Lamb", "sin", "world"]);
  });
});

describe("phrases", () => {
  it("keeps three-word runs with a meaningful word, and drops filler", () => {
    const p = phrases("Jesus said unto her, I am the resurrection, and the life: he that believeth in me");
    expect(p).toContain("believeth in me");
    expect(p).toContain("the resurrection and");
    expect(p).not.toContain("Jesus said unto");
    expect(p).not.toContain("unto her I");
    expect(p).not.toContain("I am the");
  });
});
