// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A work's paragraph with the Scripture it cites made live (src/lib/workRefs.ts):
// hover a reference to read the verse in your translation, click it to open
// it in Read. The words are the work's own; the verse shown is Scripture's.

import { useEffect, useState, type ReactNode } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@nexis/design";
import { loadTranslation, plainText, type Translation } from "@/lib/bible";
import { formatRef, type Ref } from "@/lib/canon";
import { findCites } from "@/lib/workRefs";
import { useStudy } from "@/store/study";

export function Cited({ text }: { text: string }) {
  const cites = findCites(text);
  if (!cites.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  cites.forEach((c, i) => {
    out.push(text.slice(at, c.start));
    out.push(<CiteLink key={i} cite={text.slice(c.start, c.end)} refTo={c.ref} />);
    at = c.end;
  });
  out.push(text.slice(at));
  return <>{out}</>;
}

function CiteLink({ cite, refTo }: { cite: string; refTo: Ref }) {
  const read = useStudy((s) => s.read);
  return (
    <HoverCard openDelay={250} closeDelay={80}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          data-cite
          aria-label={`${formatRef(refTo)}, open in Read`}
          onClick={(e) => {
            e.stopPropagation(); // not a pick of the paragraph
            read(refTo, { select: true });
          }}
          className="cursor-pointer rounded-sm text-brand underline decoration-brand/30 underline-offset-2 outline-none hover:decoration-brand focus-visible:ring-2 focus-visible:ring-ring"
        >
          {cite}
        </button>
      </HoverCardTrigger>
      <HoverCardContent side="top" className="w-80">
        <Verse refTo={refTo} />
      </HoverCardContent>
    </HoverCard>
  );
}

function Verse({ refTo }: { refTo: Ref }) {
  const id = useStudy((s) => s.translation);
  const [t, setT] = useState<Translation | null>(null);
  useEffect(() => {
    let live = true;
    void loadTranslation(id).then((x) => live && setT(x), () => {});
    return () => {
      live = false;
    };
  }, [id]);
  const verses = t?.range(refTo) ?? [];
  return (
    <div className="space-y-1.5">
      <p className="text-caption text-muted-foreground">
        {formatRef(refTo)}
        {t && ` · ${t.sourceOf(refTo.book).abbr}`}
      </p>
      {!t ? (
        <p className="text-caption text-muted-foreground">Opening the text…</p>
      ) : verses.length ? (
        <p className="scripture font-garamond text-base leading-snug">
          {verses.map((v) => (
            <span key={v.verse}>
              {verses.length > 1 && <sup className="mr-0.5 text-micro text-muted-foreground">{v.verse}</sup>}
              {plainText(v.raw)}{" "}
            </span>
          ))}
        </p>
      ) : (
        <p className="text-caption text-muted-foreground">Not in this translation.</p>
      )}
    </div>
  );
}
