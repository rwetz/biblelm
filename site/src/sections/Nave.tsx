// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The cathedral of St. Vigilia, a fictional place: a first-person walkthrough
// still being built.
// Until NAVE_LIVE (config.ts), this is a still in dots marked in progress and
// nothing of the engine loads; when it opens, "Walk in" goes to NAVE_URL.
// A dark interior, so the section keeps Nocturne's tokens in either theme:
// on paper its light would print as a negative.

import { Dither } from "../Dither";
import { NAVE_LIVE, NAVE_URL } from "../config";
import { Mark, Primary, Rise } from "../ui";

export function Nave() {
  return (
    <section id="nave" data-theme="dark" className="relative flex min-h-[100dvh] flex-col justify-end overflow-hidden bg-bg text-ink md:flex-row md:items-end md:justify-start">
      <Dither
        src="/art/nave.jpg"
        algo="atkinson"
        dot={3}
        focusY={12}
        lit
        edges={{ top: 0.34, bottom: 0.68, left: 0.08, right: 0.08 }}
        label="The nave of St. Vigilia, a fictional cathedral: its windows and broken pews, in dots"
        className="relative h-[60dvh] w-full shrink-0 text-ink md:absolute md:inset-0 md:h-auto"
      />
      <Rise className="relative z-10 mx-auto max-w-[44rem] px-6 pb-24 pt-4 text-center md:pb-32 md:pt-0">
        <h2 className="font-black text-[clamp(2.75rem,13vw,3.5rem)] md:text-[clamp(3.5rem,8vw,7rem)] leading-[0.9] text-ink">Enter the nave</h2>
        <p className="mt-6 text-[1.5rem] italic leading-snug text-muted">
          {NAVE_LIVE
            ? "Walk through St. Vigilia, a fictional cathedral left empty for forty years."
            : "A walk through St. Vigilia, a fictional cathedral left empty for forty years. Opening soon."}
        </p>
        {NAVE_LIVE && (
          <div className="mt-10 flex justify-center">
            <Primary href={NAVE_URL}>Walk in</Primary>
          </div>
        )}
        {/* Under the title here: above it, the mark would sit among the windows' dots. */}
        <Mark n="IV" className="mt-10 justify-center">
          {NAVE_LIVE ? "Interactive" : "In progress"}
        </Mark>
      </Rise>
    </section>
  );
}
