// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The reader, in the app's own screenshots: Genesis 1 set as a printed page,
// the verse panel's word study laid over its corner, each in the theme you read by, the caption in the right third.

import { m, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { WALKTHROUGH } from "../config";
import { useStill, useTheme } from "../theme";
import { Mark, Mount, Onward, Rise } from "../ui";

const POINTS = [
  "Six translations to read side by side: the King James, the World English Bible, the American Standard, the Douay-Rheims, Brenton's Septuagint and the Latin Vulgate.",
  "Red letter, parallel and interlinear reading, the Hebrew and Greek beneath the English.",
  "Notebooks whose notes follow their verse into every translation.",
];

export function Reader() {
  const { theme } = useTheme();
  const still = useStill();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [60, -60]);
  return (
    <section id="reader" ref={ref} className="relative mx-auto max-w-[90rem] px-6 py-32 md:px-12 md:py-44">
      <div className="grid items-center gap-16 lg:grid-cols-12">
        <div className="relative lg:col-span-8">
          <Rise>
            <Mount>
              <img
                src={theme === "dark" ? "/shots/reader-nocturne.jpg" : "/shots/reader-vellum.jpg"}
                alt="BibleLM's reader: Genesis 1 in the King James Version, set as a printed page in two columns with a drop cap and Doré's Creation of Light among the verses"
                width={2400}
                height={1350}
                className="block h-auto w-full"
              />
            </Mount>
          </Rise>
          <m.div style={{ y: drift }} className="relative -mt-48 ml-auto w-[38%] md:-mr-10 md:-mt-[22rem]">
            <Mount className="shadow-[0_40px_80px_-30px_rgba(0,0,0,0.55)]">
              <img
                src={theme === "dark" ? "/shots/word-study-nocturne.jpg" : "/shots/word-study-vellum.jpg"}
                alt="The verse panel on Genesis 1:1: the verse, its Hebrew words with Strong's numbers, and the entry for beginning"
                width={598}
                height={1236}
                loading="lazy"
                className="block h-auto w-full"
              />
            </Mount>
          </m.div>
        </div>
        <div className="lg:col-span-4">
          <Rise>
            <Mark n="II">The reader</Mark>
            <h2 className="mt-6 text-[clamp(2.2rem,3.6vw,3.25rem)] leading-[1.05] text-ink">Read it as a printed Bible.</h2>
          </Rise>
          <ul className="mt-10 space-y-6">
            {POINTS.map((p, i) => (
              <Rise as="li" key={p} delay={0.1 + i * 0.1} className="border-t border-rule pt-5 text-xl leading-relaxed text-muted">
                {p}
              </Rise>
            ))}
          </ul>
          <Rise delay={0.4} className="mt-10">
            <Onward href={WALKTHROUGH}>Watch the thirty-second walkthrough</Onward>
          </Rise>
        </div>
      </div>
    </section>
  );
}
