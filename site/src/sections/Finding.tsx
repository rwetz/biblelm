// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// How finding works, shown rather than told: questions typed in plain words,
// one after another, and only Scripture in answer. Each answer is what the
// app's own index returns for that question (KJV, among its first five), not
// a hand-picked proof text. Each question stays about half a minute. The
// woven star turns in the margin and keeps pace with the scroll.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { WovenStar } from "../WovenStar";
import { useStill } from "../theme";
import { Mark, Rise, SETTLE } from "../ui";

type Sample = { q: string; found: [string, string][] };

const SAMPLES: Sample[] = [
  { q: "when I feel anxious", found: [
    ["Proverbs 12:25", "Heaviness in the heart of man maketh it stoop: but a good word maketh it glad."],
    ["Matthew 6:27", "Which of you by taking thought can add one cubit unto his stature?"],
    ["Luke 12:26", "If ye then be not able to do that thing which is least, why take ye thought for the rest?"],
  ] },
  { q: "strength when I am weak", found: [
    ["2 Corinthians 12:10", "Therefore I take pleasure in infirmities, in reproaches, in necessities, in persecutions, in distresses for Christ’s sake: for when I am weak, then am I strong."],
    ["Proverbs 24:10", "If thou faint in the day of adversity, thy strength is small."],
  ] },
  { q: "forgive those who wrong you", found: [
    ["Luke 6:28", "Bless them that curse you, and pray for them which despitefully use you."],
    ["Romans 12:14", "Bless them which persecute you: bless, and curse not."],
    ["Psalm 103:3", "Who forgiveth all thine iniquities; who healeth all thy diseases;"],
  ] },
  { q: "I cannot sleep at night", found: [
    ["Psalm 6:6", "I am weary with my groaning; all the night make I my bed to swim; I water my couch with my tears."],
    ["Psalm 139:11", "If I say, Surely the darkness shall cover me; even the night shall be light about me."],
  ] },
  { q: "waiting on God", found: [
    ["Psalm 130:5", "I wait for the LORD, my soul doth wait, and in his word do I hope."],
    ["Micah 7:7", "Therefore I will look unto the LORD; I will wait for the God of my salvation: my God will hear me."],
  ] },
  { q: "peace in a storm", found: [
    ["Psalm 107:29", "He maketh the storm a calm, so that the waves thereof are still."],
    ["Mark 4:39", "And he arose, and rebuked the wind, and said unto the sea, Peace, be still. And the wind ceased, and there was a great calm."],
  ] },
  { q: "love your enemies", found: [
    ["Luke 6:27", "But I say unto you which hear, Love your enemies, do good to them which hate you,"],
    ["Matthew 5:44", "Love your enemies, bless them that curse you, do good to them that hate you, and pray for them which despitefully use you, and persecute you;"],
  ] },
  { q: "being content with little", found: [
    ["Philippians 4:11", "Not that I speak in respect of want: for I have learned, in whatsoever state I am, therewith to be content."],
    ["1 Timothy 6:8", "And having food and raiment let us be therewith content."],
  ] },
  { q: "welcoming a stranger", found: [
    ["Job 31:32", "The stranger did not lodge in the street: but I opened my doors to the traveller."],
    ["Ephesians 2:19", "Now therefore ye are no more strangers and foreigners, but fellowcitizens with the saints, and of the household of God;"],
  ] },
  { q: "light in the darkness", found: [
    ["John 1:5", "And the light shineth in darkness; and the darkness comprehended it not."],
    ["Matthew 4:16", "The people which sat in darkness saw great light; and to them which sat in the region and shadow of death light is sprung up."],
  ] },
  { q: "when I am tempted", found: [
    ["1 Corinthians 10:13", "There hath no temptation taken you but such as is common to man: but God is faithful, who will not suffer you to be tempted above that ye are able; but will with the temptation also make a way to escape, that ye may be able to bear it."],
    ["Mark 14:38", "Watch ye and pray, lest ye enter into temptation. The spirit truly is ready, but the flesh is weak."],
  ] },
  { q: "is God really there", found: [
    ["Psalm 115:2", "Wherefore should the heathen say, Where is now their God?"],
    ["1 John 4:12", "No man hath seen God at any time. If we love one another, God dwelleth in us, and his love is perfected in us."],
  ] },
];

/** How long each question and its verses stay, in milliseconds. */
const HOLD = 28_000;

/**
 * Types each question a letter at a time once the section is in view, holds
 * its verses, erases it and moves on, round and round. Off screen it waits; a
 * reader who holds motion still gets the first question whole.
 */
function useCycle() {
  const still = useStill();
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [n, setN] = useState(still ? SAMPLES[0].q.length : 0);
  const [seen, setSeen] = useState(false);
  const q = SAMPLES[i].q;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "0px 0px -20% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (still) return setN(q.length);
    if (!seen) return;
    let timer = 0;
    let k = n;
    const type = () => {
      setN(++k);
      timer = window.setTimeout(k < q.length ? type : hold, k < q.length ? 55 + Math.random() * 70 : HOLD);
    };
    const hold = () => erase();
    const erase = () => {
      setN(--k);
      if (k > 0) timer = window.setTimeout(erase, 22);
      else setI((x) => (x + 1) % SAMPLES.length);
    };
    timer = window.setTimeout(k >= q.length ? hold : type, k >= q.length ? HOLD : 400);
    return () => clearTimeout(timer);
    // n is read once as the starting point; the loop owns it after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still, seen, i]);

  return { ref, i, q, shown: q.slice(0, n), done: n >= q.length };
}

export function Finding() {
  const { ref, i, q, shown, done } = useCycle();
  const s = SAMPLES[i];
  return (
    <section id="finding" className="relative mx-auto max-w-[90rem] px-6 py-32 md:px-12 md:py-48">
      <div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="mx-auto w-[min(70vw,18rem)] md:sticky md:top-[16vh] md:w-full md:max-w-[28rem]">
            <WovenStar />
          </div>
        </div>
        <div className="md:col-span-7 md:col-start-6">
          <Rise>
            <Mark n="I">Search by meaning</Mark>
            <h2 className="mt-6 text-[clamp(2.4rem,4.2vw,3.75rem)] leading-[1.05] text-ink">
              Ask in your own words. <em>Read only Scripture.</em>
            </h2>
          </Rise>
          <Rise delay={0.1}>
            <div ref={ref} className="mt-14 flex items-center gap-4 border-b border-rule-strong pb-4">
              <MagnifyingGlass weight="light" className="size-6 shrink-0 text-muted" />
              <span className="min-w-0 flex-1 text-2xl italic text-ink md:text-3xl" aria-live="polite" aria-label={`A search for: ${q}`}>
                <span aria-hidden>{shown}</span>
                <span aria-hidden className={`ml-0.5 inline-block h-[1.1em] w-px translate-y-1 bg-ink ${done ? "animate-pulse" : ""}`} />
              </span>
            </div>
          </Rise>
          {/* Tall enough for the longest answer, so the page below never jumps. */}
          <div className="mt-12 min-h-[38rem] md:min-h-[27rem]">
            <AnimatePresence mode="wait">
              {done && (
                <m.ol key={i} className="space-y-10" exit={{ opacity: 0, transition: { duration: 0.25 } }}>
                  {s.found.map(([ref, text], k) => (
                    <m.li
                      key={ref}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8, ease: SETTLE, delay: 0.15 + k * 0.14 }}
                    >
                      <p className="caps text-[1.15rem] text-muted">{ref}</p>
                      <p className="mt-2 max-w-[44rem] text-[1.55rem] leading-snug text-ink md:text-[1.75rem]">{text}</p>
                    </m.li>
                  ))}
                </m.ol>
              )}
            </AnimatePresence>
          </div>
          <Rise delay={0.2}>
            <p className="mt-6 max-w-[36rem] text-lg italic leading-relaxed text-muted">
              A small model on your own computer matches what you mean and brings back the verses, with their references. These are the ones it finds for each question.
            </p>
          </Rise>
        </div>
      </div>
    </section>
  );
}
