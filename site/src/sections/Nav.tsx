// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A floating strip of paper, detached from the top. On a phone it folds into
// a two-line mark that turns into a cross and opens the contents full screen.

import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Moon, Sun } from "@phosphor-icons/react";
import { REPO, RELEASE } from "../config";
import { useTheme } from "../theme";
import { SETTLE, StarMark } from "../ui";

const LINKS = [
  ["Finding", "#finding"],
  ["Reader", "#reader"],
  ["Art", "#art"],
  ["Nave", "#nave"],
  ["GitHub", REPO],
] as const;

export function Nav() {
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const themeLabel = theme === "dark" ? "Read by daylight" : "Read by lamplight";
  return (
    <>
      <nav aria-label="Contents" className="fixed inset-x-0 top-5 z-30 flex justify-center px-4">
        <div className="flex w-full max-w-5xl items-center gap-6 border border-rule bg-bg/80 px-5 py-2.5 backdrop-blur-md">
          <a href="#top" className="flex items-center gap-2.5 text-ink">
            <StarMark className="size-8" />
            <span className="font-black text-[1.55rem] leading-none">BibleLM</span>
          </a>
          <ul className="ml-auto hidden items-center gap-7 md:flex">
            {LINKS.map(([name, href]) => (
              <li key={name}>
                <a href={href} className="caps text-[1.15rem] text-muted transition-colors duration-500 ease-settle hover:text-ink">
                  {name}
                </a>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={toggle}
            aria-label={themeLabel}
            title={themeLabel}
            className="ml-auto grid size-9 place-items-center text-muted transition-colors duration-500 ease-settle hover:text-ink md:ml-0"
          >
            {theme === "dark" ? <Sun weight="light" className="size-5" /> : <Moon weight="light" className="size-5" />}
          </button>
          <a href={RELEASE} className="caps hidden border border-accent px-4 py-1.5 text-[1.05rem] text-ink transition-colors duration-500 ease-settle hover:bg-accent/10 md:inline-block">
            Download
          </a>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close the contents" : "Open the contents"}
            className="relative size-9 md:hidden"
          >
            <span className={`absolute left-2 h-px w-5 bg-ink transition-transform duration-500 ease-settle ${open ? "top-1/2 rotate-45" : "top-[14px]"}`} />
            <span className={`absolute left-2 h-px w-5 bg-ink transition-transform duration-500 ease-settle ${open ? "top-1/2 -rotate-45" : "top-[22px]"}`} />
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <m.div
            className="fixed inset-0 z-20 flex flex-col justify-center bg-bg/95 px-8 backdrop-blur-xl md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: SETTLE }}
          >
            <ul className="space-y-5">
              {[...LINKS, ["Download", RELEASE] as const].map(([name, href], i) => (
                <m.li key={name} initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.05, duration: 0.7, ease: SETTLE }}>
                  <a href={href} onClick={() => setOpen(false)} className="font-serif text-4xl italic text-ink">
                    {name}
                  </a>
                </m.li>
              ))}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
