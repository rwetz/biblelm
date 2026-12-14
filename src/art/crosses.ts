// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Crosses and crucifixes, drawn by hand here as SVG in ink densities like the
// other ornaments (ornaments.ts merges them in) and dithered live. The forms
// are the old heraldic and devotional ones (Latin, Calvary, Celtic, Jerusalem,
// patriarchal, Orthodox, Maltese, flory, formée, crosslet, tau, labarum, and
// two crucifixes), which belong to no one; nothing is traced from a picture.
//
// Each is drawn in one of two inks: carved (a dotted shading inside a solid
// edge, like the budded cross in the sidebar) or engraved (hatched inside a
// heavier edge). `CROSS_INK` says which one the app uses; the compare page
// shows both.

/** Ink density 0..1 as a gray for this scheme. */
type Ink = (density: number) => string;

interface Drawing {
  w: number;
  h: number;
  title: string;
  draw: (k: Ink) => string;
}

export type CrossInk = "carved" | "engraved";

export type CrossName =
  | "cross-calvary"
  | "cross-celtic"
  | "cross-jerusalem"
  | "cross-patriarchal"
  | "cross-orthodox"
  | "cross-maltese"
  | "cross-flory"
  | "cross-formee"
  | "cross-crosslet"
  | "cross-tau"
  | "labarum"
  | "crucifix-orthodox"
  | "crucifix-rayed"
  | "fleuron-cross";

const SERIF = "Georgia, 'Times New Roman', serif";

// ── geometry: every path is absolute M, L, C and Z, so its points can be moved ──

const num = /(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g;
const fix = (n: number) => +n.toFixed(2);
/** Every point of a path through `f`. */
const map = (d: string, f: (x: number, y: number) => [number, number]) => d.replace(num, (_, x, y) => f(+x, +y).map(fix).join(" "));
/** A rectangle as a path. */
const R = (x: number, y: number, w: number, h: number) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
/** A path turned by `deg` about (cx, cy). */
const turn = (d: string, deg: number, cx = 50, cy = 50) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return map(d, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
};
/** One arm drawn pointing up, repeated on all four sides. */
const four = (d: string, cx = 50, cy = 50) => [0, 90, 180, 270].map((a) => turn(d, a, cx, cy)).join(" ");
const shift = (d: string, dx: number, dy = 0) => map(d, (x, y) => [x + dx, y + dy]);
const flipX = (d: string, w: number) => map(d, (x, y) => [w - x, y]);
/** A ring, outer and inner circle, for an even-odd fill. */
const annulus = (cx: number, cy: number, r: number, t: number) =>
  `M${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy} Z M${cx - r + t} ${cy} A${r - t} ${r - t} 0 1 0 ${cx + r - t} ${cy} A${r - t} ${r - t} 0 1 0 ${cx - r + t} ${cy} Z`;

// ── the two inks ────────────────────────────────────────────────────────────

/** The fills each ink needs, once per drawing. */
const defs = (k: Ink) =>
  `<defs><linearGradient id="carve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k(0.92)}"/><stop offset="0.5" stop-color="${k(0.45)}"/><stop offset="1" stop-color="${k(0.82)}"/></linearGradient>` +
  `<pattern id="hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="3.2" fill="${k(0.06)}"/><rect width="1.3" height="3.2" fill="${k(0.9)}"/></pattern></defs>`;

/**
 * A solid shape in the ink: its edge drawn first and twice as wide, then the
 * fill over it, so overlapping parts read as one piece with no seams inside.
 */
const cut = (k: Ink, ink: CrossInk, d: string, edge = ink === "carved" ? 1.4 : 2.2, rule = "nonzero") =>
  `<path d="${d}" fill="none" stroke="${k(1)}" stroke-width="${edge * 2}" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="url(#${ink === "carved" ? "carve" : "hatch"})" fill-rule="${rule}"/>`;

/**
 * The body on the cross, lit pale against it, after the crucifix in
 * ornaments.ts: head at (cx, y), arms along the beam, feet at y + 60.
 */
const corpus = (k: Ink, cx: number, y: number, span = 25, nimbus = false) => {
  const s = (d: string) => shift(d, cx - 40, y - 24);
  const line = `stroke="${k(0.95)}" stroke-width="0.9"`;
  return (
    (nimbus ? `<circle cx="${cx}" cy="${y}" r="7.5" fill="none" stroke="${k(0.95)}" stroke-width="1.2"/>` : "") +
    `<circle cx="${cx}" cy="${y}" r="4.4" fill="${k(0.2)}" stroke="${k(0.95)}" stroke-width="1"/>` +
    `<path d="${s(`M${40 - span} 30 C${40 - span * 0.64} 32 32 31 36 33 L44 33 C48 31 ${40 + span * 0.64} 32 ${40 + span} 30 L${40 + span} 33 C${40 + span * 0.64} 35 48 35 45 37 L44 56 L36 56 L35 37 C32 35 ${40 - span * 0.64} 35 ${40 - span} 33 Z`)}" fill="${k(0.15)}" ${line}/>` +
    `<path d="${s("M35 54 L45 54 L44 62 L36 62 Z")}" fill="${k(0.4)}" stroke="${k(0.95)}" stroke-width="0.8"/>` +
    `<path d="${s("M37 62 L39 84 L41 84 L43 62")}" fill="${k(0.15)}" ${line}/>`
  );
};

/** A fleur at the end of an arm, pointing up from (50, 22). */
const FLEUR =
  "M50 3 C56 9 57 15 50 24 C43 15 44 9 50 3 Z " +
  "M49 25 C44 14 33 12 30 21 C34 17 41 19 45 27 Z " +
  "M51 25 C56 14 67 12 70 21 C66 17 59 19 55 27 Z " +
  R(41, 23, 18, 5);

/** The printer's leaf of the fleuron, for the cross between its leaves. */
const LEAF = "M47 20 C40 9 28 8 22 16 C28 13 34 14 39 19 C33 21 30 25 30 29 C36 25 42 23 47 20 Z";

// ── the drawings, in either ink ───────────────────────────────────────────

const DRAW: Record<CrossName, { w: number; h: number; title: string; draw: (k: Ink, ink: CrossInk) => string }> = {
  // The Latin cross on three steps, for faith, hope and charity.
  "cross-calvary": {
    w: 80,
    h: 100,
    title: "Calvary cross",
    draw: (k, ink) => cut(k, ink, R(35, 5, 10, 68) + R(13, 24, 54, 10)) + cut(k, ink, R(29, 72, 22, 8) + R(21, 80, 38, 8) + R(13, 88, 54, 8)),
  },

  // The high cross of Ireland: the ring round the crossing, a boss on it, a stepped foot.
  "cross-celtic": {
    w: 80,
    h: 100,
    title: "Celtic cross",
    draw: (k, ink) =>
      cut(k, ink, annulus(40, 34, 21, 6), undefined, "evenodd") +
      cut(k, ink, R(33, 4, 14, 76) + R(6, 27, 68, 14)) +
      cut(k, ink, "M24 96 L56 96 L52 80 L28 80 Z") +
      `<circle cx="40" cy="34" r="5" fill="${k(0.25)}" stroke="${k(1)}" stroke-width="1.4"/><circle cx="40" cy="34" r="1.6" fill="${k(1)}"/>` +
      [9, 17, 50, 59, 68].map((y) => `<circle cx="40" cy="${y}" r="1.3" fill="${k(0.1)}"/>`).join(""),
  },

  // The Jerusalem cross: a cross potent with four small crosses in its quarters.
  "cross-jerusalem": {
    w: 100,
    h: 100,
    title: "Jerusalem cross",
    draw: (k, ink) => {
      const small = (cx: number, cy: number) => R(cx - 2.6, cy - 10, 5.2, 20) + R(cx - 10, cy - 2.6, 20, 5.2);
      return (
        cut(k, ink, R(44, 8, 12, 84) + R(8, 44, 84, 12) + R(30, 5, 40, 9) + R(30, 86, 40, 9) + R(5, 30, 9, 40) + R(86, 30, 9, 40)) +
        cut(k, ink, small(26, 26) + small(74, 26) + small(26, 74) + small(74, 74), 1.1)
      );
    },
  },

  // The patriarchal cross: a shorter bar above the beam, for the title.
  "cross-patriarchal": {
    w: 80,
    h: 100,
    title: "Patriarchal cross",
    draw: (k, ink) => cut(k, ink, R(35, 4, 10, 88) + R(21, 17, 38, 9) + R(9, 37, 62, 10) + "M28 96 L52 96 L48 90 L32 90 Z"),
  },

  // The Orthodox cross: the title above, the beam, and the footrest slanting up toward the penitent thief.
  "cross-orthodox": {
    w: 80,
    h: 100,
    title: "Orthodox cross",
    draw: (k, ink) => cut(k, ink, R(35, 4, 10, 92) + R(24, 13, 32, 8) + R(8, 29, 64, 10) + "M16 64 L64 74 L64 83 L16 73 Z"),
  },

  // The Maltese cross: four arrowheads meeting at the centre, eight points for the beatitudes.
  "cross-maltese": {
    w: 100,
    h: 100,
    title: "Maltese cross",
    draw: (k, ink) => cut(k, ink, four("M50 50 L29 6 L50 17 L71 6 Z")),
  },

  // The cross flory: each arm ends in a lily.
  "cross-flory": {
    w: 100,
    h: 100,
    title: "Cross flory",
    draw: (k, ink) => cut(k, ink, R(44, 26, 12, 48) + R(26, 44, 48, 12) + four(FLEUR)) + `<circle cx="50" cy="50" r="3" fill="${k(0.1)}"/>`,
  },

  // The cross formée (pattée): arms narrow at the centre and broad at the ends.
  "cross-formee": {
    w: 100,
    h: 100,
    title: "Cross formée",
    draw: (k, ink) => cut(k, ink, four("M45 46 L34 5 C44 8 56 8 66 5 L55 46 Z") + R(44, 44, 12, 12)),
  },

  // The cross crosslet: each of its four arms crossed again.
  "cross-crosslet": {
    w: 80,
    h: 100,
    title: "Cross crosslet",
    draw: (k, ink) => cut(k, ink, R(35, 5, 10, 90) + R(7, 33, 66, 10) + R(26, 14, 28, 6) + R(16, 24, 6, 28) + R(58, 24, 6, 28) + R(26, 80, 28, 6)),
  },

  // The tau, the cross of Ezekiel's mark (9:4) and of the brazen serpent (Numbers 21:9), with the serpent on it.
  "cross-tau": {
    w: 80,
    h: 100,
    title: "Tau cross with the serpent",
    draw: (k, ink) =>
      cut(k, ink, "M6 12 L74 12 L68 27 L47 29 L49 88 L56 95 L24 95 L31 88 L33 29 L12 27 Z") +
      `<path d="M58 20 C62 30 54 34 40 36 C24 38 24 48 40 50 C56 52 56 62 40 64 C24 66 26 76 40 78 C48 79 50 84 46 88" fill="none" stroke="${k(1)}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M58 20 C62 30 54 34 40 36 C24 38 24 48 40 50 C56 52 56 62 40 64 C24 66 26 76 40 78 C48 79 50 84 46 88" fill="none" stroke="${k(0.2)}" stroke-width="2" stroke-dasharray="2.4 1.6" stroke-linecap="round"/>` +
      `<ellipse cx="57" cy="18" rx="5" ry="3.6" transform="rotate(-20 57 18)" fill="${k(0.2)}" stroke="${k(1)}" stroke-width="1.6"/><circle cx="59" cy="17" r="0.9" fill="${k(1)}"/>`,
  },

  // The labarum: Chi and Rho in a ring, with Alpha and Omega (Revelation 22:13).
  labarum: {
    w: 100,
    h: 100,
    title: "Labarum, Chi-Rho with Alpha and Omega",
    draw: (k, ink) =>
      cut(k, ink, annulus(50, 50, 47, 5), 1.2, "evenodd") +
      cut(k, ink, "M27 20 L35 15 L73 80 L65 85 Z M73 20 L65 15 L27 80 L35 85 Z" + R(45, 10, 10, 80) + "M55 10 C81 10 81 45 55 45 L55 37 C70 37 70 18 55 18 Z") +
      `<text x="19" y="58" text-anchor="middle" font-family="${SERIF}" font-weight="bold" font-size="17" fill="${k(1)}">Α</text>` +
      `<text x="81" y="58" text-anchor="middle" font-family="${SERIF}" font-weight="bold" font-size="17" fill="${k(1)}">Ω</text>`,
  },

  // A crucifix on the Orthodox cross, the body under its title and over the slanting footrest.
  "crucifix-orthodox": {
    w: 80,
    h: 100,
    title: "Orthodox crucifix",
    draw: (k, ink) => cut(k, ink, R(35, 4, 10, 92) + R(25, 9, 30, 8) + R(8, 24, 64, 11) + "M18 81 L62 89 L62 97 L18 89 Z") + corpus(k, 40, 24, 25, true),
  },

  // A crucifix with the light breaking out behind it, on the hill of the skull (John 19:17).
  "crucifix-rayed": {
    w: 80,
    h: 100,
    title: "Crucifix on Golgotha",
    draw: (k, ink) => {
      let rays = "";
      for (let i = 0; i < 24; i++) rays += `<path d="M40 29 L39 ${i % 2 ? 9 : 3} L41 ${i % 2 ? 9 : 3} Z" transform="rotate(${i * 15 + 7.5} 40 29)" fill="${k(i % 2 ? 0.45 : 0.75)}"/>`;
      return (
        rays +
        cut(k, ink, "M4 98 C14 80 66 80 76 98 Z") +
        cut(k, ink, R(35, 5, 10, 82) + R(11, 24, 58, 11)) +
        `<path d="M34 94 C34 87 46 87 46 94 L44 97 L36 97 Z" fill="${k(0.1)}" stroke="${k(1)}" stroke-width="1"/><circle cx="38" cy="92" r="1.1" fill="${k(1)}"/><circle cx="42" cy="92" r="1.1" fill="${k(1)}"/>` +
        corpus(k, 40, 24, 24)
      );
    },
  },

  // A fleuron with a small cross formée between its leaves, for the breaks between sections.
  "fleuron-cross": {
    w: 120,
    h: 40,
    title: "Fleuron with a cross",
    draw: (k, ink) =>
      cut(k, ink, shift(LEAF, -6) + flipX(shift(LEAF, -6), 120), 0.8) +
      [16, 9, 4].map((x, i) => `<circle cx="${x - 4}" cy="20" r="${2.4 - i * 0.7}" fill="${k(0.9 - i * 0.1)}"/><circle cx="${124 - x}" cy="20" r="${2.4 - i * 0.7}" fill="${k(0.9 - i * 0.1)}"/>`).join("") +
      cut(k, ink, four("M58.2 18 L55 3 C58 4 62 4 65 3 L61.8 18 Z", 60, 20) + R(57.5, 17.5, 5, 5), 1),
  },
};

/** Which ink each cross is drawn in, in the app: the preferred side of each pair on the compare page. */
export const CROSS_INK: Record<CrossName, CrossInk> = {
  "cross-calvary": "carved",
  "cross-celtic": "engraved",
  "cross-jerusalem": "carved",
  "cross-patriarchal": "carved",
  "cross-orthodox": "carved",
  "cross-maltese": "engraved",
  "cross-flory": "carved",
  "cross-formee": "carved",
  "cross-crosslet": "carved",
  "cross-tau": "engraved",
  labarum: "carved",
  "crucifix-orthodox": "carved",
  "crucifix-rayed": "carved",
  "fleuron-cross": "carved",
};

/** A cross in a given ink, for the compare page. */
export function crossDrawing(name: CrossName, ink: CrossInk): Drawing {
  const d = DRAW[name];
  return { w: d.w, h: d.h, title: d.title, draw: (k) => defs(k) + d.draw(k, ink) };
}

/** Every cross in the ink the app uses (merged into ORNAMENTS). */
export const CROSSES = Object.fromEntries((Object.keys(DRAW) as CrossName[]).map((n) => [n, crossDrawing(n, CROSS_INK[n])])) as Record<CrossName, Drawing>;

/** The crosses that take turns as the reader's mark, one per book. */
export const READ_CROSSES = [
  "cross",
  "cross-calvary",
  "cross-celtic",
  "cross-jerusalem",
  "cross-flory",
  "cross-patriarchal",
  "cross-formee",
  "cross-orthodox",
  "cross-maltese",
  "cross-crosslet",
  "crucifix-rayed",
  "labarum",
  "crucifix-orthodox",
  "cross-tau",
] as const;
