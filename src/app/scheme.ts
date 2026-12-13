// The schemes as one choice. Each is a theme and a mode: Vellum and Nocturne
// are Scriptorium's light and dark, Gesso and Tenebrae are Tenebrae's, and
// the papers (src/app/papers.ts) add five more pairs. Sub Rosa's own theme is
// not here: it comes with the mode (src/app/subrosa.ts); Ash and Smoke are
// its colours to keep outside it.

import { type Theme, useTheme } from "@nexis/design";
import { ash, graphite, lamplight, lapis, umber, verdigris } from "./papers";
import { SCRIPTORIUM_ID, scriptorium, TENEBRAE_ID, tenebrae } from "./theme";

export type Scheme =
  | "vellum" | "nocturne" | "bone" | "lamplit" | "gesso" | "tenebrae" | "ash" | "smoke"
  | "newsprint" | "graphite" | "linen" | "lapis" | "celadon" | "verdigris" | "kraft" | "umber";

export interface SchemeDef {
  id: Scheme;
  label: string;
  blurb: string;
  theme: Theme;
  mode: "light" | "dark";
}

const pair = (theme: Theme, light: [Scheme, string, string], dark: [Scheme, string, string]): SchemeDef[] => [
  { id: light[0], label: light[1], blurb: light[2], theme, mode: "light" },
  { id: dark[0], label: dark[1], blurb: dark[2], theme, mode: "dark" },
];

/** Light and dark of each theme side by side: the picker's columns. */
export const SCHEMES: SchemeDef[] = [
  ...pair(scriptorium, ["vellum", "Vellum", "Parchment and rubric red"], ["nocturne", "Nocturne", "Lamp-black and gilt"]),
  ...pair(lamplight, ["bone", "Bone", "Nocturne by day: bone and gilt"], ["lamplit", "Lamplit", "Vellum by night: lamp-brown and rubric"]),
  ...pair(tenebrae, ["gesso", "Gesso", "Tenebrae by day: a primed canvas, umber and vermilion"], ["tenebrae", "Tenebrae", "Caravaggio's dark and vermilion, for the paintings"]),
  ...pair(ash, ["ash", "Ash", "Sub Rosa by day: ash on bone and brimstone"], ["smoke", "Smoke", "Sub Rosa's smoked glass, outside the cabinet"]),
  ...pair(graphite, ["newsprint", "Newsprint", "Grey paper and red ink"], ["graphite", "Graphite", "Pencil lead and amber"]),
  ...pair(lapis, ["linen", "Linen", "Cool linen and ultramarine"], ["lapis", "Lapis", "Night blue and pale ultramarine"]),
  ...pair(verdigris, ["celadon", "Celadon", "Green-grey paper and copper green"], ["verdigris", "Verdigris", "Dark copper and its green"]),
  ...pair(umber, ["kraft", "Kraft", "Brown paper and burnt sienna"], ["umber", "Umber", "Walnut ink and sienna"]),
];

/** The three BibleLM began with, for places with room for only a few. */
export const CLASSIC: Scheme[] = ["vellum", "nocturne", "tenebrae"];

export const schemeDef = (id: Scheme) => SCHEMES.find((s) => s.id === id)!;

/** A scheme's own colours, for its swatch. */
export function swatch(s: SchemeDef) {
  const c = s.theme.variants[s.mode]!.colors!;
  return { paper: c.background, card: c.card, ink: c.foreground, muted: c.mutedForeground, side: c.sidebar, accent: c.sidebarPrimary, border: c.border };
}

export function useScheme(): [Scheme, (s: Scheme) => void] {
  const theme = useTheme();
  const mode = theme.resolvedMode === "dark" ? "dark" : "light";
  const found = SCHEMES.find((s) => s.theme.id === theme.themeId && s.mode === mode);
  const scheme: Scheme = found?.id ?? (mode === "dark" ? "nocturne" : "vellum");
  const set = (id: Scheme) => {
    const s = schemeDef(id);
    theme.setThemeId(s.theme.id);
    // Following the system keeps following it inside the new pair.
    if (theme.mode !== "system") theme.setMode(s.mode);
  };
  return [scheme, set];
}

/** The same theme's other side: the title bar's light and dark switch. */
export function nextScheme(s: Scheme): Scheme {
  const def = schemeDef(s);
  return SCHEMES.find((x) => x.theme.id === def.theme.id && x.mode !== def.mode)!.id;
}

export { SCRIPTORIUM_ID, TENEBRAE_ID };
