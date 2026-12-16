// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The art: Doré's Bible engravings, his plates for Milton's Paradise Lost and
// Caravaggio's canvases, as narrow slices in dots: the engravings in ink, the
// paintings in their own colours. The one you point at or choose opens, and
// the picture itself comes through its dots in Bayer order and settles from a
// slight zoom; the one it leaves goes back to dots the same way, and the
// slices either side drift as the choice moves.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, m } from "motion/react";
import { BAYER8 } from "@/art/dither";
import { Dither } from "../Dither";
import { Mark, Rise, SETTLE } from "../ui";

/**
 * Seventeen masks of the 8 by 8 Bayer screen, each showing the dots under its
 * level, played in turn as keyframes: the picture arrives, and leaves, in the
 * same ordered dots the slices are printed in. Two CSS pixels a dot, as the
 * slices are. Made once, in the browser.
 */
function bayerKeyframes(): string {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 16;
  const ctx = cv.getContext("2d")!;
  const masks: string[] = [];
  for (let k = 0; k <= 16; k++) {
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = "#000";
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) if (BAYER8[y * 8 + x] < k * 4) ctx.fillRect(x * 2, y * 2, 2, 2);
    masks.push(cv.toDataURL());
  }
  const frames = (order: string[]) =>
    order.map((u, k) => `${((k / 16) * 100).toFixed(2)}%{-webkit-mask-image:url(${u});mask-image:url(${u})}`).join("");
  return `@keyframes art-in{${frames(masks)}}@keyframes art-out{${frames([...masks].reverse())}}`;
}

let keyed = false;
function useBayerKeyframes() {
  useEffect(() => {
    if (keyed) return;
    keyed = true;
    const style = document.createElement("style");
    style.textContent = bayerKeyframes();
    document.head.append(style);
  }, []);
}

type Piece = { src: string; title: string; by: string; ref: string; focus: number; painting?: boolean };

const PIECES: Piece[] = [
  { src: "dore-021", title: "Jacob's Dream", by: "Gustave Doré", ref: "Genesis 28", focus: 35 },
  { src: "caravaggio-matthew", title: "The Calling of Saint Matthew", by: "Caravaggio", ref: "Matthew 9:9", focus: 45, painting: true },
  { src: "pl-01", title: "The Fall of the Rebel Angels", by: "Doré, for Milton's Paradise Lost", ref: "Paradise Lost, Book I", focus: 25 },
  { src: "dore-007", title: "The Deluge", by: "Gustave Doré", ref: "Genesis 8", focus: 45 },
  { src: "caravaggio-taking", title: "The Taking of Christ", by: "Caravaggio", ref: "Matthew 26:49", focus: 40, painting: true },
  { src: "pl-12", title: "Satan's Flight Toward the Light", by: "Doré, for Milton's Paradise Lost", ref: "Paradise Lost, Book III", focus: 45 },
  { src: "caravaggio-paul", title: "The Conversion on the Way to Damascus", by: "Caravaggio", ref: "Acts 9:3", focus: 50, painting: true },
  { src: "dore-237", title: "The Vision of Death", by: "Gustave Doré", ref: "Revelation 6", focus: 40 },
];

export function Gallery() {
  useBayerKeyframes();
  const [open, setOpen] = useState(3);
  const [left, setLeft] = useState<number | null>(null);
  const shown = PIECES[open];
  const row = useRef<HTMLDivElement>(null);
  const [openW, setOpenW] = useState<number | null>(null);

  // Every picture is laid out at the open slice's width and centred in its
  // slice, which is a window on it: opening widens the window instead of
  // rescaling the picture, and the dots never need redrawing.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const cs = getComputedStyle(el);
      const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const wide = window.matchMedia("(min-width: 768px)").matches;
      const gaps = parseFloat(cs.columnGap || "0") * (PIECES.length - 1);
      setOpenW(wide ? ((inner - gaps) * 7) / (7 + PIECES.length - 1) : window.innerWidth * 0.78);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const choose = (i: number) => {
    if (i === open) return;
    setLeft(open);
    setOpen(i);
  };

  return (
    <section id="art" className="py-32 md:py-44">
      <Rise className="mx-auto max-w-[62rem] px-6 text-center">
        <Mark n="III" className="justify-center">
          The art
        </Mark>
        <h2 className="mt-6 text-[clamp(2.2rem,4vw,3.5rem)] leading-[1.08] text-ink">
          Engravings and old masters, <em>each beside the passage it shows.</em>
        </h2>
        <p className="mx-auto mt-6 max-w-[44rem] text-xl italic leading-relaxed text-muted">
          All 241 of Doré's Bible plates, paintings by Caravaggio, Rembrandt and John Martin, and Doré's engravings for Milton's Paradise Lost. Every one public domain or CC0.
        </p>
      </Rise>
      <Rise delay={0.15}>
        <div ref={row} className="mt-16 flex h-[min(72vh,46rem)] gap-1.5 overflow-x-auto px-6 md:overflow-visible md:px-12" role="list">
          {PIECES.map((p, i) => {
            const isOpen = i === open;
            const url = `/art/${p.src}.jpg`;
            // Pictures either side lean away from the open one, a little more
            // the nearer they are, and drift back as the choice moves past.
            const lean = isOpen ? 0 : Math.sign(i - open) * (5 - Math.min(3, Math.abs(i - open)));
            const frame: CSSProperties = {
              width: openW ? `${openW}px` : "100%",
              transform: `translateX(calc(-50% + ${lean}%))`,
            };
            return (
              <button
                key={p.src}
                type="button"
                role="listitem"
                aria-label={`${p.title}, ${p.by}, ${p.ref}`}
                aria-pressed={isOpen}
                onClick={() => choose(i)}
                onMouseEnter={() => choose(i)}
                onFocus={() => choose(i)}
                className={`relative min-w-16 shrink-0 overflow-hidden border border-rule bg-raised transition-[flex-grow,flex-basis] duration-[900ms] ease-settle md:shrink ${
                  isOpen ? "basis-[78vw] md:basis-0 md:grow-[7]" : "basis-16 md:basis-0 md:grow"
                }`}
              >
                <div className="art-frame absolute inset-y-0 left-1/2" style={frame}>
                  <Dither src={url} focusY={p.focus} algo="bayer" dot={2} colour={p.painting} className="absolute inset-0 text-ink" />
                  <img
                    src={url}
                    alt=""
                    loading="lazy"
                    className={`${p.painting ? "" : "engraving "}absolute inset-0 h-full w-full object-cover transition-transform duration-[1600ms] ease-settle ${
                      isOpen ? "art-in scale-100" : i === left ? "art-out scale-[1.06]" : "invisible scale-[1.06]"
                    }`}
                    style={{ objectPosition: `50% ${p.focus}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </Rise>
      <div className="mt-6 grid h-20 place-items-start justify-center overflow-hidden px-6 text-center" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={shown.src}
            initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
            transition={{ duration: 0.45, ease: SETTLE }}
          >
            <p className="text-xl italic text-ink">{shown.title}</p>
            <p className="caps mt-1 text-[1.05rem] text-muted">
              {shown.by} · {shown.ref}
            </p>
          </m.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
