// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The confessions side by side: pick a topic of faith, and each installed
// confession's article on it stands in its own column, in its own words.
// Which article answers a topic is decided by rule (src/lib/articles.ts).

import { useEffect, useState } from "react";
import { Button, cn, Icon, ScrollArea, Spinner } from "@nexis/design";
import { articlesOn, CONFESSIONS, FAITH_TOPICS, type Article } from "@/lib/articles";
import { loadPart, paraKind, type Work } from "@/lib/works";
import { sendToPage } from "@/lib/pageEvents";
import { useWorks } from "@/store/works";
import { Cited } from "./Cited";

/** The installed works the comparison can draw on. */
export function comparable(works: Work[], installed: string[]): Work[] {
  return works.filter((w) => installed.includes(w.id) && CONFESSIONS.some((c) => c.work === w.id));
}

export function Compare({ works, topic, onClose }: { works: Work[]; topic: string; onClose: () => void }) {
  const open = useWorks((s) => s.open);
  const t = FAITH_TOPICS.find((x) => x.id === topic) ?? FAITH_TOPICS[0]!;
  const articles = articlesOn(t, works);
  const setTopic = (id: string) => open({ work: null, part: 0, section: 0, compare: id });
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-border/60 px-(--gutter) py-3">
        <Button variant="ghost" size="sm" onClick={onClose}>
          <Icon name="chevron-left" />
          The Library
        </Button>
        <h1 className="font-blackletter text-2xl">The confessions side by side</h1>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Topics" className="w-52 shrink-0 border-r border-border/60">
          <ScrollArea className="h-full">
            <ul className="space-y-0.5 p-2">
              {FAITH_TOPICS.map((x) => {
                const n = articlesOn(x, works).length;
                return (
                  <li key={x.id}>
                    <button
                      type="button"
                      aria-current={x.id === t.id ? "true" : undefined}
                      onClick={() => setTopic(x.id)}
                      className={cn("flex w-full items-baseline justify-between gap-2 rounded-md px-2 py-1.5 text-left font-garamond text-[0.9375rem] hover:bg-muted/60", x.id === t.id && "bg-muted text-foreground")}
                    >
                      {x.label}
                      <span className="text-caption text-muted-foreground">
                        <span aria-hidden>{n}</span>
                        <span className="sr-only">, in {n} {n === 1 ? "confession" : "confessions"}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        </nav>
        <ScrollArea className="min-w-0 flex-1">
          <div className="flex gap-4 p-4" style={{ minWidth: `${Math.max(1, articles.length) * 20}rem` }}>
            {!articles.length && <p className="p-6 font-garamond text-lg italic text-muted-foreground">None of your installed confessions gives this an article of its own.</p>}
            {articles.map((a) => (
              <Column key={`${a.work}/${a.partId}`} a={a} works={works} />
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

function Column({ a, works }: { a: Article; works: Work[] }) {
  const [paras, setParas] = useState<string[] | null>(null);
  const w = works.find((x) => x.id === a.work)!;
  useEffect(() => {
    let live = true;
    setParas(null);
    loadPart(a.work, a.partId).then(
      (t) => live && setParas(t.sections[a.section]?.paras ?? []),
      () => live && setParas([]),
    );
    return () => {
      live = false;
    };
  }, [a.work, a.partId, a.section]);
  return (
    <article className="w-80 shrink-0 rounded-2xl bg-card/40 p-4 ring-1 ring-border/70" aria-label={a.label}>
      <h2 className="font-garamond text-lg">{a.label}</h2>
      <button
        type="button"
        className="text-left text-caption text-muted-foreground underline-offset-2 hover:underline"
        onClick={() => sendToPage("biblelm:work-open", { work: a.work, part: a.partId, section: a.section })}
        title={`Read it in ${w.title}`}
      >
        {a.title}
        {a.sub ? `: ${a.sub}` : ""}
      </button>
      {!paras ? (
        <Spinner className="mt-4 size-4" />
      ) : (
        <div className="scripture mt-3 space-y-3 text-[0.95rem] leading-relaxed">
          {paras.map((p, i) => {
            const { kind, text } = paraKind(p);
            if (kind === "heading") return <h3 key={i} className="pt-1 text-center font-garamond italic text-muted-foreground">{text}</h3>;
            return (
              <p key={i} className={cn(kind === "question" && "font-medium", kind === "answer" && "border-l-2 border-border pl-3", /^Proofs?:/.test(text) && "text-caption")}>
                <Cited text={text} />
              </p>
            );
          })}
        </div>
      )}
    </article>
  );
}
