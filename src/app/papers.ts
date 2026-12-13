// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// More papers. Each theme here is a pair, one paper by day and its ink by
// night, built from three colours a side (the paper, the ink, the one accent)
// so the rest of a palette (cards, borders, the sidebar, the muted ink)
// follows the same rules as Scriptorium's hand-set ones. See src/app/theme.ts
// for the three originals and docs/DESIGN.md for why each is what it is.

import type { Theme } from "@nexis/design";
import { subRosa } from "./theme";

type Side = { bg: string; fg: string; accent: string };

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
/** `a` moved `t` of the way to `b`. */
export const mix = (a: string, b: string, t: number) => {
  const [x, y] = [hex(a), hex(b)];
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};
const alpha = (h: string, a: number) => `rgba(${hex(h).join(",")},${a})`;

const ANSI_LIGHT = ["#a3311d", "#4f7a2e", "#9a6a0b", "#2f5f8a", "#7a3f74", "#2d7470"];
const ANSI_DARK = ["#e5675e", "#8fbf6a", "#d9a94a", "#78a8d6", "#c48fbe", "#6fbcb4"];

type Variant = NonNullable<Theme["variants"]["light"]>;
type Ansi = Variant["terminal"] extends { ansi: infer A } ? A : never;

function variant(s: Side, dark: boolean): Variant {
  const { bg, fg, accent } = s;
  const card = dark ? mix(bg, fg, 0.035) : mix(bg, "#ffffff", 0.45);
  const muted = mix(bg, fg, dark ? 0.08 : 0.07);
  const ansi = dark ? ANSI_DARK : ANSI_LIGHT;
  return {
    colors: {
      background: bg,
      foreground: fg,
      card,
      cardForeground: fg,
      popover: dark ? mix(bg, fg, 0.05) : mix(bg, "#ffffff", 0.6),
      popoverForeground: fg,
      primary: dark ? fg : mix(fg, bg, 0.08),
      primaryForeground: dark ? bg : card,
      secondary: muted,
      secondaryForeground: fg,
      muted,
      mutedForeground: mix(fg, bg, dark ? 0.31 : 0.34),
      accent: mix(bg, fg, dark ? 0.11 : 0.1),
      accentForeground: fg,
      destructive: dark ? "#e5675e" : "#b3261e",
      border: alpha(fg, dark ? 0.1 : 0.14),
      input: alpha(fg, dark ? 0.15 : 0.2),
      ring: accent,
      sidebar: dark ? mix(bg, "#000000", 0.25) : mix(bg, fg, 0.04),
      sidebarForeground: fg,
      sidebarPrimary: accent,
      sidebarPrimaryForeground: dark ? bg : card,
      sidebarAccent: mix(bg, fg, dark ? 0.1 : 0.12),
      sidebarAccentForeground: fg,
      sidebarBorder: alpha(fg, dark ? 0.08 : 0.12),
      sidebarRing: accent,
      radius: "0.5rem",
    },
    terminal: {
      background: bg,
      foreground: fg,
      ansi: [dark ? muted : fg, ...ansi, muted, mix(fg, bg, 0.34), ...ansi.map((c) => mix(c, dark ? "#ffffff" : "#000000", 0.12)), dark ? fg : card] as Ansi,
    },
  };
}

function paper(id: string, name: string, description: string, light: Side, dark: Side): Theme {
  return { id, name, author: "BibleLM", description, variants: { light: variant(light, false), dark: variant(dark, true) } };
}

/** Nocturne by day (bone and gilt), Vellum by night (lamp-brown and rubric). */
export const lamplight = paper(
  "lamplight",
  "Lamplight",
  "Bone and gilt by day, lamp-brown and rubric by night.",
  { bg: "#efeadf", fg: "#1d1a15", accent: "#8a6614" },
  { bg: "#1c1510", fg: "#ecdfc6", accent: "#d9583c" },
);

/** Sub Rosa's colours outside the cabinet: ash on bone, and smoked glass. */
export const ash: Theme = { ...subRosa, id: "ash", name: "Ash", description: "Sub Rosa's ash and brimstone, outside the cabinet." };

/** Neutral greys: newsprint and pencil lead. */
export const graphite = paper(
  "graphite",
  "Graphite",
  "Newsprint by day, pencil lead by night.",
  { bg: "#ecebe7", fg: "#1c1b1a", accent: "#8f2d22" },
  { bg: "#151515", fg: "#e5e3de", accent: "#d9a24a" },
);

/** Cool papers and ultramarine, the costliest blue of the illuminators. */
export const lapis = paper(
  "lapis",
  "Lapis",
  "Linen and ultramarine.",
  { bg: "#eceae4", fg: "#1b1d22", accent: "#2c4a94" },
  { bg: "#0e1118", fg: "#dde1ea", accent: "#8aa4e6" },
);

/** Green-grey paper and copper green. */
export const verdigris = paper(
  "verdigris",
  "Verdigris",
  "Celadon paper and copper green.",
  { bg: "#e6eae2", fg: "#17201b", accent: "#2a6f5b" },
  { bg: "#0c1311", fg: "#d5e1da", accent: "#5fbf9c" },
);

/** Brown wrapping paper and burnt sienna. */
export const umber = paper(
  "umber",
  "Umber",
  "Kraft paper and burnt sienna.",
  { bg: "#e4d8c3", fg: "#271c12", accent: "#7d3a12" },
  { bg: "#17110b", fg: "#e7d8bf", accent: "#cf8a44" },
);

export const PAPERS = [lamplight, ash, graphite, lapis, verdigris, umber];
