import { describe, expect, it } from "vitest";
import type { Note } from "@/store/notebooks";
import { rediscover } from "./rediscover";

const note = (id: string, start: string, end?: string): Note => ({ id, notebook: "nb", start, end, body: id, tags: [], created: 0, updated: 0 });

describe("notebook rediscovery", () => {
  const notes = [note("here", "John.1.29"), note("lamb", "Isa.53.5", "Isa.53.7"), note("passover", "Exod.12.3"), note("far", "Gen.1.1")];
  const neighbours = [
    { osis: "Isa.53.7", kinship: ["meaning" as const, "crossReference" as const] },
    { osis: "Exod.12.3", kinship: ["crossReference" as const] },
    { osis: "John.1.29", kinship: ["meaning" as const] },
  ];

  it("finds notes on neighbouring passages, strongest first, inside ranges too", () => {
    expect(rediscover(notes, "John.1.29", neighbours).map((r) => [r.note.id, r.via])).toEqual([
      ["lamb", "Isa.53.7"],
      ["passover", "Exod.12.3"],
    ]);
  });

  it("leaves out notes on the passage itself and honours the limit", () => {
    expect(rediscover(notes, "John.1.29", neighbours, 1).map((r) => r.note.id)).toEqual(["lamb"]);
  });
});
