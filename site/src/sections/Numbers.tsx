// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The page's one material switch: a band in the other theme's colours. The
// figures, set large in old-style numerals, keep to the left; a statue of the
// Virgin and Child stands the full height of the band on the right, in dots,
// in its own column so no figure sits on it. On paper it is the cut-out on
// white, on the dark band the original on black, so its ground is never a
// solid block of dots.

import { animate, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Dither } from "../Dither";
import { useStill, useTheme } from "../theme";

const FIGURES = [
  [6, "translations"],
  [241, "engravings"],
  [341_290, "cross references"],
  [6_712, "topics"],
  [3_127, "people"],
] as const;

function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const still = useStill();
  const [n, setN] = useState(still ? to : 0);
  useEffect(() => {
    if (!inView || still) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.32, 0.72, 0, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, still, to]);
  return <span ref={ref}>{n.toLocaleString("en-US")}</span>;
}

export function Numbers() {
  const { theme } = useTheme();
  return (
    <section aria-label="BibleLM in figures" className="relative overflow-hidden bg-band text-band-ink">
      <div className="grid lg:grid-cols-12">
        <div className="self-center px-6 py-24 md:px-12 md:py-32 lg:col-span-7 lg:pl-20 xl:pl-28">
          <p className="caps text-[1.15rem] text-band-muted">What is inside</p>
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-14 sm:grid-cols-3">
            {FIGURES.map(([n, label]) => (
              <div key={label} className="min-w-0 border-l border-band-rule pl-5 md:pl-7">
                <dd className="text-[clamp(2.75rem,4.6vw,5rem)] leading-none tabular-nums [font-feature-settings:'onum','tnum']">
                  <Count to={n} />
                </dd>
                <dt className="caps mt-4 text-[1.1rem] text-band-muted">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-20 max-w-[30rem] text-[0.95rem] italic leading-relaxed text-band-muted">
            Cross references and topics from OpenBible.info, people and the interlinear from STEPBible, every text and picture public domain or openly licensed.
          </p>
        </div>
        <Dither
          src={theme === "dark" ? "/art/statue-paper.jpg" : "/art/statue.jpg"}
          focusY={0}
          dot={2}
          lit={theme === "light"}
          edges={{ bottom: 0.1 }}
          label="A carved statue of the Virgin crowned, holding the Child, in dots"
          className="mx-auto mb-0 aspect-[1/2] w-[min(78vw,22rem)] text-band-ink lg:col-span-5 lg:mr-20 lg:mt-16 lg:w-full lg:max-w-[30rem] lg:self-end xl:mr-28"
        />
      </div>
    </section>
  );
}
