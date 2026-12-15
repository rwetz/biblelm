// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Under Home's plate: the verse of the day close up in the space of meaning,
// the verses nearest it lit and joined to it, turning slowly and dithered as
// the heroes are, so it reads as a plate and not a chart. Beside it the verse
// in your translation and its nearest, each a way into the reader. Nothing
// loads until the band is scrolled near.

import { useEffect, useMemo, useRef, useState } from "react";
import { DitherGL } from "@/art/DitherGL";
import { clarity, cloudWorld, mark } from "@/art/ml";
import { loadIndex } from "@/lib/bible";
import { formatRef, type Ref } from "@/lib/canon";
import { useTranslation } from "@/lib/hooks";
import { distinctNear, nearest, useCanon, useLoaded, usePartsSpace, useVectors } from "@/lib/space";
import { useStudy } from "@/store/study";

/** True once the element has come within a screen of the window. */
export function useNear<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    // No observer (an old webview, the tests): draw it now.
    if (typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return [ref, near];
}

export function DayKin({ verse }: { verse: Ref }) {
  const [box, near] = useNear<HTMLElement>();
  return (
    <section ref={box} aria-label="The verse of the day among its kin" className="mx-auto w-full max-w-5xl px-(--gutter) pb-16 pt-6">
      {near && <Constellation verse={verse} />}
    </section>
  );
}

function Constellation({ verse }: { verse: Ref }) {
  const translation = useStudy((s) => s.translation);
  const read = useStudy((s) => s.read);
  const [t] = useTranslation(translation);
  const index = useLoaded(loadIndex);
  const space = usePartsSpace();
  const canon = useCanon();
  const x = useVectors();
  const seed = index?.of(`${verse.book}.${verse.chapter}.${verse.verse}`);
  const kin = useMemo(() => {
    if (!x || !canon || !index || !t || seed === undefined) return [];
    const at = (k: { verse: number }) => { const r = index.ref(k.verse); const text = t.verse(r)?.text; return text ? { ...r, text } : undefined; };
    return distinctNear(nearest(x, seed, 20, (j) => !!canon[j]), at, verse, 8);
  }, [x, canon, seed, index, t, verse]);
  if (!index || !space || !canon || !t || seed === undefined) return <div className="h-80" />;
  const p = space.proj;
  const c = [p[seed * 3], p[seed * 3 + 1], p[seed * 3 + 2]];
  const Z = 5;
  const near = (i: number): [number, number, number] => [(p[i * 3] - c[0]) * Z, (p[i * 3 + 1] - c[1]) * Z, (p[i * 3 + 2] - c[2]) * Z];
  const label = (i: number) => formatRef(index.ref(i));
  const text = (i: number) => t.verse(index.ref(i))?.text ?? "";
  // The verse of the day to the end of its sentence (Romans 8:38 runs on into 8:39), three verses more at most.
  let last = verse.verse;
  let said = text(seed);
  while (!/[.?!]["')\u2019]*\s*$/.test(said) && last < verse.verse + 3) {
    const more = t.verse({ ...verse, verse: last + 1 })?.text;
    if (!more) break;
    said += " " + more;
    last++;
  }
  const shown: Ref = last > verse.verse ? { ...verse, verseEnd: last } : verse;

  return (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_20rem]">
      <DitherGL
        label="The verse of the day among the verses nearest it in meaning"
        className="h-80"
        dot={2}
        gain={2}
        spin={0.08}
        deps={[space, seed]}
        build={(T) => {
          // Only the neighbourhood: the 700 verses nearest it on the drawing, so it reads as stars, not haze.
          const shifted = new Float32Array(p.length);
          const d: [number, number][] = [];
          for (let i = 0; i < p.length / 3; i++) {
            const q = near(i);
            shifted.set(q, i * 3);
            if (canon[i]) d.push([q[0] ** 2 + q[1] ** 2 + q[2] ** 2, i]);
          }
          const mask = new Uint8Array(canon.length);
          for (const [, i] of d.sort((a, b) => a[0] - b[0]).slice(0, 700)) mask[i] = 1;
          return cloudWorld(T, shifted, 3, mask, { size: 0.05, opacity: 0.7, z: 3.2 });
        }}
        overlay={(ctx, to, _w, _h, accent, ink) => {
          const s0 = to(0, 0, 0);
          kin.forEach((k, n) => {
            const s = to(...near(k.verse));
            if (!s || !s0) return;
            ctx.globalAlpha = 0.45 * clarity(n, kin.length);
            ctx.strokeStyle = ink;
            ctx.beginPath();
            ctx.moveTo(s0[0], s0[1]);
            ctx.lineTo(s[0], s[1]);
            ctx.stroke();
            ctx.globalAlpha = 1;
            mark(ctx, s[0], s[1], ink, 2.5, n < 5 ? label(k.verse) : undefined);
          });
          if (s0) mark(ctx, s0[0], s0[1], accent, 5);
        }}
      />
      <div className="space-y-4">
        <button type="button" onClick={() => read(verse, { select: true })} className="block space-y-1 text-left">
          <span className="block font-garamond text-xs uppercase tracking-[0.16em] text-muted-foreground">The verse of the day, {formatRef(shown)}</span>
          <span className="block font-garamond text-lg leading-snug hover:text-brand">{said}</span>
        </button>
        <div className="space-y-1">
          <p className="font-garamond text-sm italic text-muted-foreground">Around it, the verses nearest in meaning:</p>
          {kin.slice(0, 5).map((k, n) => (
            <button key={k.verse} type="button" onClick={() => read(index.ref(k.verse), { select: true })} className="block font-garamond text-base hover:text-brand" style={{ opacity: clarity(n, 5) }}>
              {label(k.verse)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
