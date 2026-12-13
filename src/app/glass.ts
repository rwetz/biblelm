// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Window glass, and where it goes. The preset is the kit's window glass (off,
// clear, regular, frosted, tinted); Tinted takes a colour of your choosing.
// Effects say, place by place (the bars, the sidebar, the page, buttons,
// search fields, menus, cards), whether that place is glass at all and which
// effect it wears: as the preset (Frosted frosts everything), none, frosted,
// reeded or glass block. The bars, sidebar and page get the kit's real
// textures from a layer behind them (GlassRegions.tsx); the smaller places
// take them in CSS (styles.css, html[data-fx-*]).

import { useTheme, type GlassChrome } from "@nexis/design";
import { useStudy } from "@/store/study";

export type GlassPlace = "bars" | "side" | "main" | "buttons" | "fields" | "menus" | "cards";
export type GlassEffect = "preset" | "none" | "frosted" | "reeded" | "block";
export type PlaceGlass = { glass: boolean; effect: GlassEffect };
export type GlassPlaces = Record<GlassPlace, PlaceGlass>;
export type GlassSize = "fine" | "medium" | "broad";
export type GlassBehind = "painting" | "bloom" | "mesh" | "image";

export const PLACES: { id: GlassPlace; label: string; description: string }[] = [
  { id: "bars", label: "Top and bottom bars", description: "The title bar and the status bar." },
  { id: "side", label: "Sidebar", description: "The rooms, and the plate under them." },
  { id: "main", label: "Page", description: "Where you read. Reeded and block glass under text is hard going." },
  { id: "buttons", label: "Buttons", description: "Every button and switch." },
  { id: "fields", label: "Search fields", description: "The search boxes and every field you type in." },
  { id: "menus", label: "Menus and popovers", description: "The right-click menu, dropdowns, the palette and dialogs." },
  { id: "cards", label: "Cards and panels", description: "Gallery cards, the Daily Office, the verse panel, the cabinet's tiles." },
];

export const EFFECTS: { id: GlassEffect; label: string }[] = [
  { id: "preset", label: "As preset" },
  { id: "none", label: "None" },
  { id: "frosted", label: "Frosted" },
  { id: "reeded", label: "Reeded" },
  { id: "block", label: "Block" },
];

export const DEFAULT_PLACES: GlassPlaces = {
  bars: { glass: true, effect: "preset" },
  side: { glass: true, effect: "preset" },
  main: { glass: true, effect: "preset" },
  buttons: { glass: true, effect: "preset" },
  fields: { glass: false, effect: "preset" },
  menus: { glass: true, effect: "preset" },
  cards: { glass: true, effect: "preset" },
};

export const GLASS_PRESETS: { id: GlassChrome; label: string; blurb: string }[] = [
  { id: "off", label: "Off", blurb: "No glass: a solid window." },
  { id: "clear", label: "Clear", blurb: "Barely there: the picture behind shows its shapes." },
  { id: "regular", label: "Regular", blurb: "Glass you can read on, the page paler than the chrome." },
  { id: "frosted", label: "Frosted", blurb: "Sandblasted glass: only the light behind comes through, scattered." },
  { id: "tinted", label: "Tinted", blurb: "Glass coloured through, in the colour you choose." },
];

/** Suggestions beside the tint picker: the schemes' own accents and a few window colours. */
export const TINTS: { color: string; name: string }[] = [
  { color: "#a3311d", name: "Rubric red" },
  { color: "#d4a94f", name: "Gilt" },
  { color: "#2c4a94", name: "Ultramarine" },
  { color: "#2a6f5b", name: "Verdigris" },
  { color: "#7a3f74", name: "Tyrian purple" },
  { color: "#cf8a44", name: "Amber" },
  { color: "#5c6b7a", name: "Slate" },
  { color: "#1f1812", name: "Lamp-black" },
];

/** Rib width (reeded) and cell size (block), in px. */
export const PITCH: Record<GlassSize, { reeded: number; block: number }> = {
  fine: { reeded: 8, block: 40 },
  medium: { reeded: 14, block: 64 },
  broad: { reeded: 22, block: 100 },
};

/** What a place wears under a preset: "as preset" is the frost under Frosted, nothing otherwise. */
export function effectOf(p: PlaceGlass, preset: GlassChrome): Exclude<GlassEffect, "preset"> {
  if (!p.glass || preset === "off") return "none";
  return p.effect === "preset" ? (preset === "frosted" ? "frosted" : "none") : p.effect;
}

export function useGlass() {
  const { glassChrome, setGlassChrome, setGlassTint } = useTheme();
  const places = useStudy((s) => s.glassPlaces);
  const set = useStudy((s) => s.set);
  const choose = (id: GlassChrome) => {
    // The old tint slider is gone: a preset is drawn as designed.
    setGlassTint(0);
    setGlassChrome(id);
  };
  const place = (id: GlassPlace, patch: Partial<PlaceGlass>) => set({ glassPlaces: { ...places, [id]: { ...places[id], ...patch } } });
  return { active: glassChrome, choose, places, place };
}

/** A glass setup under a name: the preset and everything set place by place. */
export interface GlassSetup {
  name: string;
  chrome: GlassChrome;
  places: GlassPlaces;
  tint: string | null;
  size: GlassSize;
  behind: GlassBehind;
}

const every = (effect: GlassEffect, but: Partial<GlassPlaces> = {}): GlassPlaces => ({
  ...(Object.fromEntries(Object.keys(DEFAULT_PLACES).map((k) => [k, { glass: true, effect }])) as GlassPlaces),
  ...but,
});

/** Setups that come with the app, beside the ones you save. */
export const BUILT_IN_SETUPS: GlassSetup[] = [
  { name: "Quiet reading", chrome: "regular", places: every("none", { main: { glass: false, effect: "none" }, fields: { glass: false, effect: "preset" } }), tint: null, size: "medium", behind: "painting" },
  { name: "Chapel window", chrome: "tinted", places: every("none", { bars: { glass: true, effect: "reeded" }, side: { glass: true, effect: "reeded" }, main: { glass: true, effect: "none" } }), tint: "#d4a94f", size: "medium", behind: "painting" },
  { name: "Vestry", chrome: "frosted", places: every("frosted", { side: { glass: true, effect: "block" }, main: { glass: true, effect: "frosted" } }), tint: null, size: "broad", behind: "bloom" },
];

/** Save, apply and forget glass setups. */
export function useGlassSetups() {
  const { glassChrome, setGlassChrome, setGlassTint } = useTheme();
  const study = useStudy();
  const saved = study.glassSetups;
  const current = (name: string): GlassSetup => ({ name, chrome: glassChrome, places: study.glassPlaces, tint: study.glassTintColor, size: study.glassSize, behind: study.glassBehind });
  const apply = (s: GlassSetup) => {
    setGlassTint(0);
    setGlassChrome(s.chrome);
    // "image" needs your own picture: without one, the painting of the day.
    const behind = s.behind === "image" && !study.glassImageAt ? "painting" : s.behind;
    study.set({ glassPlaces: { ...DEFAULT_PLACES, ...s.places }, glassTintColor: s.tint, glassSize: s.size, glassBehind: behind });
  };
  const save = (name: string) => study.set({ glassSetups: [...saved.filter((s) => s.name !== name), current(name)] });
  const forget = (name: string) => study.set({ glassSetups: saved.filter((s) => s.name !== name) });
  const same = (s: GlassSetup) => JSON.stringify(current(s.name)) === JSON.stringify({ ...s, places: { ...DEFAULT_PLACES, ...s.places } });
  return { saved, all: [...BUILT_IN_SETUPS, ...saved], apply, save, forget, same };
}
