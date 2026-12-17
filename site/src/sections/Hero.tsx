// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The opening: Doré's Creation of Light fills the window in dots, thinning
// into the page at the left and the foot, where the name and the one action sit.
// On a phone the plate stands above the words, so no dots run under them.

import { useEffect, useState } from "react";
import { m } from "motion/react";
import { Dither } from "../Dither";
import { RELEASE, VERSION } from "../config";
import { Ghost, Primary, SETTLE } from "../ui";

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 36 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 1.1, delay, ease: SETTLE },
});

/** At least the md breakpoint: the plate beside the text rather than above it. */
function useWide() {
  const [wide, setWide] = useState(() => matchMedia("(min-width: 768px)").matches);
  useEffect(() => {
    const mq = matchMedia("(min-width: 768px)");
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

export function Hero() {
  const wide = useWide();
  return (
    <header id="top" className="relative flex flex-col overflow-hidden md:min-h-[100dvh] md:flex-row md:items-end">
      <Dither
        src="/art/dore-001.jpg"
        focusY={22}
        dot={2}
        edges={wide ? { left: 0.55, bottom: 0.3, top: 0.04 } : { bottom: 0.3, top: 0.12 }}
        label="The Creation of Light, Gustave Doré, in dots"
        className="relative h-[34dvh] w-full shrink-0 text-ink md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[68%]"
      />
      <div className="relative z-10 mx-auto w-full max-w-[90rem] px-6 pb-16 pt-2 md:px-12 md:pb-24 md:pt-40">
        <m.h1 {...rise(0.15)} className="font-black text-[clamp(3.5rem,21vw,5rem)] md:text-[clamp(5rem,14vw,13rem)] leading-[0.82] text-ink">
          BibleLM
        </m.h1>
        <m.p {...rise(0.3)} className="mt-8 max-w-[18ch] text-[clamp(2.2rem,4.4vw,4rem)] italic leading-[1.02] text-ink">
          The machine finds. Scripture speaks.
        </m.p>
        <m.p {...rise(0.42)} className="mt-6 max-w-[34rem] text-xl leading-relaxed text-muted md:text-[1.4rem]">
          An illustrated Bible for Windows and macOS, with the Hebrew and Greek beneath the English, notebooks of your own, and a search that knows what you mean.
        </m.p>
        <m.div {...rise(0.55)} className="mt-10 flex flex-wrap items-center gap-4">
          <Primary href={RELEASE}>Download for Windows</Primary>
          <Ghost href={RELEASE}>macOS</Ghost>
        </m.div>
        <m.p {...rise(0.65)} className="caps mt-6 text-[1.15rem] text-muted">
          Version {VERSION} · free · open source
        </m.p>
      </div>
      <p className="caps absolute bottom-6 right-6 z-10 hidden text-[1.1rem] text-muted md:block md:right-12">
        The Creation of Light · Genesis 1:3
      </p>
    </header>
  );
}
