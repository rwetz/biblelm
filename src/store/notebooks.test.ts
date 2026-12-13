import { describe, expect, it } from "vitest";
import { bibleOrder, mergeNotes, migrate, noteCovers, noteEndsAt, placed, quoteOf, resolveAnchor, spanFields, spansLabel, spansOf, toMarkdown, VERSION, type Note, type NotesData, type WorkAnchor } from "./notebooks";

const note = (p: Partial<Note>): Note => ({
  id: "n", notebook: "b", start: "John.3.16", body: "", tags: [], created: 0, updated: 0, ...p,
});

describe("notebooks", () => {
  it("migrates nothing into an empty file", () => {
    expect(migrate(null)).toMatchObject({ version: VERSION, notebooks: [], notes: [] });
  });

  it("keeps unknown fields and fills missing ones", () => {
    const m = migrate({ version: 0, notes: [{ id: "x", start: "Gen.1.1", body: "hi" }], future: 42 });
    expect(m.notes[0].tags).toEqual([]);
    expect((m as unknown as { future: number }).future).toBe(42);
  });

  it("migrates a version 1 file to the current version without losing anything", () => {
    const v1 = { version: 1, active: "b", notebooks: [{ id: "b", title: "Romans" }], notes: [note({ id: "n1" })], highlights: [{ id: "h", notebook: "b", ref: "Rom.1.1", created: 1 }] };
    const m = migrate(v1);
    expect(m.version).toBe(VERSION);
    expect(m.notebooks).toHaveLength(1);
    expect(m.notes[0].id).toBe("n1");
    expect(m.highlights).toHaveLength(1);
    expect(m.active).toBe("b");
    expect(m).toMatchObject({ memory: [], plans: [], deleted: [] });
  });

  it("merges two copies: newer edits win, deletions hold, plans union", () => {
    const base = migrate(null);
    const a: NotesData = { ...base, notes: [note({ id: "x", body: "old", updated: 1 }), note({ id: "gone", updated: 1 })], plans: [{ id: "p", plan: "year", started: "2026-01-01", done: [1, 2] }], deleted: [] };
    const b: NotesData = { ...base, notes: [note({ id: "x", body: "new", updated: 5 }), note({ id: "y", body: "only b", updated: 2 })], plans: [{ id: "p", plan: "year", started: "2026-01-01", done: [3] }], deleted: [{ id: "gone", at: 3 }] };
    const m = mergeNotes(a, b);
    expect(m.notes.map((n) => [n.id, n.body])).toEqual([["x", "new"], ["y", "only b"]]);
    expect(m.plans[0].done).toEqual([1, 2, 3]);
    // Commutative and idempotent.
    expect(mergeNotes(b, a).notes).toEqual(m.notes);
    expect(mergeNotes(m, m).notes).toEqual(m.notes);
  });

  it("migrates a version 2 file to version 3: notes keep their range, bad spans go", () => {
    const v2 = { version: 2, notes: [note({ id: "a", start: "Rom.8.28", end: "Rom.8.30" }), { ...note({ id: "b" }), more: "junk" }, { ...note({ id: "c" }), more: [{ start: "John.3.18" }, null] }] };
    const m = migrate(v2);
    expect(VERSION).toBeGreaterThanOrEqual(3);
    expect(m.notes[0]).toMatchObject({ start: "Rom.8.28", end: "Rom.8.30" });
    expect("more" in m.notes[0]).toBe(false);
    expect("more" in m.notes[1]).toBe(false);
    expect(m.notes[2].more).toEqual([{ start: "John.3.18" }]);
  });

  it("turns picked verses into runs", () => {
    expect(spansOf("Rom", 8, [11, 2, 3, 4, 5, 9, 10, 3])).toEqual([
      { start: "Rom.8.2", end: "Rom.8.5" },
      { start: "Rom.8.9", end: "Rom.8.11" },
    ]);
    expect(spansOf("John", 3, [16])).toEqual([{ start: "John.3.16" }]);
    const fields = spanFields(spansOf("Rom", 8, [2, 3, 9]));
    expect(fields).toEqual({ start: "Rom.8.2", end: "Rom.8.3", more: [{ start: "Rom.8.9" }] });
    expect(spansLabel([{ start: "Rom.8.2", end: "Rom.8.5" }, { start: "Rom.8.9", end: "Rom.8.11" }, { start: "Rom.8.14" }], (o) => o.replace(/\.(\d+)\.(\d+)$/, " $1:$2"))).toBe("Rom 8:2–5, 9–11, 14");
  });

  it("knows which verses a note of several runs covers, and where each run ends", () => {
    const n = note({ ...spanFields(spansOf("Rom", 8, [2, 3, 4, 5, 9, 10, 11])) });
    expect(["Rom.8.2", "Rom.8.4", "Rom.8.9", "Rom.8.11"].every((o) => noteCovers(n, o))).toBe(true);
    expect(noteCovers(n, "Rom.8.7")).toBe(false);
    expect(noteCovers(n, "Rom.8.12")).toBe(false);
    expect(noteEndsAt(n, "Rom.8.5")).toBe(true);
    expect(noteEndsAt(n, "Rom.8.11")).toBe(true);
    expect(noteEndsAt(n, "Rom.8.4")).toBe(false);
  });

  it("sorts notes in Bible order, not by the letters of the book", () => {
    const ns = [note({ start: "Rom.8.2" }), note({ start: "Exod.20.3" }), note({ start: "Gen.1.10" }), note({ start: "Gen.1.2" }), note({ start: "Gen.10.1" })];
    expect(ns.sort(bibleOrder).map((n) => n.start)).toEqual(["Gen.1.2", "Gen.1.10", "Gen.10.1", "Exod.20.3", "Rom.8.2"]);
  });

  it("knows which verses a note covers", () => {
    const n = note({ start: "Rom.8.28", end: "Rom.8.30" });
    expect(noteCovers(n, "Rom.8.29")).toBe(true);
    expect(noteCovers(n, "Rom.8.31")).toBe(false);
    expect(noteCovers(n, "Rom.9.29")).toBe(false);
    expect(noteCovers(note({}), "John.3.16")).toBe(true);
  });

  it("exports Markdown with verse links", () => {
    const files = toMarkdown(
      {
        version: 2, active: null, highlights: [], memory: [], plans: [], deleted: [], workNotes: [], workMarks: [],
        notebooks: [{ id: "b", title: "Romans", description: "", created: 0, translations: ["kjv"], shelves: ["protestant"] }],
        notes: [note({ start: "Rom.8.28", body: "All things", tags: ["providence"] })],
      },
      "b",
      (o) => o.replace(/\./g, " "),
    );
    expect(files.map((f) => f.path)).toEqual(["README.md", "Rom.md"]);
    expect(files[1].body).toContain("[[Rom.8.28]]");
    expect(files[1].body).toContain("#providence");
  });

  it("exports by chapter, or one file, with the verses quoted", () => {
    const data: NotesData = {
      version: VERSION, active: null, highlights: [], memory: [], plans: [], deleted: [], workNotes: [], workMarks: [],
      notebooks: [{ id: "b", title: "Romans", description: "", created: 0, translations: ["kjv"], shelves: ["protestant"] }],
      notes: [
        note({ id: "1", start: "Rom.8.28", body: "All things" }),
        note({ id: "2", start: "Rom.5.1", end: "Rom.5.2", more: [{ start: "Rom.5.5" }], body: "Peace" }),
        note({ id: "3", start: "Gen.1.1", body: "Beginning" }),
      ],
    };
    const lbl = (o: string) => o.replace(/\.(\d+)\.(\d+)$/, " $1:$2").replace(/\.(\d+)$/, " $1");
    const passage = (s: { start: string; end?: string }) => [`verse ${s.start}`];

    const byChapter = toMarkdown(data, "b", lbl, { split: "chapter" });
    expect(byChapter.map((f) => f.path)).toEqual(["README.md", "Gen.1.md", "Rom.5.md", "Rom.8.md"]);
    expect(byChapter[2].body).toContain("Rom 5:1–2, 5");

    const one = toMarkdown(data, "b", lbl, { split: "one", passage, passageFrom: "KJV", keep: (n) => n.start.startsWith("Rom.") });
    expect(one).toHaveLength(1);
    expect(one[0].body).not.toContain("Beginning");
    // Romans 5 before Romans 8, each under a chapter heading, the runs quoted apart.
    expect(one[0].body.indexOf("Peace")).toBeLessThan(one[0].body.indexOf("All things"));
    expect(one[0].body).toContain("### Chapter 5");
    expect(one[0].body).toContain("> verse Rom.5.1\n>\n> ...\n>\n> verse Rom.5.5\n>\n> (KJV)");
  });

  const at = (o: Partial<WorkAnchor> = {}): WorkAnchor => ({ work: "summa", part: "i-1", section: 0, para: 2, quote: "I answer that", label: "Summa Theologica, Question 1", ...o });

  it("migrates a version 3 file to version 4 without losing anything, and adds the Library's notes and marks", () => {
    const v3 = { version: 3, notebooks: [{ id: "b" }], notes: [note({ id: "a" })], highlights: [{ id: "h", notebook: "b", ref: "John.3.16", created: 1 }], memory: [], plans: [], deleted: [], active: "b", extra: { keep: true } };
    const m = migrate(v3);
    expect(VERSION).toBe(4);
    expect(m).toMatchObject({ version: 4, notes: [{ id: "a" }], highlights: [{ id: "h" }], active: "b", workNotes: [], workMarks: [] });
    expect((m as unknown as { extra: unknown }).extra).toEqual({ keep: true });
    // A version 4 file round-trips, malformed places included (kept, not shown).
    const v4 = migrate({ ...m, workNotes: [{ id: "w", notebook: "b", at: at(), body: "x" }, { id: "bad", notebook: "b", at: { work: 1 }, body: "y", tags: ["t"] }] });
    expect(v4.workNotes.map((n) => n.id)).toEqual(["w", "bad"]);
    expect(v4.workNotes[0].tags).toEqual([]);
    expect(v4.workNotes.map(placed)).toEqual([true, false]);
  });

  it("merges the Library's notes and marks like the rest", () => {
    const base = migrate(null);
    const a = { ...base, workNotes: [{ id: "n", notebook: "b", at: at(), body: "old", tags: [], created: 1, updated: 1 }] };
    const b = { ...base, workNotes: [{ id: "n", notebook: "b", at: at(), body: "new", tags: [], created: 1, updated: 2 }], workMarks: [{ id: "m", notebook: "b", kind: "highlight" as const, at: at(), created: 3 }] };
    const m = mergeNotes(a, b);
    expect(m.workNotes.map((n) => n.body)).toEqual(["new"]);
    expect(m.workMarks.map((x) => x.id)).toEqual(["m"]);
    expect(mergeNotes(b, a)).toEqual(m);
    expect(mergeNotes({ ...m, deleted: [{ id: "m", at: 4 }] }, b).workMarks).toEqual([]);
  });

  it("finds a Library paragraph again by its opening words when the text moves", () => {
    const paras = ["## Article 1. Whether?", "Objection 1: No.", "I answer that, yes."];
    expect(quoteOf("Q. 1. What is the chief end of man?")).toBe("1. What is the chief end of man?");
    expect(resolveAnchor(paras, { para: 2, quote: quoteOf(paras[2]) })).toBe(2);
    expect(resolveAnchor(["A preface.", ...paras], { para: 2, quote: quoteOf(paras[2]) })).toBe(3);
    expect(resolveAnchor(paras, { para: 9, quote: "gone" })).toBe(2);
  });

  it("exports the Library's notes in a file of their own", () => {
    const data: NotesData = {
      ...migrate(null),
      notebooks: [{ id: "b", title: "Thomas", description: "", created: 0, translations: ["kjv"], shelves: ["protestant"] }],
      workNotes: [{ id: "w", notebook: "b", at: at(), body: "Grace perfects nature", tags: ["grace"], created: 0, updated: 0 }],
    };
    const files = toMarkdown(data, "b", (o) => o);
    expect(files.map((f) => f.path)).toEqual(["README.md", "Library.md"]);
    expect(files[1].body).toContain("## Summa Theologica, Question 1");
    expect(files[1].body).toContain("> I answer that...");
    expect(toMarkdown(data, "b", (o) => o, { split: "one" })[0].body).toContain("## The Library");
  });
});
