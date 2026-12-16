// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The close: one line, the one action again, and a quiet colophon.

import { CREDITS, HOME, NOTICES, RELEASE, REPO, VERSION } from "../config";
import { useTheme } from "../theme";
import { Ghost, Primary, Rise, StarMark } from "../ui";

export function Close() {
  const { theme } = useTheme();
  return (
    <>
      <section id="download" className="mx-auto flex max-w-[60rem] flex-col items-center px-6 py-36 text-center md:py-52">
        <Rise className="flex flex-col items-center">
          <StarMark className="size-32 md:size-40" label="BibleLM's mark, a woven seven-pointed star" />
          <p className="mt-10 text-[clamp(3.5rem,8vw,7rem)] italic leading-none text-ink">Read slowly.</p>
          <p className="mt-6 max-w-[30rem] text-xl leading-relaxed text-muted">Everything runs on your computer. Nothing to sign up for, nothing sent anywhere unless you ask.</p>
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Primary href={RELEASE}>Download for Windows</Primary>
            <Ghost href={RELEASE}>macOS</Ghost>
          </div>
          <p className="caps mt-6 text-[1.15rem] text-muted">Version {VERSION} · MIT licence</p>
        </Rise>
      </section>
      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-[90rem] flex-col gap-8 px-6 py-12 md:flex-row md:items-end md:justify-between md:px-12">
          <div className="max-w-[40rem] space-y-2 text-[1.05rem] leading-relaxed text-muted">
            <p>Texts public domain, from eBible.org. Engravings by Gustave Doré (the Bible, 1866; Paradise Lost, 1866). Paintings by Caravaggio and others, via Wikimedia Commons and museum open-access collections.</p>
            <p>Cross references and topics: OpenBible.info. People and the interlinear: STEPBible, Tyndale House.</p>
          </div>
          <div className="flex items-center gap-8">
            <ul className="caps flex flex-wrap gap-6 text-[1.15rem]">
              {[
                ["Credits", CREDITS],
                ["Licences", NOTICES],
                ["GitHub", REPO],
                ["ryanwetzstein.com", HOME],
              ].map(([name, href]) => (
                <li key={name}>
                  <a href={href} className="text-muted transition-colors duration-500 ease-settle hover:text-ink">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
            <img src={theme === "dark" ? "/heptagram-white.svg" : "/heptagram-black.svg"} alt="The heptagram mark" width={36} height={36} className="opacity-70" />
          </div>
        </div>
      </footer>
    </>
  );
}
