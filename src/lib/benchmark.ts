// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The retrieval benchmark: the 30 historical questions and the held-out
// examples, shared by scripts/bench and the Lab's retrieval workshop.

/** [question, labelled passages ("Book.c.v" or "Book.c.v-w")] */
export const QUESTIONS: [string, string[]][] = [
  ["how can I be forgiven", ["1John.1.9", "Acts.3.19", "Ps.103.12", "Eph.1.7", "Isa.1.18", "Col.1.14", "Ps.32.5"]],
  ["what does God say about worry", ["Phil.4.6-7", "Matt.6.25-34", "1Pet.5.7", "Ps.55.22", "John.14.27"]],
  ["how do I resist temptation", ["1Cor.10.13", "Jas.4.7", "Matt.26.41", "Heb.4.15-16", "2Tim.2.22", "Jas.1.12-15", "Matt.4.1-11"]],
  ["why does God allow suffering", ["Rom.8.18", "Rom.8.28", "Jas.1.2-4", "2Cor.4.17", "1Pet.4.12-13", "Rom.5.3-5", "Job.1.21"]],
  ["how should I pray", ["Matt.6.5-13", "Phil.4.6", "1Thess.5.17", "Luke.11.1-4", "Jas.5.16", "Luke.18.1"]],
  ["what is faith", ["Heb.11.1", "Heb.11.6", "Rom.10.17", "Eph.2.8", "Jas.2.17"]],
  ["how to deal with anger", ["Eph.4.26", "Jas.1.19-20", "Prov.15.1", "Prov.16.32", "Col.3.8", "Eph.4.31"]],
  ["what happens after death", ["John.11.25-26", "2Cor.5.8", "Phil.1.21-23", "1Thess.4.13-17", "Heb.9.27", "Rev.21.4", "John.14.2-3"]],
  ["how do I find peace", ["John.14.27", "Phil.4.7", "Isa.26.3", "Rom.5.1", "John.16.33", "Col.3.15"]],
  ["is it wrong to lie", ["Exod.20.16", "Prov.12.22", "Col.3.9", "Eph.4.25", "Prov.6.16-19", "Lev.19.11"]],
  ["how should husbands treat their wives", ["Eph.5.25-33", "1Pet.3.7", "Col.3.19", "Prov.5.18-19"]],
  ["what does the Bible say about money", ["1Tim.6.10", "Matt.6.24", "Heb.13.5", "Prov.22.7", "Matt.6.19-21", "Eccl.5.10", "1Tim.6.17-19"]],
  ["how can I be saved", ["Rom.10.9-10", "Acts.16.31", "Eph.2.8-9", "John.3.16", "Acts.4.12", "John.14.6", "Rom.6.23"]],
  ["what is love", ["1Cor.13.4-8", "1John.4.7-8", "1John.4.16", "John.15.13", "Rom.5.8"]],
  ["how do I overcome fear", ["Isa.41.10", "2Tim.1.7", "Ps.23.4", "Ps.27.1", "Josh.1.9", "1John.4.18", "Ps.56.3"]],
  ["why should I forgive others", ["Matt.6.14-15", "Col.3.13", "Eph.4.32", "Matt.18.21-35", "Mark.11.25", "Luke.6.37"]],
  ["what is the purpose of my life", ["Eccl.12.13", "Eph.2.10", "Matt.22.37-39", "Col.3.23", "Mic.6.8", "1Cor.10.31", "Isa.43.7"]],
  ["how should I treat my enemies", ["Matt.5.44", "Luke.6.27-28", "Rom.12.20", "Prov.25.21", "Rom.12.14"]],
  ["what does God say about pride", ["Prov.16.18", "Jas.4.6", "1Pet.5.5", "Prov.11.2", "Prov.29.23", "Phil.2.3"]],
  ["how do I stay pure", ["Ps.119.9", "1Thess.4.3-5", "1Cor.6.18-20", "Matt.5.8", "2Tim.2.22", "Job.31.1"]],
  ["what is the Holy Spirit", ["John.14.16-17", "John.14.26", "Acts.1.8", "Gal.5.22-23", "Rom.8.26", "John.16.13"]],
  ["how can I be content", ["Phil.4.11-13", "1Tim.6.6-8", "Heb.13.5", "Prov.30.8-9"]],
  ["what does the Bible say about loneliness", ["Deut.31.6", "Ps.68.6", "Matt.28.20", "Ps.25.16", "Heb.13.5", "Eccl.4.9-12", "Ps.34.18"]],
  ["why did Jesus die", ["Rom.5.8", "1Pet.3.18", "Isa.53.5", "2Cor.5.21", "John.3.16", "Mark.10.45", "1Cor.15.3"]],
  ["how should I raise children", ["Prov.22.6", "Eph.6.4", "Deut.6.6-7", "Col.3.21", "Prov.13.24"]],
  ["what does God say about laziness", ["Prov.6.6-11", "Prov.13.4", "2Thess.3.10", "Prov.10.4", "Prov.24.30-34", "Prov.20.4"]],
  ["how do I know God's will", ["Rom.12.2", "Prov.3.5-6", "Jas.1.5", "Ps.32.8", "1Thess.5.16-18", "Eph.5.17"]],
  ["is drinking alcohol a sin", ["Eph.5.18", "Prov.20.1", "Prov.23.29-35", "1Cor.6.10", "Rom.14.21", "Gal.5.21"]],
  ["how do I grieve someone I lost", ["Matt.5.4", "Ps.34.18", "1Thess.4.13-14", "Rev.21.4", "John.11.35", "Ps.147.3", "Eccl.3.4"]],
  ["what is grace", ["Eph.2.8-9", "2Cor.12.9", "Rom.3.23-24", "Titus.2.11", "Rom.6.14", "John.1.16-17"]],
];


export interface BenchCase {
  query: string;
  /** Labelled passages, "Book.c.v" or "Book.c.v-w". */
  gold: string[];
  /** The translation the case is read in; KJV when absent. */
  translation?: string;
  /** A shelf enabled beside the Protestant canon. */
  extraShelf?: "deuterocanon" | "apocrypha" | "pseudepigrapha";
}

/** Held-out examples, labelled apart from the historical questions (docs/evals/retrieval-offline.md). */
export const HELD_OUT: BenchCase[] = [
  { query: "breath enters the valley of bones", gold: ["Ezek.37.1-14"] },
  { query: "the first murder between brothers", gold: ["Gen.4.3-12"] },
  { query: "a woman hides the spies under flax", gold: ["Josh.2.1-7"] },
  { query: "what shall we say then shall we continue in sin", gold: ["Rom.6.1-2"] },
  { query: "meaningless", gold: ["Eccl.1.2"], translation: "web" },
  { query: "John 11:35", gold: ["John.11.35"] },
  { query: "a widow beheads the general", gold: ["Jdt.13.6-10"], translation: "dra", extraShelf: "deuterocanon" },
];

/**
 * Questions where the finders part ways in the offline report, offered first
 * in the workshop: meaning misses what the topic index finds, only the word
 * search reads a reference, meaning finds a story told in other words, and one
 * that no finder reaches.
 */
export const FEATURED = [
  "what does God say about worry",
  "John 11:35",
  "breath enters the valley of bones",
  "the first murder between brothers",
  "what is the purpose of my life",
  "a widow beheads the general",
];

/** Every benchmark case, historical first, with which set it came from. */
export const ALL_CASES: (BenchCase & { set: "historical" | "held-out" })[] = [
  ...QUESTIONS.map(([query, gold]) => ({ query, gold, set: "historical" as const })),
  ...HELD_OUT.map((c) => ({ ...c, set: "held-out" as const })),
];
