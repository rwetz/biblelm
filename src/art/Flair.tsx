// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Holy-day flair: on the days src/lib/holidays.ts names, the whole app takes
// that day's accent (styles.css, `data-holiday` on <html>) and one small
// drawing over everything, never catching the mouse: snow and holly at
// Christmas, the star crossing the sky at Epiphany, the world gone grey on
// Good Friday, sunrise at Easter, tongues of fire at Pentecost, bats under a
// moon on All Hallows' Eve, a row of vigil lights on All Souls'. A deliberate
// exception to the one accent (docs/DESIGN.md, As built: holy-day flair).
// Still when the system asks for less motion or the battery is saved.

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { now } from "@/lib/clock";
import { holyDayFor, type HolyDayId } from "@/lib/holidays";
import { useStudy } from "@/store/study";

/** Today's holy day, if the app is dressed for one: following the pretend date and the hour. */
export function useHolyDay() {
  const pretend = useStudy((s) => (s.devMode ? s.devDate : null));
  const on = useStudy((s) => s.flair);
  const subRosa = useStudy((s) => s.subRosa);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 600_000);
    return () => clearInterval(timer);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const day = useMemo(() => holyDayFor(now()), [pretend, tick]);
  // Under the rose only All Hallows' Eve, which suits it.
  if (!on || !day || (subRosa && day.id !== "all-hallows-eve")) return null;
  return day;
}

export function HolyDayFlair() {
  const day = useHolyDay();
  useEffect(() => {
    const root = document.documentElement;
    if (day) root.dataset.holiday = day.id;
    else delete root.dataset.holiday;
    return () => void delete root.dataset.holiday;
  }, [day]);
  if (!day) return null;
  const Scene = SCENES[day.id];
  return (
    <div className="holiday-flair" aria-hidden="true" data-flair={day.id}>
      <Scene />
    </div>
  );
}

// ── Pieces ──────────────────────────────────────────────────────────────

/** A small seeded random, so the particles stand where they stood last time. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Glyph = (p: { k: number }) => ReactNode;
const svg = (children: ReactNode, view = "0 0 24 24") => (
  <svg viewBox={view} width="100%" height="100%" fill="currentColor">{children}</svg>
);

const G = {
  snow: ({ k }: { k: number }) =>
    k % 3 === 0
      ? svg(<g stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">{[0, 60, 120].map((r) => <line key={r} x1={12} y1={3} x2={12} y2={21} transform={`rotate(${r} 12 12)`} />)}</g>)
      : svg(<circle cx={12} cy={12} r={6} />),
  coin: () => svg(<><circle cx={12} cy={12} r={10} /><circle cx={12} cy={12} r={7} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={1.2} /></>),
  heart: () => svg(<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.3 3 4.5 6.6 4.5c2.2 0 3.7 1.3 5.4 3.3 1.7-2 3.2-3.3 5.4-3.3 3.6 0 5.7 3.8 4.2 7.3C19.5 16.4 12 21 12 21z" />),
  shamrock: () => svg(<><circle cx={12} cy={7} r={4.6} /><circle cx={7.2} cy={13.4} r={4.6} /><circle cx={16.8} cy={13.4} r={4.6} /><path d="M12 13 Q13 18 16 22" stroke="currentColor" strokeWidth={1.6} fill="none" /></>),
  leaf: () => svg(<path d="M12 2 L14 7 L19 5 L17 10 L22 12 L17 14 L19 19 L14 17 L12 22 L10 17 L5 19 L7 14 L2 12 L7 10 L5 5 L10 7 Z" />),
  flame: () => svg(<path d="M12 2 C16 7 19 10 19 14.5 A7 7 0 0 1 5 14.5 C5 11 7.5 9 9 6 C9.6 8.6 11 9.6 12 10 C12.6 7.6 12.6 5 12 2 Z" />),
  confetti: ({ k }: { k: number }) => svg(k % 2 ? <rect x={6} y={2} width={12} height={20} rx={1} /> : <circle cx={12} cy={12} r={8} />),
  petal: () => svg(<path d="M12 2 C18 6 19 14 12 22 C5 14 6 6 12 2 Z" />),
  mote: () => svg(<circle cx={12} cy={12} r={5} />),
  sparkle: () => svg(<path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" />),
};

/**
 * Particles falling (or rising) across the window, each its own size,
 * speed, sway and turn. `colors` are CSS colours, taken in turn.
 */
function Drift({ glyph: Glyph, count, seed, up = false, size = [8, 16], speed = [16, 30], colors, opacity = 0.7, spin = 360 }: {
  glyph: Glyph;
  count: number;
  seed: number;
  up?: boolean;
  size?: [number, number];
  speed?: [number, number];
  colors: string[];
  opacity?: number;
  spin?: number;
}) {
  const parts = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, (_, k) => ({
      k,
      x: r() * 100,
      y: r() * 100,
      s: size[0] + r() * (size[1] - size[0]),
      d: speed[0] + r() * (speed[1] - speed[0]),
      delay: r(),
      sway: (r() - 0.5) * 80,
      rot: (r() - 0.5) * 2 * spin,
      c: colors[k % colors.length],
      o: opacity * (0.55 + r() * 0.45),
    }));
  }, [count, seed, size, speed, colors, opacity, spin]);
  return (
    <>
      {parts.map((p) => (
        <span
          key={p.k}
          className={up ? "flair-p flair-up" : "flair-p flair-down"}
          style={{ left: `${p.x}%`, "--y": `${p.y}%`, "--s": `${p.s}px`, "--d": `${p.d}s`, "--delay": `${-p.delay * p.d}s`, "--sway": `${p.sway}px`, "--r": `${p.rot}deg`, color: p.c, opacity: p.o } as CSSProperties}
        >
          <Glyph k={p.k} />
        </span>
      ))}
    </>
  );
}

/** Points of light that come and go where they stand, within a band of the window (percent). */
function Twinkles({ count, seed, colors, band = [4, 40], size = [6, 14] }: { count: number; seed: number; colors: string[]; band?: [number, number]; size?: [number, number] }) {
  const parts = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, (_, k) => ({ k, x: 2 + r() * 96, y: band[0] + r() * (band[1] - band[0]), s: size[0] + r() * (size[1] - size[0]), d: 2.5 + r() * 4, delay: r() * 6, c: colors[k % colors.length] }));
  }, [count, seed, colors, band, size]);
  return (
    <>
      {parts.map((p) => (
        <span key={p.k} className="flair-twinkle" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, color: p.c, "--d": `${p.d}s`, "--delay": `${-p.delay}s` } as CSSProperties}>
          {G.sparkle()}
        </span>
      ))}
    </>
  );
}

/** A soft wash of colour from one edge. */
const Glow = ({ at, color, strength = 0.18, className }: { at: string; color: string; strength?: number; className?: string }) => (
  <div className={`flair-fill ${className ?? ""}`} style={{ background: `radial-gradient(${at}, color-mix(in oklab, ${color} ${Math.round(strength * 100)}%, transparent), transparent 70%)` }} />
);

/** The world through a filter: grey on Good Friday and Holy Saturday, ashen on Ash Wednesday. */
const Veil = ({ filter }: { filter: string }) => <div className="flair-fill flair-veil" style={{ backdropFilter: filter, WebkitBackdropFilter: filter }} />;

// ── The ornaments ───────────────────────────────────────────────────────

const HOLLY_LEAF = "M0 0 L6 -5 L9 -2 L14 -8 L17 -3 L23 -9 L26 -3 L32 -7 L33 -1 L40 0 L33 1 L32 7 L26 3 L23 9 L17 3 L14 8 L9 2 L6 5 Z";

function Holly({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 70" className={className}>
      <g transform="translate(50 30) rotate(-160)">
        <path d={HOLLY_LEAF} fill="var(--flair-b)" />
        <line x1={2} y1={0} x2={38} y2={0} stroke="rgba(0,0,0,0.3)" strokeWidth={1} />
      </g>
      <g transform="translate(50 30) rotate(-20)">
        <path d={HOLLY_LEAF} fill="var(--flair-b)" />
        <line x1={2} y1={0} x2={38} y2={0} stroke="rgba(0,0,0,0.3)" strokeWidth={1} />
      </g>
      <g transform="translate(50 30) rotate(80) scale(0.8)">
        <path d={HOLLY_LEAF} fill="var(--flair-b)" opacity={0.85} />
      </g>
      {[[46, 30], [54, 31], [50, 23]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r={4.6} fill="var(--flair-c)" />
          <circle cx={x - 1.4} cy={y - 1.4} r={1.2} fill="rgba(255,255,255,0.6)" />
        </g>
      ))}
    </svg>
  );
}

/** A long-rayed star with a glow, for the night before Christmas and the Magi's road. */
function Star({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={style}>
      <div className="flair-star-glow" />
      <svg viewBox="-50 -50 100 100" className="flair-star-rays">
        <path d="M0 -48 L3 -3 L48 0 L3 3 L0 48 L-3 3 L-48 0 L-3 -3 Z" fill="var(--flair-a)" />
        <path d="M0 -22 L2 -2 L22 0 L2 2 L0 22 L-2 2 L-22 0 L-2 -2 Z" fill="var(--flair-a)" transform="rotate(45)" opacity={0.8} />
        <circle r={3.2} fill="var(--flair-a)" />
      </svg>
    </div>
  );
}

function PalmFrond({ className }: { className: string }) {
  // A stem curving up and over, leaflets on both sides growing shorter toward the tip.
  const leaflets = Array.from({ length: 22 }, (_, i) => {
    const t = i / 21;
    const x = 10 + 150 * t, y = 220 - 200 * t + 60 * t * t;
    const len = 46 * (1 - t * 0.75);
    const ang = -50 + 70 * t;
    return { i, x, y, len, ang };
  });
  return (
    <svg viewBox="0 0 200 240" className={className}>
      <path d="M10 220 Q 85 60 160 80" fill="none" stroke="var(--flair-b)" strokeWidth={3} strokeLinecap="round" />
      {leaflets.map((l) => (
        <g key={l.i} transform={`translate(${l.x} ${l.y})`} stroke="var(--flair-b)" strokeWidth={2.2} strokeLinecap="round">
          <line x1={0} y1={0} x2={l.len * Math.cos(((l.ang - 70) * Math.PI) / 180)} y2={l.len * Math.sin(((l.ang - 70) * Math.PI) / 180)} />
          <line x1={0} y1={0} x2={l.len * Math.cos(((l.ang + 40) * Math.PI) / 180)} y2={l.len * Math.sin(((l.ang + 40) * Math.PI) / 180)} />
        </g>
      ))}
    </svg>
  );
}

function Lily({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 80 160" className={className}>
      <path d="M40 160 Q38 110 42 60" stroke="var(--flair-b)" strokeWidth={3} fill="none" />
      <path d="M41 120 Q60 108 66 90 Q50 98 41 112" fill="var(--flair-b)" />
      <path d="M40 92 Q22 84 16 66 Q32 72 40 84" fill="var(--flair-b)" />
      <g fill="var(--flair-a)">
        <path d="M42 62 Q26 48 18 22 Q34 30 44 54 Z" />
        <path d="M42 62 Q58 48 66 22 Q50 30 40 54 Z" />
        <path d="M42 62 Q36 36 42 10 Q48 36 42 62 Z" />
      </g>
      <g stroke="var(--flair-c)" strokeWidth={1.2}>
        <line x1={42} y1={50} x2={36} y2={34} />
        <line x1={42} y1={50} x2={48} y2={34} />
      </g>
    </svg>
  );
}

function Bats() {
  const bats = useMemo(() => {
    const r = seeded(31);
    return Array.from({ length: 5 }, (_, k) => ({ k, y: 6 + r() * 30, d: 22 + r() * 18, delay: r() * 40, s: 16 + r() * 12 }));
  }, []);
  return (
    <>
      {bats.map((b) => (
        <span key={b.k} className="flair-across" style={{ top: `${b.y}%`, width: b.s, height: b.s, "--d": `${b.d}s`, "--delay": `${-b.delay}s` } as CSSProperties}>
          <span className="flair-bob">
            <svg viewBox="0 0 40 20" width="100%" height="100%" className="flair-flap" fill="var(--flair-c)">
              <path d="M20 8 C18 5 16 5 15 7 C12 2 6 1 0 4 C4 6 5 9 4 12 C8 10 11 11 13 14 C15 11 17 11 20 14 C23 11 25 11 27 14 C29 11 32 10 36 12 C35 9 36 6 40 4 C34 1 28 2 25 7 C24 5 22 5 20 8 Z" />
            </svg>
          </span>
        </span>
      ))}
    </>
  );
}

function Moon() {
  return (
    <svg viewBox="0 0 60 60" className="flair-moon">
      <defs>
        <mask id="flair-crescent">
          <rect width={60} height={60} fill="white" />
          <circle cx={38} cy={24} r={20} fill="black" />
        </mask>
      </defs>
      <circle cx={30} cy={30} r={22} fill="var(--flair-a)" mask="url(#flair-crescent)" />
    </svg>
  );
}

/** A row of vigil lights along the foot of the window. */
function Votives({ count = 9 }: { count?: number }) {
  return (
    <div className="flair-votives">
      {Array.from({ length: count }, (_, k) => (
        <span key={k} className="flair-votive" style={{ "--delay": `${-(k * 0.37) % 1.3}s` } as CSSProperties}>
          <svg viewBox="0 0 20 34" width="100%" height="100%">
            <path className="flair-votive-flame" d="M10 2 C13 7 14 9 14 11.5 A4 4 0 0 1 6 11.5 C6 9 7 7 10 2 Z" fill="var(--flair-a)" />
            <rect x={3} y={15} width={14} height={18} rx={2} fill="var(--flair-b)" opacity={0.75} />
            <rect x={3} y={15} width={14} height={3} rx={1} fill="var(--flair-c)" opacity={0.6} />
          </svg>
        </span>
      ))}
    </div>
  );
}

function AshCross() {
  return (
    <svg viewBox="0 0 60 60" className="flair-ash">
      <defs>
        <filter id="flair-smudge" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} />
          <feDisplacementMap in="SourceGraphic" scale={6} />
          <feGaussianBlur stdDeviation={0.8} />
        </filter>
      </defs>
      <g filter="url(#flair-smudge)" stroke="var(--flair-a)" strokeLinecap="round" fill="none">
        <path d="M30 8 Q31 30 29 52" strokeWidth={9} />
        <path d="M12 24 Q30 22 48 25" strokeWidth={8} />
      </g>
    </svg>
  );
}

/** Mardi Gras beads swagged under the title bar, two strands in purple, green and gold. */
function Beads() {
  const strand = (y0: number, sag: number, offset: number, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      return { key: `${offset}-${i}`, x: t * 100, y: y0 + sag * 4 * t * (1 - t), c: ["var(--flair-a)", "var(--flair-b)", "var(--flair-c)"][(i + offset) % 3] };
    });
  return (
    <div className="flair-beads">
      {[...strand(4, 26, 0, 72), ...strand(2, 14, 1, 64)].map((b) => (
        <span key={b.key} className="flair-bead" style={{ left: `${b.x}%`, top: b.y, background: b.c }} />
      ))}
    </div>
  );
}

/** The crown of twelve stars (Revelation 12:1) over the top of the window. */
function TwelveStars() {
  return (
    <div className="flair-crown">
      {Array.from({ length: 12 }, (_, i) => {
        const a = Math.PI * (0.08 + (0.84 * i) / 11);
        return (
          <span key={i} className="flair-twinkle" style={{ left: `${50 - 46 * Math.cos(a)}%`, top: `${70 - 60 * Math.sin(a)}%`, width: 14, height: 14, color: "var(--flair-a)", "--d": "3.6s", "--delay": `${-i * 0.3}s` } as CSSProperties}>
            {G.sparkle()}
          </span>
        );
      })}
    </div>
  );
}

/** Rays of light from a point, turning very slowly. */
const Rays = ({ at, className }: { at: string; className?: string }) => <div className={`flair-rays ${className ?? ""}`} style={{ "--at": at } as CSSProperties} />;

// ── The days ────────────────────────────────────────────────────────────

const A = "var(--flair-a)", B = "var(--flair-b)", C = "var(--flair-c)";

const SCENES: Record<HolyDayId, () => ReactNode> = {
  "christmas-eve": () => (
    <>
      <Glow at="ellipse at 85% 0%" color={B} strength={0.22} />
      <Star className="flair-star" />
      <Drift glyph={G.snow} count={16} seed={24} colors={[A]} size={[3, 7]} speed={[22, 40]} opacity={0.6} spin={90} />
    </>
  ),
  christmas: () => (
    <>
      <Drift glyph={G.snow} count={34} seed={25} colors={[A]} size={[3, 9]} speed={[16, 32]} opacity={0.75} spin={120} />
      <Holly className="flair-corner flair-corner-tr" />
    </>
  ),
  "new-year": () => (
    <>
      <Drift glyph={G.confetti} count={26} seed={1} colors={[A, B, C]} size={[4, 8]} speed={[12, 22]} opacity={0.8} spin={720} />
      <Twinkles count={10} seed={2} colors={[A, B]} />
    </>
  ),
  epiphany: () => (
    <>
      <div className="flair-journey"><Star className="flair-star flair-star-small" /></div>
      <Twinkles count={14} seed={6} colors={[B]} size={[4, 8]} band={[3, 30]} />
    </>
  ),
  candlemas: () => (
    <>
      <Glow at="ellipse at 50% 110%" color={A} strength={0.25} className="flair-flicker" />
      <Twinkles count={12} seed={202} colors={[A, B]} band={[55, 95]} size={[10, 22]} />
    </>
  ),
  valentine: () => <Drift glyph={G.heart} up count={16} seed={214} colors={[A, B]} size={[8, 16]} speed={[18, 30]} opacity={0.6} spin={40} />,
  "mardi-gras": () => (
    <>
      <Beads />
      <Drift glyph={G.confetti} count={28} seed={47} colors={[A, B, C]} size={[4, 9]} speed={[12, 22]} opacity={0.8} spin={720} />
    </>
  ),
  "ash-wednesday": () => (
    <>
      <Veil filter="saturate(0.35)" />
      <AshCross />
    </>
  ),
  "rose-sunday": () => (
    <>
      <Glow at="ellipse at 50% -10%" color={A} strength={0.18} />
      <Drift glyph={G.petal} count={12} seed={3} colors={[A, B]} size={[7, 12]} speed={[22, 36]} opacity={0.55} />
    </>
  ),
  "st-patrick": () => <Drift glyph={G.shamrock} count={16} seed={317} colors={[A, B]} size={[10, 18]} speed={[20, 34]} opacity={0.6} spin={200} />,
  annunciation: () => (
    <>
      <div className="flair-fill flair-beam" />
      <Lily className="flair-corner flair-corner-br flair-lily" />
    </>
  ),
  "palm-sunday": () => (
    <>
      <PalmFrond className="flair-frond flair-frond-l" />
      <PalmFrond className="flair-frond flair-frond-r" />
    </>
  ),
  "holy-thursday": () => <Glow at="ellipse at 50% 120%" color={A} strength={0.3} className="flair-flicker" />,
  "good-friday": () => {
    // "There was darkness over all the land unto the ninth hour" (Matthew 27:45): deepest from noon to three.
    const h = now().getHours();
    return (
      <>
        <Veil filter="grayscale(0.92)" />
        <div className="flair-fill flair-dark" style={{ opacity: h >= 12 && h < 15 ? 0.55 : 0.28 }} />
      </>
    );
  },
  "holy-saturday": () => {
    // The Vigil begins after nightfall: one candle in the dark.
    const vigil = now().getHours() >= 19;
    return (
      <>
        <Veil filter="grayscale(0.85)" />
        <div className="flair-fill flair-dark" style={{ opacity: 0.18 }} />
        {vigil && <Votives count={1} />}
      </>
    );
  },
  easter: () => (
    <>
      <Rays at="50% 0%" />
      <Glow at="ellipse at 50% -10%" color={A} strength={0.28} />
      <Drift glyph={G.mote} up count={14} seed={4} colors={[A, B]} size={[3, 6]} speed={[18, 30]} opacity={0.6} spin={0} />
      <Lily className="flair-corner flair-corner-br flair-lily" />
    </>
  ),
  pentecost: () => (
    <>
      <Glow at="ellipse at 50% 115%" color={A} strength={0.24} />
      <Drift glyph={G.flame} up count={14} seed={50} colors={[A, B, C]} size={[10, 18]} speed={[12, 22]} opacity={0.65} spin={20} />
    </>
  ),
  assumption: () => (
    <>
      <Glow at="ellipse at 50% -10%" color={A} strength={0.2} />
      <Drift glyph={G.mote} up count={16} seed={815} colors={[A, B]} size={[3, 6]} speed={[20, 34]} opacity={0.6} spin={0} />
      <Twinkles count={8} seed={816} colors={[B]} band={[3, 22]} size={[6, 10]} />
    </>
  ),
  "all-hallows-eve": () => (
    <>
      <Glow at="ellipse at 50% 120%" color={B} strength={0.22} className="flair-flicker" />
      <Moon />
      <Bats />
    </>
  ),
  "all-saints": () => (
    <>
      <Glow at="ellipse at 50% -20%" color={A} strength={0.22} />
      <Twinkles count={22} seed={1101} colors={[A, B]} band={[3, 45]} />
    </>
  ),
  "all-souls": () => (
    <>
      <div className="flair-fill flair-dark" style={{ opacity: 0.14 }} />
      <Votives />
    </>
  ),
  thanksgiving: () => <Drift glyph={G.leaf} count={18} seed={1126} colors={[A, B, C]} size={[11, 19]} speed={[16, 28]} opacity={0.7} spin={540} />,
  "st-nicholas": () => (
    <>
      <Drift glyph={G.coin} count={9} seed={1206} colors={[A]} size={[9, 14]} speed={[14, 24]} opacity={0.75} spin={0} />
      <Twinkles count={6} seed={1207} colors={[A]} band={[5, 35]} size={[5, 9]} />
    </>
  ),
  immaculate: () => (
    <>
      <Glow at="ellipse at 50% -10%" color={A} strength={0.2} />
      <TwelveStars />
    </>
  ),
  guadalupe: () => (
    <>
      <Rays at="0% 50%" className="flair-rays-side" />
      <Rays at="100% 50%" className="flair-rays-side" />
      <Twinkles count={18} seed={1212} colors={[B]} band={[5, 90]} size={[5, 10]} />
    </>
  ),
};
