// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The art: Doré's Bible engravings, his plates for Milton's Paradise Lost and
// Caravaggio's canvases, as narrow slices in dots: the engravings in ink, the
// paintings in their own colours. The one you point at or
// choose opens and resolves into the picture itself, undithered: an engraving
// as the reader sets it, a painting in its own colours.

import { useState } from "react";
import { Dither } from "../Dither";
import { Mark, Rise } from "../ui";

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
  const [open, setOpen] = useState(3);
  const shown = PIECES[open];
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
        <div className="mt-16 flex h-[min(72vh,46rem)] gap-1.5 overflow-x-auto px-6 md:overflow-visible md:px-12" role="list">
          {PIECES.map((p, i) => {
            const isOpen = i === open;
            const url = `/art/${p.src}.jpg`;
            return (
              <button
                key={p.src}
                type="button"
                role="listitem"
                aria-label={`${p.title}, ${p.by}, ${p.ref}`}
                aria-pressed={isOpen}
                onClick={() => setOpen(i)}
                onMouseEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
                className={`relative min-w-16 shrink-0 overflow-hidden border border-rule bg-raised transition-[flex-grow,flex-basis] duration-700 ease-settle md:shrink ${
                  isOpen ? "basis-[78vw] md:basis-0 md:grow-[7]" : "basis-16 md:basis-0 md:grow"
                }`}
              >
                <Dither src={url} focusY={p.focus} algo="bayer" dot={2} colour={p.painting} className={`absolute inset-0 text-ink transition-opacity duration-700 ease-settle ${isOpen ? "opacity-0" : "opacity-100"}`} />
                <img
                  src={url}
                  alt=""
                  loading="lazy"
                  className={`${p.painting ? "" : "engraving "}absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-settle ${isOpen ? "opacity-100" : "opacity-0"}`}
                  style={{ objectPosition: `50% ${p.focus}%` }}
                />
              </button>
            );
          })}
        </div>
      </Rise>
      <div className="mt-6 px-6 text-center" aria-live="polite">
        <p className="text-xl italic text-ink">{shown.title}</p>
        <p className="caps mt-1 text-[1.05rem] text-muted">
          {shown.by} · {shown.ref}
        </p>
      </div>
    </section>
  );
}
