// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { useEffect, useRef, useState } from "react";
import { Button, Icon, SectionLabel } from "@nexis/design";
import { SearchField } from "@/app/controls";
import type { Translation } from "@/lib/bible";
import { formatRef, osisOf, type Ref, type Shelf } from "@/lib/canon";
import { answerPassage, PASSAGE_QUESTIONS, type PassageAnswer } from "@/lib/passageQuestions";
import { useStudy } from "@/store/study";

const QUESTION_LIMIT = 400;

export function PassageQuestions({ translation, reference, selection, shelves, onOpen }: {
  translation: Translation;
  reference: Ref;
  selection: number[];
  shelves: readonly Shelf[];
  onOpen: (ref: Ref) => void;
}) {
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [reply, setReply] = useState<PassageAnswer | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const requested = useStudy((s) => s.passageQuestionRequested);
  useEffect(() => {
    if (!requested) return;
    field.current?.focus();
    useStudy.setState({ passageQuestionRequested: false });
  }, [requested]);

  const ask = async (value: string) => {
    const question = value.trim().slice(0, QUESTION_LIMIT);
    if (!question || pending) return;
    setPending(true);
    setReply(null);
    setInput(question);
    try {
      const answer = await answerPassage(question, translation, reference, selection, new Set(shelves));
      setReply(answer);
    } catch {
      setReply({ heading: "Could not read this passage", explanation: "Try asking again.", sources: [] });
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="space-y-3" aria-label="Ask about this passage">
      <SectionLabel>Ask about this passage</SectionLabel>
      <form className="flex items-start gap-2" onSubmit={(event) => {
        event.preventDefault();
        void ask(input);
      }}>
        <SearchField ref={field} size="sm" icon={false} className="min-w-0 flex-1" aria-label="Passage question" placeholder="Ask a question" value={input}
          maxLength={QUESTION_LIMIT} onChange={(event) => setInput(event.target.value)} />
        <Button type="submit" size="sm" disabled={!input.trim() || pending}>Ask</Button>
      </form>
      <div className="flex flex-wrap gap-x-1 gap-y-1">
        {PASSAGE_QUESTIONS.map((question) => (
          <Button key={question} variant="outline" size="xs" disabled={pending} onClick={() => void ask(question)}>
            {question}
          </Button>
        ))}
      </div>
      <p role="status" className={pending ? "text-body text-muted-foreground" : "sr-only"}>
        {pending ? "Looking through the text…" : reply?.heading}
      </p>
      {reply && (
        <article className="space-y-2 rounded-xl border border-border bg-card p-3">
          <h3 className="font-garamond text-lg leading-tight">{reply.heading}</h3>
          {reply.explanation && <p className="text-body text-muted-foreground">{reply.explanation}</p>}
          {!!reply.sources.length && (
            <ul className="divide-y divide-border">
              {reply.sources.map((verse) => (
                <li key={osisOf(verse)}>
                  <button type="button" onClick={() => onOpen(verse)} className="group block w-full py-2 text-left">
                    <span className="flex items-center gap-2 text-ui font-medium">
                      {formatRef(verse)}
                      <span className="text-caption font-normal text-muted-foreground">{translation.sourceOf(verse.book).abbr}</span>
                      <Icon name="arrow-right" size="xs" className="ml-auto text-muted-foreground" />
                    </span>
                    <span className="mt-1 block line-clamp-4 font-garamond text-sm leading-relaxed">{verse.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      )}
    </section>
  );
}
