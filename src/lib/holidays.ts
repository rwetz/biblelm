// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The holy days the whole app dresses for (src/art/Flair.tsx): the great
// feasts of the Roman calendar (src/lib/liturgy.ts) and the Christian days
// most kept in America besides (Saint Nicholas, Saint Valentine, Mardi Gras,
// Saint Patrick, All Hallows' Eve, Thanksgiving, Christmas Eve). One a day;
// when two fall together the holier wins (Ash Wednesday over Valentine's).

import { now } from "./clock";
import { easterSunday, localDay, romanDay } from "./liturgy";

export type HolyDayId =
  | "new-year" | "epiphany" | "candlemas" | "valentine" | "mardi-gras" | "ash-wednesday" | "rose-sunday"
  | "st-patrick" | "annunciation" | "palm-sunday" | "holy-thursday" | "good-friday" | "holy-saturday"
  | "easter" | "pentecost" | "assumption" | "all-hallows-eve" | "all-saints" | "all-souls" | "thanksgiving"
  | "st-nicholas" | "immaculate" | "guadalupe" | "christmas-eve" | "christmas";

export interface HolyDay {
  id: HolyDayId;
  /** As a person says it: "Good Friday", "All Hallows' Eve". */
  name: string;
}

const NAMES: Record<HolyDayId, string> = {
  "new-year": "New Year's Day",
  epiphany: "The Epiphany",
  candlemas: "Candlemas",
  valentine: "Saint Valentine's Day",
  "mardi-gras": "Mardi Gras",
  "ash-wednesday": "Ash Wednesday",
  "rose-sunday": "Rose Sunday",
  "st-patrick": "Saint Patrick's Day",
  annunciation: "The Annunciation",
  "palm-sunday": "Palm Sunday",
  "holy-thursday": "Holy Thursday",
  "good-friday": "Good Friday",
  "holy-saturday": "Holy Saturday",
  easter: "Easter",
  pentecost: "Pentecost",
  assumption: "The Assumption",
  "all-hallows-eve": "All Hallows' Eve",
  "all-saints": "All Saints' Day",
  "all-souls": "All Souls' Day",
  thanksgiving: "Thanksgiving",
  "st-nicholas": "Saint Nicholas Day",
  immaculate: "The Immaculate Conception",
  guadalupe: "Our Lady of Guadalupe",
  "christmas-eve": "Christmas Eve",
  christmas: "Christmas",
};

/** The Roman calendar's own great days, by the name `romanDay` gives them (so its transfers carry over). */
const LITURGICAL: [string, HolyDayId][] = [
  ["The Nativity of the Lord", "christmas"],
  ["Easter Sunday of the Resurrection of the Lord", "easter"],
  ["Good Friday", "good-friday"],
  ["Holy Saturday", "holy-saturday"],
  ["Holy Thursday", "holy-thursday"],
  ["Palm Sunday of the Passion of the Lord", "palm-sunday"],
  ["Ash Wednesday", "ash-wednesday"],
  ["Pentecost Sunday", "pentecost"],
  ["The Epiphany of the Lord", "epiphany"],
  ["Mary, the Holy Mother of God", "new-year"],
  ["The Presentation of the Lord", "candlemas"],
  ["The Annunciation of the Lord", "annunciation"],
  ["The Assumption of the Blessed Virgin Mary", "assumption"],
  ["All Saints", "all-saints"],
  ["The Commemoration of All the Faithful Departed", "all-souls"],
  ["The Immaculate Conception of the Blessed Virgin Mary", "immaculate"],
  ["Our Lady of Guadalupe", "guadalupe"],
];

/** Thanksgiving: the fourth Thursday of November. */
export function thanksgiving(y: number): Date {
  const first = new Date(y, 10, 1).getDay();
  return new Date(y, 10, 1 + ((4 - first + 7) % 7) + 21);
}

/** The holy day a date is dressed for, or null on an ordinary day. */
export function holyDayFor(date = now()): HolyDay | null {
  const id = holyDayId(date);
  return id ? { id, name: NAMES[id] } : null;
}

function holyDayId(date: Date): HolyDayId | null {
  const m = date.getMonth(), d = date.getDate(), y = date.getFullYear();
  const day = romanDay(date);
  // The great liturgical days first: Ash Wednesday over Valentine's, the Triduum over Saint Patrick.
  const liturgical = LITURGICAL.find(([name]) => name === day.name)?.[1];
  if (liturgical) return liturgical;
  if (m === 11 && d === 24) return "christmas-eve";
  if (localDay(date) === localDay(easterSunday(y)) - 47) return "mardi-gras";
  if (day.also === "Gaudete Sunday" || day.also === "Laetare Sunday") return "rose-sunday";
  if (m === 11 && d === 6) return "st-nicholas";
  if (m === 1 && d === 14) return "valentine";
  if (m === 2 && d === 17) return "st-patrick";
  if (m === 9 && d === 31) return "all-hallows-eve";
  if (localDay(date) === localDay(thanksgiving(y))) return "thanksgiving";
  return null;
}

/** Every dressed day of a calendar year, in order: for the developer's list and the tests. */
export function holyDaysOf(y: number): (HolyDay & { date: Date })[] {
  const out: (HolyDay & { date: Date })[] = [];
  for (let t = new Date(y, 0, 1); t.getFullYear() === y; t = new Date(y, t.getMonth(), t.getDate() + 1)) {
    const h = holyDayFor(t);
    if (h) out.push({ ...h, date: t });
  }
  return out;
}
