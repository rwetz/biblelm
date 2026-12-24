// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { foldAccents, loadIndex, type Translation, type Verse, WJ_OPEN } from "./bible";
import { osisOf, type Ref, type Shelf } from "./canon";
import { semanticSearch } from "./semantic";

export const PASSAGE_QUESTIONS = ["What's the context?", "Who's speaking?", "Find related passages"] as const;

type StudyNote = {
  chapter: string;
  first: number;
  last: number;
  text: string;
  evidence: (number | Ref)[];
};

const NOTE_EDITIONS = new Set(["kjv", "web", "asv"]);

const CONTEXT: StudyNote[] = [
  { chapter: "John.3", first: 1, last: 21, text: "Nicodemus, a Pharisee and ruler, visits Jesus at night. Their conversation begins with being born again and turns to faith and eternal life.", evidence: [1, 3, 15] },
  { chapter: "Matt.5", first: 1, last: 16, text: "Jesus has gone up a mountain and begins teaching his disciples. The blessings come first, followed by the images of salt and light.", evidence: [1, 3, 14] },
  { chapter: "Luke.2", first: 1, last: 20, text: "Joseph and Mary go to Bethlehem for the census, and Jesus is born there. An angel announces the birth to shepherds, who go to see him.", evidence: [4, 7, 11, 16] },
  { chapter: "Ps.23", first: 1, last: 6, text: "The psalm begins by describing the Lord as a shepherd. In the valley the speaker turns to address the Lord directly, and the closing verses use the image of a host receiving a guest.", evidence: [1, 4, 5] },
  { chapter: "Rom.8", first: 26, last: 39, text: "Paul is writing about hope and endurance. He moves from the Spirit's help in weakness to the assurance that suffering cannot separate believers from God's love.", evidence: [26, 35, 39] },
  { chapter: "Phil.4", first: 10, last: 20, text: "Paul thanks the Philippians for their support. He describes learning contentment in both need and plenty, then acknowledges that they shared in his trouble.", evidence: [10, 12, 14] },
];

const SPEAKERS: StudyNote[] = [
  { chapter: "John.3", first: 2, last: 2, text: "Nicodemus speaks to Jesus.", evidence: [1, 2] },
  { chapter: "John.3", first: 3, last: 3, text: "Jesus answers Nicodemus.", evidence: [3] },
  { chapter: "John.3", first: 4, last: 4, text: "Nicodemus asks Jesus about being born again.", evidence: [4] },
  { chapter: "John.3", first: 5, last: 8, text: "Jesus answers Nicodemus.", evidence: [5] },
  { chapter: "John.3", first: 9, last: 9, text: "Nicodemus asks Jesus how this can happen.", evidence: [9] },
  { chapter: "John.3", first: 10, last: 15, text: "Jesus is answering Nicodemus.", evidence: [10] },
  { chapter: "John.3", first: 16, last: 21, text: "The text names Jesus as the speaker earlier in the conversation. Editions differ on whether this part continues his speech or is the narrator's explanation.", evidence: [10, 16] },
  { chapter: "Matt.5", first: 3, last: 48, text: "Jesus is teaching. The chapter opens by describing him going up the mountain and speaking to his disciples.", evidence: [1, 2] },
  { chapter: "Phil.4", first: 10, last: 20, text: "Paul is writing to the Philippians. The opening names Paul and Timothy, and the letter later identifies Paul in the first person.", evidence: [{ book: "Phil", chapter: 1, verse: 1 }, { book: "Phil", chapter: 1, verse: 12 }, 10] },
];

// Match explicit subjects at the start of the verse. A nearby speech marker
// alone cannot establish who is still talking after a change of speaker.
const SPEECH = /^(?:(?:and|but|then|now)\s+)*(?<speaker>Jesus|the LORD|God|Moses|Aaron|David|Solomon|Peter|Simon Peter|Nicodemus|Pilate|Paul|Samuel|Elijah|Elisha|Satan|the serpent)\s+(?:answer(?:ed|eth)(?:\s+and\s+said)?|said|saith|spake|spoke)\b/i;
const CONTEXT_ASK = /\b(?:context|background|surrounding|what happens|what happened|whats? happening|what is happening|what(?:s| is) going on|(?:comes?|happens?) (?:before|after))\b/i;
const SPEAKER_ASK = /\b(?:speaker|who (?:is |was |s )?(?:speaking|talking|saying)|who (?:said|says|spoke|speaks|wrote)|who(?:s)? speaking)\b/i;
const STOP_WORDS = new Set("a an and are about can do does find for from how i in is it its me of on passages say says show tell that the their them there these they this those to verse verses was we were what when where which who why with you".split(" "));

export type PassageAnswer = {
  heading: string;
  explanation?: string;
  sources: Verse[];
};

function matchingNote(notes: StudyNote[], chapter: string, verses: Verse[]) {
  return notes.find((note) => note.chapter === chapter && verses.every((v) => v.verse >= note.first && v.verse <= note.last));
}

function terms(text: string) {
  return [...new Set((foldAccents(text.toLowerCase()).match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => word.length > 2 && !STOP_WORDS.has(word)))];
}

function cite(translation: Translation, within: Ref, note: StudyNote): Verse[] {
  return note.evidence.flatMap((evidence) =>
    translation.verse(typeof evidence === "number" ? { ...within, verse: evidence } : evidence) ?? [],
  );
}

export async function answerPassage(
  question: string,
  translation: Translation,
  ref: Ref,
  selected: number[],
  shelves: ReadonlySet<Shelf>,
): Promise<PassageAnswer> {
  const chapter = translation.chapter(ref.book, ref.chapter);
  const selection = new Set(selected);
  const verses = chapter.filter((v) => selection.has(v.verse));
  if (!verses.length) return { heading: "Passage unavailable", explanation: "This edition has no text for the selection.", sources: [] };

  const hasNotes = NOTE_EDITIONS.has(translation.sourceOf(ref.book).id);
  const key = `${ref.book}.${ref.chapter}`;
  const first = chapter.indexOf(verses[0]);
  const last = chapter.indexOf(verses[verses.length - 1]);
  const nearby = [...new Set([chapter[first - 1], verses[0], verses[verses.length - 1], chapter[last + 1]].filter((v): v is Verse => !!v))];
  const normalized = question.replace(/[’']/g, "");

  if (SPEAKER_ASK.test(normalized)) {
    const note = hasNotes ? matchingNote(SPEAKERS, key, verses) : undefined;
    if (note) return { heading: "Who's speaking", explanation: note.text, sources: cite(translation, ref, note) };
    const speaker = verses.length === 1 ? verses[0].text.match(SPEECH)?.groups?.speaker : undefined;
    if (speaker) return { heading: "Who's speaking", explanation: `The verse names ${speaker} as the speaker.`, sources: verses };

    const marked = verses.filter((v) => v.raw.includes(WJ_OPEN));
    if (marked.length) return {
      heading: "Who's speaking",
      explanation: `${translation.sourceOf(ref.book).abbr} marks words of Jesus in ${marked.length === 1 ? "this verse" : "these verses"}.`,
      sources: marked.slice(0, 3),
    };
    return { heading: "Speaker unclear", explanation: "This selection does not identify a speaker I can cite. Read the verses around it for a speech introduction.", sources: nearby };
  }

  if (CONTEXT_ASK.test(normalized)) {
    const note = hasNotes ? matchingNote(CONTEXT, key, verses) : undefined;
    if (note) return { heading: "Passage context", explanation: note.text, sources: cite(translation, ref, note) };
    const sources = [...new Set([chapter[0], ...nearby])];
    return { heading: "Passage context", explanation: "Start with the chapter opening, then read the selection alongside the verses immediately before and after it.", sources };
  }

  const keywords = new Set(terms(question));
  const nearbyMatches = chapter
    .map((verse, i) => ({
      verse,
      score: terms(verse.text).filter((word) => keywords.has(word)).length,
      distance: Math.abs(i - first),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.distance - b.distance)
    .slice(0, 2)
    .map((item) => item.verse);

  let related: Verse[] = [];
  try {
    const excerpt = verses.slice(0, 2).map((v) => v.text).join(" ").slice(0, 300);
    const [index, hits] = await Promise.all([loadIndex(), semanticSearch(`${question}\nPassage: ${excerpt}`, shelves, 16)]);
    related = hits.flatMap((hit) => {
      const candidate = translation.verse(index.ref(hit.verse));
      return candidate && !(candidate.book === ref.book && candidate.chapter === ref.chapter && selection.has(candidate.verse)) ? [candidate] : [];
    });
  } catch {
    // The question still has a useful local result if semantic data is absent.
  }

  const seen = new Set<string>();
  const sources = [...nearbyMatches, ...related].filter((v) => {
    const id = osisOf(v);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).slice(0, 5);
  return sources.length
    ? { heading: "Related passages", explanation: "These passages may help you answer the question.", sources }
    : { heading: "No matching passages", explanation: "Try a name or phrase from the passage, or ask about its context.", sources: nearby };
}
