// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝


import { useMemo, useRef, useState } from "react";
import { Button, Checkbox, Field, Icon, Input, Segmented, Textarea } from "@nexis/design";
import { bookName, formatRef, osisOf, parseOsis } from "@/lib/canon";
import { useCatalog, useGraph, useTranslation } from "@/lib/hooks";
import { noteCovers, noteSpans, spansLabel, useNotebooks } from "@/store/notebooks";
import { useStudy } from "@/store/study";
import { Choice } from "@/app/controls";
import { StudySheetPreview } from "./StudySheetPreview";
import {
  SHEET_TEMPLATES, sheetBlocks, sheetPassage, sheetReferences, sheetVerseInput,
  type OrnamentPlacement, type SheetPaper, type SheetTemplate, type StudySheetSeed,
} from "./studySheet";

const PAPER = [{ value: "letter", label: "US Letter" }, { value: "a4", label: "A4" }] as const;
const ORNAMENT = [{ value: "vine", label: "Vine" }, { value: "fleuron", label: "Fleuron" }] as const;
const PLACEMENT = [{ id: "top", label: "Top left" }, { id: "bottom", label: "Bottom center" }] as const;
const DEFAULT_QUESTIONS = [
  "What stands out in this passage?",
  "What would you like to understand better?",
  "How might this passage shape our response?",
].map((text, id) => ({ id, text }));
const SYMBOL = [{ value: "crucifix", label: "Crucifix" }, { value: "cross", label: "Cross" }] as const;
const EMPTY = { notes: [] as string[], references: [] as string[] };

function formatOsis(osis: string) {
  const ref = parseOsis(osis);
  return ref ? formatRef(ref) : osis;
}

export function StudySheetsView({ seed }: { seed: StudySheetSeed }) {
  const [translation, setTranslation] = useState(seed.translation);
  const [book, setBook] = useState(seed.ref.book);
  const [chapter, setChapter] = useState(seed.ref.chapter);
  const [verses, setVerses] = useState(() => sheetVerseInput(seed.ref.book, seed.ref.chapter,
    seed.verses?.length ? seed.verses : [seed.ref.verse || 1]));
  const [title, setTitle] = useState("");
  const [paper, setPaper] = useState<SheetPaper>("letter");
  const [template, setTemplate] = useState<SheetTemplate>("passage");
  const [ornament, setOrnament] = useState<"vine" | "fleuron" | null>(null);
  const [placement, setPlacement] = useState<OrnamentPlacement | null>(null);
  const [symbol, setSymbol] = useState<"cross" | "crucifix" | null>(null);
  const [questions, setQuestions] = useState(DEFAULT_QUESTIONS);
  const [closing, setClosing] = useState("");
  const nextQuestion = useRef(DEFAULT_QUESTIONS.length);
  const focusQuestion = useRef<number | null>(null);
  const [included, setIncluded] = useState(EMPTY);
  const [catalog, catalogError] = useCatalog();
  const [edition, translationError] = useTranslation(translation);
  const [graph, graphError] = useGraph();
  const notes = useNotebooks((s) => s.notes);
  const notebooks = useNotebooks((s) => s.notebooks);
  const go = useStudy((s) => s.go);
  const passage = useMemo(() => edition && sheetPassage(edition, book, chapter, verses), [edition, book, chapter, verses]);
  const selected = passage?.selected;
  const includesNotes = template === "journal" || template === "group";
  const noteChoices = useMemo(() => {
    if (!includesNotes || !selected) return [];
    const refs = selected.map(osisOf);
    return notes.filter((note) => note.body.trim() && refs.some((ref) => noteCovers(note, ref))).map((note) => ({
      id: note.id,
      text: note.body,
      label: [notebooks.find((nb) => nb.id === note.notebook)?.title, spansLabel(noteSpans(note), formatOsis)]
        .filter(Boolean).join(" · "),
    }));
  }, [includesNotes, selected, notes, notebooks]);
  const references = useMemo(() => template === "references" && graph && edition && selected
    ? sheetReferences(graph, edition, selected) : [], [template, graph, edition, selected]);
  const blocks = useMemo(() => selected ? sheetBlocks(
    template, selected,
    noteChoices.filter(({ id }) => included.notes.includes(id)),
    references.filter(({ id }) => included.references.includes(id)),
    questions.map(({ text }) => text),
    closing,
  ) : null, [template, selected, noteChoices, references, included, questions, closing]);

  const editionChoices = (catalog ?? []).filter(({ companion }) => !companion).map(({ id, name, abbr }) => ({ value: id, label: `${abbr} · ${name}` }));
  if (!editionChoices.some(({ value }) => value === translation)) editionChoices.unshift({ value: translation, label: translation.toUpperCase() });
  const shelves = useStudy((s) => s.shelves);
  const books = edition?.readingBooks(shelves) ?? [];
  if (!books.includes(book)) books.unshift(book);
  const chapters = edition?.chapters(book) ?? [];
  if (!chapters.includes(chapter)) chapters.unshift(chapter);
  const bookChoices = books.map((id) => ({ value: id, label: bookName(id) }));
  const chapterChoices = chapters.map((n) => ({ value: String(n), label: String(n) }));
  const ornamentPlacement = placement ?? (template === "plate" ? "bottom" : "top");
  const cornerSymbol = symbol ?? (template === "plate" ? "cross" : "crucifix");
  const problem = translationError ? "This edition could not be loaded." : passage?.error;

  function chooseChapter(nextBook: string, nextChapter: number) {
    setBook(nextBook);
    setChapter(nextChapter);
    setVerses(String(edition?.chapter(nextBook, nextChapter)[0]?.verse ?? 1));
    setIncluded(EMPTY);
  }

  function toggle(key: keyof typeof included, id: string, on: boolean) {
    setIncluded((current) => ({ ...current, [key]: on ? [...current[key], id] : current[key].filter((item) => item !== id) }));
  }

  function addQuestion() {
    const id = nextQuestion.current++;
    focusQuestion.current = id;
    setQuestions((current) => [...current, { id, text: "" }]);
  }

  return (
    <div className="study-sheets flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
        <Button variant="ghost" size="sm" onClick={() => go("notebooks")}><Icon name="chevron-left" />Notebooks</Button>
        <h1 className="font-garamond text-2xl font-semibold leading-tight">Study sheets</h1>
      </header>
      <div className="study-sheets-layout min-h-0 flex-1">
        <section aria-label="Sheet settings" className="study-sheet-settings space-y-4 border-border p-5">
          <Field label="Study title"><Input value={title} maxLength={160} placeholder={passage?.reference ?? "Optional title"} onChange={(event) => setTitle(event.target.value)} /></Field>
          <Field label="Template"><Choice label="Template" value={template} options={SHEET_TEMPLATES} onChange={(next) => { setTemplate(next as SheetTemplate); setIncluded(EMPTY); }} /></Field>
          <Field label="Translation"><Choice label="Translation" value={translation} options={editionChoices} onChange={(id) => { setTranslation(id); setIncluded(EMPTY); }} /></Field>
          {catalogError && <p role="status" className="text-sm text-destructive">The edition list could not be loaded.</p>}
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-3">
            <Field label="Book"><Choice label="Book" value={book} options={bookChoices} onChange={(id) => chooseChapter(id, edition?.chapters(id)[0] ?? 1)} /></Field>
            <Field label="Chapter"><Choice label="Chapter" value={String(chapter)} options={chapterChoices} onChange={(value) => chooseChapter(book, Number(value))} /></Field>
          </div>
          <Field label="Verses" hint="For example, 9-13, 16-21" error={problem}>
            <Input value={verses} onChange={(event) => { setVerses(event.target.value); setIncluded(EMPTY); }} />
          </Field>
          <Field label="Paper size"><Choice label="Paper size" value={paper} options={PAPER} onChange={(value) => setPaper(value as SheetPaper)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ornament"><Choice label="Ornament" value={ornament ?? (template === "plate" ? "vine" : "fleuron")} options={ORNAMENT} onChange={(value) => setOrnament(value as typeof ornament)} /></Field>
            <Field label="Corner symbol"><Choice label="Corner symbol" value={cornerSymbol} options={SYMBOL} onChange={(value) => setSymbol(value as typeof symbol)} /></Field>
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-1.5 text-sm font-medium">Ornament placement</legend>
            <Segmented label="Ornament placement" size="sm" value={ornamentPlacement} segments={PLACEMENT} onChange={setPlacement} />
          </fieldset>
          {includesNotes && <fieldset className="min-w-0 space-y-2">
            <legend className="mb-1 text-sm font-medium">Include notebook notes</legend>
            {!noteChoices.length && <p className="text-sm text-muted-foreground">No saved notes for these verses.</p>}
            {noteChoices.map(({ id, label, text }) => (
              <label key={id} className="flex min-w-0 items-start gap-2 text-sm">
                <Checkbox className="mt-0.5" checked={included.notes.includes(id)} onCheckedChange={(on) => toggle("notes", id, on === true)} />
                <span className="min-w-0 flex-1 leading-snug [overflow-wrap:anywhere]">{label}<span className="block truncate text-muted-foreground">{text.trim().split("\n")[0]}</span></span>
              </label>
            ))}
          </fieldset>}
          {template === "references" && <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">Include related passages</legend>
            {!references.length && <p className="text-sm text-muted-foreground">{graphError ? "Cross references could not be loaded." : graph ? "No related passages available for this selection." : "Loading cross references…"}</p>}
            {!!references.length && <p className="text-xs text-muted-foreground">References from OpenBible.info (CC-BY).</p>}
            {references.map(({ id, label }) => (
              <label key={id} className="flex items-center gap-2 text-sm">
                <Checkbox checked={included.references.includes(id)} onCheckedChange={(on) => toggle("references", id, on === true)} />{label}
              </label>
            ))}
          </fieldset>}
          {template === "group" && <fieldset className="min-w-0 space-y-2">
            <legend className="mb-1.5 text-sm font-medium">Discussion questions</legend>
            {questions.map(({ id, text }, index) => (
              <div key={id} className="flex items-end gap-1.5">
                <Field label={`Question ${index + 1}`} className="min-w-0 flex-1">
                  <Textarea
                    rows={2}
                    maxLength={1200}
                    value={text}
                    ref={(field) => {
                      if (field && focusQuestion.current === id) {
                        focusQuestion.current = null;
                        field.focus();
                      }
                    }}
                    onChange={(event) => {
                      const value = event.target.value;
                      setQuestions((current) => current.map((question) => question.id === id ? { id, text: value } : question));
                    }}
                  />
                </Field>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove question ${index + 1}`} onClick={() => setQuestions((current) => current.filter((question) => question.id !== id))}>
                  <Icon name="close" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" aria-label="Add discussion question" onClick={addQuestion}>+1</Button>
          </fieldset>}
          <Field label="Closing reflections" hint="Optional. Prints at the end of the sheet with space to respond.">
            <Textarea rows={3} maxLength={1200} value={closing} placeholder="Add a thought or an open-ended question" onChange={(event) => setClosing(event.target.value)} />
          </Field>
        </section>
        {blocks && passage?.reference && passage.source ? <StudySheetPreview
          blocks={blocks}
          title={title.trim() || passage.reference}
          reference={title.trim() ? passage.reference : ""}
          source={passage.source}
          paper={paper}
          template={template}
          ornament={ornament ?? (template === "plate" ? "vine" : "fleuron")}
          placement={ornamentPlacement}
          symbol={cornerSymbol}
        /> : <p role="status" className="p-5 text-sm text-muted-foreground">{problem ? "Choose an available passage to preview your sheet." : "Loading the selected edition…"}</p>}
      </div>
    </div>
  );
}
