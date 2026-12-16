// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The site's few parts: a rise into view, the buttons, a mounted plate and
// the small-cap section mark.

import { m } from "motion/react";
import { ArrowUpRight } from "@phosphor-icons/react";

export const SETTLE = [0.32, 0.72, 0, 1] as const;

/**
 * BibleLM's mark, the app icon: a woven seven-pointed star in dots. Drawn as
 * a mask filled with the accent, so it is gilt by lamplight and rubric red by
 * daylight.
 */
export function StarMark({ className = "", label }: { className?: string; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`block aspect-square bg-accent ${className}`}
      style={{ WebkitMask: "url(/mark.png) center / contain no-repeat", mask: "url(/mark.png) center / contain no-repeat" }}
    />
  );
}

/** Rises into place once, the first time it scrolls into view. */
export function Rise({ children, delay = 0, className, as = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "li" }) {
  const C = as === "li" ? m.li : m.div;
  return (
    <C
      className={className}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.9, delay, ease: SETTLE }}
    >
      {children}
    </C>
  );
}

/** A section's mark: a Roman numeral and a name, in small capitals. */
export function Mark({ n, children, className = "" }: { n: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={`caps flex items-center gap-3 text-[1.1rem] text-muted ${className}`}>
      <span>{n}</span>
      <span className="h-px w-8 bg-rule-strong" aria-hidden />
      <span>{children}</span>
    </p>
  );
}


const press = "transition-[transform,background-color,border-color,color] duration-500 ease-settle active:scale-[0.98]";

/** The one primary action: outlined in the accent, the rose in its own square at the end. */
export function Primary({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className={`group inline-flex items-stretch border border-accent text-ink hover:bg-accent/10 ${press}`}>
      <span className="caps flex items-center px-6 py-3.5 text-[1.15rem]">{children}</span>
      <span className="flex w-12 items-center justify-center border-l border-accent/60 text-accent">
        <StarMark className="size-6 transition-transform duration-700 ease-settle group-hover:rotate-[51.4deg] group-hover:scale-110" />
      </span>
    </a>
  );
}

export function Ghost({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className={`caps inline-flex items-center border border-rule-strong px-6 py-3.5 text-[1.15rem] text-ink hover:border-ink/60 ${press}`}>
      {children}
    </a>
  );
}

/** A quiet link with an arrow that leans out on hover. */
export function Onward({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="group inline-flex items-center gap-2 border-b border-rule-strong pb-1 text-lg italic text-ink transition-colors duration-500 ease-settle hover:border-ink">
      {children}
      <ArrowUpRight weight="light" className="size-4 transition-transform duration-500 ease-settle group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
}

/** A picture mounted like an engraving: a raised mat, a hairline, square corners. */
export function Mount({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`border border-rule bg-raised p-2 ${className}`}>
      <div className="overflow-hidden border border-rule">{children}</div>
    </div>
  );
}
