// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Roman (Catholic) calendar: the season, the Sunday or weekday, and the
// solemnities and feasts of the General Roman Calendar as kept in the United
// States (Epiphany and the Ascension on Sundays). The major days only: no
// memorials of the saints. All of it is rules (docs/STUDY.md, "The church
// year"): nothing is loaded, nothing is guessed.
//
// The Mass readings are references only, from the Lectionary's table of
// readings, with verses numbered as the King James Version numbers them (the
// Lectionary follows the New American Bible, which numbers a few passages
// differently: Isaiah 9, Micah 5, Zechariah 2). The words come from whichever
// translation you read.

import { now } from "./clock";

/** The local calendar date as a day number, so "today" turns over at the reader's midnight. */
export const localDay = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
const D = (y: number, m: number, d: number) => localDay(new Date(y, m, d));
/** 0 is Sunday. Day 0 (1 January 1970) was a Thursday. */
const dow = (t: number) => (((t + 4) % 7) + 7) % 7;

/** Anonymous Gregorian algorithm (Meeus/Jones/Butcher). */
export function easterSunday(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, dayOfMonth);
}

/** The First Sunday of Advent of year y: the fourth Sunday before Christmas. */
export function adventSunday(y: number): Date {
  const dowXmas = new Date(y, 11, 25).getDay();
  return new Date(y, 11, 25 - (dowXmas === 0 ? 28 : 21 + dowXmas));
}

export type Season = "Advent" | "Christmas" | "Ordinary Time" | "Lent" | "Triduum" | "Easter";
export type Rank = "solemnity" | "feast" | "sunday" | "weekday";
export type Colour = "violet" | "rose" | "white" | "red" | "green";
/** What the verse of the day turns on: the coming, the birth, the cross, the rising. */
export type Theme = "coming" | "birth" | "passion" | "resurrection" | null;

/** One Mass's readings, as references ("Isa 9:2-7", "Ps 96"). */
export interface Readings {
  /** For a day of several Masses: "At Midnight". */
  mass?: string;
  first: string;
  psalm?: string;
  second?: string;
  gospel: string;
}

export interface LiturgicalDay {
  /** "Wednesday of the Third Week of Advent", "The Nativity of the Lord". */
  name: string;
  /** A second name the day is known by: "Gaudete Sunday", "Christmas". */
  also?: string;
  season: Season;
  rank: Rank;
  colour: Colour;
  /** A holy day of obligation in the United States, besides the Sundays. */
  obligation: boolean;
  /** The Sunday cycle: Matthew, Mark or Luke. */
  cycle: "A" | "B" | "C";
  readings?: Readings[];
  /** A Doré plate for Home's hero ("dore-161"). */
  plate?: string;
  /** A painting for Daily (paintings.json id). */
  painting?: string;
  theme: Theme;
}

const ORD = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth", "Thirteenth", "Fourteenth", "Fifteenth", "Sixteenth", "Seventeenth", "Eighteenth", "Nineteenth", "Twentieth", "Twenty-First", "Twenty-Second", "Twenty-Third", "Twenty-Fourth", "Twenty-Fifth", "Twenty-Sixth", "Twenty-Seventh", "Twenty-Eighth", "Twenty-Ninth", "Thirtieth", "Thirty-First", "Thirty-Second", "Thirty-Third", "Thirty-Fourth"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const OCTAVE = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth"];

const R = (first: string, psalm: string | undefined, second: string | undefined, gospel: string, mass?: string): Readings => ({ mass, first, psalm, second, gospel });
type ByCycle<T> = Record<"A" | "B" | "C", T>;

// ── The Mass readings of the major days ─────────────────────────────────

const ADVENT_SUNDAYS: ByCycle<Readings>[] = [
  {
    A: R("Isa 2:1-5", "Ps 122", "Rom 13:11-14", "Matt 24:37-44"),
    B: R("Isa 63:16-64:8", "Ps 80", "1 Cor 1:3-9", "Mark 13:33-37"),
    C: R("Jer 33:14-16", "Ps 25", "1 Thess 3:12-4:2", "Luke 21:25-28, 34-36"),
  },
  {
    A: R("Isa 11:1-10", "Ps 72", "Rom 15:4-9", "Matt 3:1-12"),
    B: R("Isa 40:1-5, 9-11", "Ps 85", "2 Pet 3:8-14", "Mark 1:1-8"),
    C: R("Bar 5:1-9", "Ps 126", "Phil 1:4-6, 8-11", "Luke 3:1-6"),
  },
  {
    A: R("Isa 35:1-6, 10", "Ps 146", "Jas 5:7-10", "Matt 11:2-11"),
    B: R("Isa 61:1-2, 10-11", "Luke 1:46-54", "1 Thess 5:16-24", "John 1:6-8, 19-28"),
    C: R("Zeph 3:14-18", "Isa 12:2-6", "Phil 4:4-7", "Luke 3:10-18"),
  },
  {
    A: R("Isa 7:10-14", "Ps 24", "Rom 1:1-7", "Matt 1:18-24"),
    B: R("2 Sam 7:1-5, 8-11, 16", "Ps 89", "Rom 16:25-27", "Luke 1:26-38"),
    C: R("Mic 5:2-5", "Ps 80", "Heb 10:5-10", "Luke 1:39-45"),
  },
];

const CHRISTMAS: Readings[] = [
  R("Isa 62:1-5", "Ps 89", "Acts 13:16-17, 22-25", "Matt 1:1-25", "The Vigil"),
  R("Isa 9:2-7", "Ps 96", "Titus 2:11-14", "Luke 2:1-14", "At Midnight"),
  R("Isa 62:11-12", "Ps 97", "Titus 3:4-7", "Luke 2:15-20", "At Dawn"),
  R("Isa 52:7-10", "Ps 98", "Heb 1:1-6", "John 1:1-18", "During the Day"),
];

const HOLY_FAMILY: ByCycle<Readings> = {
  A: R("Sir 3:2-6, 12-14", "Ps 128", "Col 3:12-21", "Matt 2:13-15, 19-23"),
  B: R("Sir 3:2-6, 12-14", "Ps 128", "Col 3:12-21", "Luke 2:22-40"),
  C: R("Sir 3:2-6, 12-14", "Ps 128", "Col 3:12-21", "Luke 2:41-52"),
};
const BAPTISM: ByCycle<Readings> = {
  A: R("Isa 42:1-4, 6-7", "Ps 29", "Acts 10:34-38", "Matt 3:13-17"),
  B: R("Isa 42:1-4, 6-7", "Ps 29", "Acts 10:34-38", "Mark 1:7-11"),
  C: R("Isa 42:1-4, 6-7", "Ps 29", "Acts 10:34-38", "Luke 3:15-16, 21-22"),
};
const PALM: ByCycle<Readings> = {
  A: R("Isa 50:4-7", "Ps 22", "Phil 2:6-11", "Matt 26:14-27:66"),
  B: R("Isa 50:4-7", "Ps 22", "Phil 2:6-11", "Mark 14:1-15:47"),
  C: R("Isa 50:4-7", "Ps 22", "Phil 2:6-11", "Luke 22:14-23:56"),
};
const ASCENSION: ByCycle<Readings> = {
  A: R("Acts 1:1-11", "Ps 47", "Eph 1:17-23", "Matt 28:16-20"),
  B: R("Acts 1:1-11", "Ps 47", "Eph 1:17-23", "Mark 16:15-20"),
  C: R("Acts 1:1-11", "Ps 47", "Eph 1:17-23", "Luke 24:46-53"),
};
const TRINITY: ByCycle<Readings> = {
  A: R("Exod 34:4-6, 8-9", undefined, "2 Cor 13:11-13", "John 3:16-18"),
  B: R("Deut 4:32-34, 39-40", "Ps 33", "Rom 8:14-17", "Matt 28:16-20"),
  C: R("Prov 8:22-31", "Ps 8", "Rom 5:1-5", "John 16:12-15"),
};
const CORPUS: ByCycle<Readings> = {
  A: R("Deut 8:2-3, 14-16", "Ps 147", "1 Cor 10:16-17", "John 6:51-58"),
  B: R("Exod 24:3-8", "Ps 116", "Heb 9:11-15", "Mark 14:12-16, 22-26"),
  C: R("Gen 14:18-20", "Ps 110", "1 Cor 11:23-26", "Luke 9:11-17"),
};
const CHRIST_KING: ByCycle<Readings> = {
  A: R("Ezek 34:11-12, 15-17", "Ps 23", "1 Cor 15:20-26, 28", "Matt 25:31-46"),
  B: R("Dan 7:13-14", "Ps 93", "Rev 1:5-8", "John 18:33-37"),
  C: R("2 Sam 5:1-3", "Ps 122", "Col 1:12-20", "Luke 23:35-43"),
};
const TRANSFIGURATION: ByCycle<Readings> = {
  A: R("Dan 7:9-10, 13-14", "Ps 97", "2 Pet 1:16-19", "Matt 17:1-9"),
  B: R("Dan 7:9-10, 13-14", "Ps 97", "2 Pet 1:16-19", "Mark 9:2-10"),
  C: R("Dan 7:9-10, 13-14", "Ps 97", "2 Pet 1:16-19", "Luke 9:28-36"),
};

// ── The fixed days ──────────────────────────────────────────────────────

interface Fixed {
  m: number; // 0-based month
  d: number;
  name: string;
  also?: string;
  rank: "solemnity" | "feast";
  colour: Colour;
  /** A feast of the Lord, which takes the place of a Sunday in Ordinary Time. */
  lord?: boolean;
  /** A holy day of obligation (United States). */
  obligation?: boolean;
  readings?: Readings[] | ByCycle<Readings>;
  plate?: string;
  painting?: string;
  theme?: Theme;
}

const FIXED: Fixed[] = [
  { m: 0, d: 1, name: "Mary, the Holy Mother of God", also: "The Octave Day of Christmas", rank: "solemnity", colour: "white", obligation: true, readings: [R("Num 6:22-27", "Ps 67", "Gal 4:4-7", "Luke 2:16-21")], plate: "dore-194", painting: "simeon-in-the-temple", theme: "birth" },
  { m: 0, d: 25, name: "The Conversion of Saint Paul the Apostle", rank: "feast", colour: "white", readings: [R("Acts 22:3-16", "Ps 117", undefined, "Mark 16:15-18")], painting: "conversion-of-paul" },
  { m: 1, d: 2, name: "The Presentation of the Lord", also: "Candlemas", rank: "feast", colour: "white", lord: true, readings: [R("Mal 3:1-4", "Ps 24", "Heb 2:14-18", "Luke 2:22-40")], painting: "simeon-in-the-temple", theme: "birth" },
  { m: 1, d: 22, name: "The Chair of Saint Peter the Apostle", rank: "feast", colour: "white", readings: [R("1 Pet 5:1-4", "Ps 23", undefined, "Matt 16:13-19")] },
  { m: 2, d: 19, name: "Saint Joseph, Spouse of the Blessed Virgin Mary", rank: "solemnity", colour: "white", readings: [R("2 Sam 7:4-5, 12-14, 16", "Ps 89", "Rom 4:13, 16-18, 22", "Matt 1:16, 18-21, 24")], painting: "dream-of-joseph" },
  { m: 2, d: 25, name: "The Annunciation of the Lord", rank: "solemnity", colour: "white", readings: [R("Isa 7:10-14", "Ps 40", "Heb 10:4-10", "Luke 1:26-38")], plate: "dore-193", theme: "coming" },
  { m: 3, d: 25, name: "Saint Mark the Evangelist", rank: "feast", colour: "red", readings: [R("1 Pet 5:5-14", "Ps 89", undefined, "Mark 16:15-20")] },
  { m: 4, d: 3, name: "Saints Philip and James, Apostles", rank: "feast", colour: "red", readings: [R("1 Cor 15:1-8", "Ps 19", undefined, "John 14:6-14")] },
  { m: 4, d: 14, name: "Saint Matthias the Apostle", rank: "feast", colour: "red", readings: [R("Acts 1:15-17, 20-26", "Ps 113", undefined, "John 15:9-17")] },
  { m: 4, d: 31, name: "The Visitation of the Blessed Virgin Mary", rank: "feast", colour: "white", readings: [R("Zeph 3:14-18", "Isa 12:2-6", undefined, "Luke 1:39-56")] },
  { m: 5, d: 24, name: "The Nativity of Saint John the Baptist", rank: "solemnity", colour: "white", readings: [R("Isa 49:1-6", "Ps 139", "Acts 13:22-26", "Luke 1:57-66, 80")] },
  { m: 5, d: 29, name: "Saints Peter and Paul, Apostles", rank: "solemnity", colour: "red", readings: [R("Acts 12:1-11", "Ps 34", "2 Tim 4:6-8, 17-18", "Matt 16:13-19")] },
  { m: 6, d: 3, name: "Saint Thomas the Apostle", rank: "feast", colour: "red", readings: [R("Eph 2:19-22", "Ps 117", undefined, "John 20:24-29")], painting: "incredulity-of-thomas" },
  { m: 6, d: 22, name: "Saint Mary Magdalene", rank: "feast", colour: "white", readings: [R("Song 3:1-4", "Ps 63", undefined, "John 20:1-2, 11-18")] },
  { m: 6, d: 25, name: "Saint James the Apostle", rank: "feast", colour: "red", readings: [R("2 Cor 4:7-15", "Ps 126", undefined, "Matt 20:20-28")] },
  { m: 7, d: 6, name: "The Transfiguration of the Lord", rank: "feast", colour: "white", lord: true, readings: TRANSFIGURATION, plate: "dore-170" },
  { m: 7, d: 10, name: "Saint Lawrence, Deacon and Martyr", rank: "feast", colour: "red", readings: [R("2 Cor 9:6-10", "Ps 112", undefined, "John 12:24-26")] },
  { m: 7, d: 15, name: "The Assumption of the Blessed Virgin Mary", rank: "solemnity", colour: "white", obligation: true, readings: [R("Rev 11:19-12:10", "Ps 45", "1 Cor 15:20-27", "Luke 1:39-56")], plate: "dore-238" },
  { m: 7, d: 24, name: "Saint Bartholomew the Apostle", rank: "feast", colour: "red", readings: [R("Rev 21:9-14", "Ps 145", undefined, "John 1:45-51")] },
  { m: 8, d: 8, name: "The Nativity of the Blessed Virgin Mary", rank: "feast", colour: "white", readings: [R("Mic 5:2-5", "Ps 13", undefined, "Matt 1:1-23")] },
  { m: 8, d: 14, name: "The Exaltation of the Holy Cross", rank: "feast", colour: "red", lord: true, readings: [R("Num 21:4-9", "Ps 78", "Phil 2:6-11", "John 3:13-17")], plate: "dore-210", painting: "three-crosses", theme: "passion" },
  { m: 8, d: 21, name: "Saint Matthew, Apostle and Evangelist", rank: "feast", colour: "red", readings: [R("Eph 4:1-7, 11-13", "Ps 19", undefined, "Matt 9:9-13")], painting: "calling-of-matthew" },
  { m: 8, d: 29, name: "Saints Michael, Gabriel and Raphael, Archangels", rank: "feast", colour: "white", readings: [R("Dan 7:9-10, 13-14", "Ps 138", undefined, "John 1:47-51")], painting: "leinweber-tobias-and-the-angel" },
  { m: 9, d: 18, name: "Saint Luke the Evangelist", rank: "feast", colour: "red", readings: [R("2 Tim 4:10-17", "Ps 145", undefined, "Luke 10:1-9")] },
  { m: 9, d: 28, name: "Saints Simon and Jude, Apostles", rank: "feast", colour: "red", readings: [R("Eph 2:19-22", "Ps 19", undefined, "Luke 6:12-16")] },
  { m: 10, d: 1, name: "All Saints", also: "All Saints' Day", rank: "solemnity", colour: "white", obligation: true, readings: [R("Rev 7:2-4, 9-14", "Ps 24", "1 John 3:1-3", "Matt 5:1-12")], plate: "dore-241" },
  { m: 10, d: 2, name: "The Commemoration of All the Faithful Departed", also: "All Souls' Day", rank: "solemnity", colour: "violet", readings: [R("Wis 3:1-9", "Ps 23", "Rom 6:3-9", "John 6:37-40")], painting: "raising-of-lazarus", theme: "resurrection" },
  { m: 10, d: 9, name: "The Dedication of the Lateran Basilica", rank: "feast", colour: "white", lord: true, readings: [R("Ezek 47:1-2, 8-9, 12", "Ps 46", "1 Cor 3:9-11, 16-17", "John 2:13-22")] },
  { m: 10, d: 30, name: "Saint Andrew the Apostle", rank: "feast", colour: "red", readings: [R("Rom 10:9-18", "Ps 19", undefined, "Matt 4:18-22")], painting: "hole-the-first-disciples-follow-jesus" },
  { m: 11, d: 8, name: "The Immaculate Conception of the Blessed Virgin Mary", rank: "solemnity", colour: "white", obligation: true, readings: [R("Gen 3:9-15, 20", "Ps 98", "Eph 1:3-6, 11-12", "Luke 1:26-38")], plate: "dore-193", theme: "coming" },
  { m: 11, d: 12, name: "Our Lady of Guadalupe", rank: "feast", colour: "white", readings: [R("Zech 2:10-13", "Luke 1:46-55", undefined, "Luke 1:26-38")], theme: "coming" },
  { m: 11, d: 25, name: "The Nativity of the Lord", also: "Christmas", rank: "solemnity", colour: "white", obligation: true, readings: CHRISTMAS, plate: "dore-194", painting: "dream-of-joseph", theme: "birth" },
  { m: 11, d: 26, name: "Saint Stephen, the First Martyr", rank: "feast", colour: "red", readings: [R("Acts 6:8-10; 7:54-59", "Ps 31", undefined, "Matt 10:17-22")], theme: "birth" },
  { m: 11, d: 27, name: "Saint John, Apostle and Evangelist", rank: "feast", colour: "white", readings: [R("1 John 1:1-4", "Ps 97", undefined, "John 20:1-8")], plate: "dore-236", theme: "birth" },
  { m: 11, d: 28, name: "The Holy Innocents, Martyrs", rank: "feast", colour: "red", readings: [R("1 John 1:5-2:2", "Ps 124", undefined, "Matt 2:13-18")], plate: "dore-162", painting: "dream-of-joseph", theme: "birth" },
];

// ── The calendar ────────────────────────────────────────────────────────

interface Temporal {
  name: string;
  also?: string;
  season: Season;
  rank: Rank;
  colour: Colour;
  /** Nothing fixed takes its place: Sundays of Advent, Lent and Easter, Holy Week, the Easter octave, the Lord's solemnities. */
  privileged: boolean;
  obligation?: boolean;
  readings?: Readings[];
  plate?: string;
  painting?: string;
}

/** The Sunday cycle of the church year a date falls in: A, B or C. */
export function sundayCycle(date = now()): "A" | "B" | "C" {
  const y = date.getFullYear();
  const churchYear = localDay(date) >= localDay(adventSunday(y)) ? y + 1 : y;
  return (["C", "A", "B"] as const)[churchYear % 3];
}

/** The movable days of the church year that runs through calendar year y (Epiphany to Christ the King). */
function movable(y: number) {
  const easter = localDay(easterSunday(y));
  // Epiphany: the Sunday from 2 to 8 January. The Baptism: the Sunday after, or the Monday when Epiphany is the 7th or 8th.
  const jan2 = D(y, 0, 2);
  const epiphany = jan2 + ((7 - dow(jan2)) % 7);
  const baptism = epiphany - jan2 >= 5 ? epiphany + 1 : epiphany + 7;
  const advent = localDay(adventSunday(y));
  return {
    epiphany,
    baptism,
    ash: easter - 46,
    lent1: easter - 42,
    palm: easter - 7,
    easter,
    ascension: easter + 42, // kept on the Seventh Sunday of Easter in most of the United States
    pentecost: easter + 49,
    trinity: easter + 56,
    corpus: easter + 63,
    sacredHeart: easter + 68,
    christKing: advent - 7,
    advent,
  };
}

/** The Holy Family: the Sunday within Christmas's octave, or 30 December when there is none. */
function holyFamily(y: number): number {
  for (let d = 26; d <= 31; d++) if (dow(D(y, 11, d)) === 0) return D(y, 11, d);
  return D(y, 11, 30);
}

function temporal(t: number, y: number, cycle: "A" | "B" | "C"): Temporal {
  const mv = movable(y);
  const wd = WEEKDAYS[dow(t)];
  const sunday = dow(t) === 0;
  const xmas = D(y, 11, 25);

  if (t >= mv.advent && t < xmas) {
    const week = Math.floor((t - mv.advent) / 7) + 1;
    if (sunday)
      return { name: `${ORD[week]} Sunday of Advent`, also: week === 3 ? "Gaudete Sunday" : undefined, season: "Advent", rank: "sunday", colour: week === 3 ? "rose" : "violet", privileged: true, readings: [ADVENT_SUNDAYS[week - 1][cycle]], plate: "dore-193" };
    return { name: `${wd} of the ${ORD[week]} Week of Advent`, season: "Advent", rank: "weekday", colour: "violet", privileged: false, plate: "dore-193" };
  }
  if (t >= xmas) {
    if (t === xmas) return { name: "The Nativity of the Lord", also: "Christmas", season: "Christmas", rank: "solemnity", colour: "white", privileged: true, obligation: true };
    if (t === holyFamily(y)) return { name: "The Holy Family of Jesus, Mary and Joseph", season: "Christmas", rank: "feast", colour: "white", privileged: true, readings: [HOLY_FAMILY[cycle]], plate: "dore-162", painting: "simeon-in-the-temple" };
    return { name: `The ${OCTAVE[t - xmas + 1]} Day within the Octave of Christmas`, season: "Christmas", rank: "weekday", colour: "white", privileged: false, plate: "dore-194" };
  }
  if (t <= mv.baptism) {
    if (t === mv.epiphany) return { name: "The Epiphany of the Lord", season: "Christmas", rank: "solemnity", colour: "white", privileged: true, readings: [R("Isa 60:1-6", "Ps 72", "Eph 3:2-3, 5-6", "Matt 2:1-12")], plate: "dore-161" };
    if (t === mv.baptism) return { name: "The Baptism of the Lord", season: "Christmas", rank: "feast", colour: "white", privileged: true, readings: [BAPTISM[cycle]], plate: "dore-184", painting: "hole-the-baptism-of-jesus" };
    if (t > mv.epiphany) return { name: `${wd} after Epiphany`, season: "Christmas", rank: "weekday", colour: "white", privileged: false, plate: "dore-161" };
    return { name: `${wd} of Christmas Time`, season: "Christmas", rank: "weekday", colour: "white", privileged: false, plate: "dore-194" };
  }
  if (t < mv.ash) {
    // Ordinary Time: the week after the Baptism is the first; its Sunday the second.
    const week = Math.floor((t - (mv.baptism - dow(mv.baptism))) / 7) + 1;
    return ordinary(week, wd, sunday);
  }
  if (t < mv.lent1) return { name: t === mv.ash ? "Ash Wednesday" : `${wd} after Ash Wednesday`, season: "Lent", rank: "weekday", colour: "violet", privileged: t === mv.ash, readings: t === mv.ash ? [R("Joel 2:12-18", "Ps 51", "2 Cor 5:20-6:2", "Matt 6:1-6, 16-18")] : undefined, plate: "dore-196", painting: t === mv.ash ? "copping-jesus-in-the-wilderness" : undefined };
  if (t < mv.palm) {
    const week = Math.floor((t - mv.lent1) / 7) + 1;
    if (sunday) return { name: `${ORD[week]} Sunday of Lent`, also: week === 4 ? "Laetare Sunday" : undefined, season: "Lent", rank: "sunday", colour: week === 4 ? "rose" : "violet", privileged: true, plate: "dore-196" };
    return { name: `${wd} of the ${ORD[week]} Week of Lent`, season: "Lent", rank: "weekday", colour: "violet", privileged: false, plate: "dore-196" };
  }
  if (t < mv.easter - 3) {
    if (sunday) return { name: "Palm Sunday of the Passion of the Lord", also: "Palm Sunday", season: "Lent", rank: "sunday", colour: "red", privileged: true, readings: [PALM[cycle]], plate: "dore-172" };
    return { name: `${wd} of Holy Week`, season: "Lent", rank: "weekday", colour: "violet", privileged: true, plate: "dore-174" };
  }
  if (t === mv.easter - 3) return { name: "Holy Thursday", also: "The Evening Mass of the Lord's Supper", season: "Triduum", rank: "solemnity", colour: "white", privileged: true, readings: [R("Exod 12:1-8, 11-14", "Ps 116", "1 Cor 11:23-26", "John 13:1-15")], plate: "dore-189", painting: "hole-jesus-washes-the-disciples-feet" };
  if (t === mv.easter - 2) return { name: "Good Friday", also: "Friday of the Passion of the Lord", season: "Triduum", rank: "solemnity", colour: "red", privileged: true, readings: [R("Isa 52:13-53:12", "Ps 31", "Heb 4:14-16; 5:7-9", "John 18:1-19:42")], plate: "dore-210", painting: "three-crosses" };
  if (t === mv.easter - 1) return { name: "Holy Saturday", also: "The Easter Vigil in the Holy Night", season: "Triduum", rank: "solemnity", colour: "white", privileged: true, readings: [R("Rom 6:3-11", "Ps 118", undefined, cycle === "A" ? "Matt 28:1-10" : cycle === "B" ? "Mark 16:1-7" : "Luke 24:1-12", "The Vigil (the Epistle and Gospel)")], plate: "dore-179", painting: "entombment" };
  if (t === mv.easter) return { name: "Easter Sunday of the Resurrection of the Lord", also: "Easter", season: "Easter", rank: "solemnity", colour: "white", privileged: true, readings: [R("Acts 10:34, 37-43", "Ps 118", "Col 3:1-4", "John 20:1-9")], plate: "dore-182", painting: "supper-at-emmaus" };
  if (t < mv.easter + 7) return { name: `${wd} within the Octave of Easter`, season: "Easter", rank: "solemnity", colour: "white", privileged: true, plate: "dore-182" };
  if (t < mv.pentecost) {
    const week = Math.floor((t - mv.easter) / 7) + 1;
    if (t === mv.easter + 7) return { name: "Second Sunday of Easter", also: "Divine Mercy Sunday", season: "Easter", rank: "sunday", colour: "white", privileged: true, readings: [R("Acts 2:42-47", "Ps 118", "1 Pet 1:3-9", "John 20:19-31")], plate: "dore-182", painting: "incredulity-of-thomas" };
    if (t === mv.ascension) return { name: "The Ascension of the Lord", season: "Easter", rank: "solemnity", colour: "white", privileged: true, readings: [ASCENSION[cycle]], plate: "dore-192", painting: "hole-the-ascension" };
    if (sunday) return { name: `${ORD[week]} Sunday of Easter`, season: "Easter", rank: "sunday", colour: "white", privileged: true, plate: "dore-182" };
    return { name: `${wd} of the ${ORD[week]} Week of Easter`, season: "Easter", rank: "weekday", colour: "white", privileged: false, plate: t > mv.ascension ? "dore-192" : "dore-182" };
  }
  if (t === mv.pentecost) return { name: "Pentecost Sunday", season: "Easter", rank: "solemnity", colour: "red", privileged: true, readings: [R("Acts 2:1-11", "Ps 104", "1 Cor 12:3-7, 12-13", "John 20:19-23")], plate: "dore-224", painting: "conversion-of-paul" };
  if (t === mv.trinity) return { name: "The Most Holy Trinity", season: "Ordinary Time", rank: "solemnity", colour: "white", privileged: true, readings: [TRINITY[cycle]] };
  if (t === mv.corpus) return { name: "The Most Holy Body and Blood of Christ", also: "Corpus Christi", season: "Ordinary Time", rank: "solemnity", colour: "white", privileged: true, readings: [CORPUS[cycle]], plate: "dore-189" };
  if (t === mv.sacredHeart) return { name: "The Most Sacred Heart of Jesus", season: "Ordinary Time", rank: "solemnity", colour: "white", privileged: true };
  if (t === mv.christKing) return { name: "Our Lord Jesus Christ, King of the Universe", also: "Christ the King", season: "Ordinary Time", rank: "solemnity", colour: "white", privileged: true, readings: [CHRIST_KING[cycle]], plate: "dore-236" };
  // After Pentecost the weeks count back from Christ the King, the 34th.
  const week = 34 - (mv.christKing - (t - dow(t))) / 7;
  const o = ordinary(week, wd, sunday);
  return t < mv.pentecost + 7 ? { ...o, plate: "dore-224" } : o;
}

function ordinary(week: number, wd: string, sunday: boolean): Temporal {
  return {
    name: sunday ? `${ORD[week]} Sunday in Ordinary Time` : `${wd} of the ${ORD[week]} Week in Ordinary Time`,
    season: "Ordinary Time",
    rank: sunday ? "sunday" : "weekday",
    colour: "green",
    privileged: false,
  };
}

/** Where a fixed day falls in year y, after the transfers the calendar makes. */
function fixedDay(f: Fixed, y: number): number {
  const t = D(y, f.m, f.d);
  const mv = movable(y);
  const inHolyWeekOrOctave = t >= mv.palm && t <= mv.easter + 7;
  if (f.m === 2 && f.d === 19) {
    if (inHolyWeekOrOctave) return mv.palm - 1; // the Saturday before Palm Sunday
    if (dow(t) === 0) return t + 1;
  }
  if (f.m === 2 && f.d === 25) {
    if (inHolyWeekOrOctave) return mv.easter + 8; // the Monday after Divine Mercy Sunday
    if (dow(t) === 0) return t + 1;
  }
  if (f.m === 11 && f.d === 8 && dow(t) === 0) return t + 1; // a Sunday of Advent outranks it
  // A fixed solemnity on the Sacred Heart moves to the day before (as the Baptist's did in 2022).
  if (f.rank === "solemnity" && t === mv.sacredHeart) return t - 1;
  return t;
}

/** A holy day of obligation (US): 1 January, 15 August and 1 November are not when they fall on a Saturday or a Monday. */
function obliged(f: Fixed, t: number, y: number): boolean {
  if (!f.obligation) return false;
  if (f.m === 11 && f.d === 8) return t === D(y, 11, 8); // not on the Monday it moves to
  if (f.m === 11 && f.d === 25) return true;
  const w = dow(t);
  return w !== 6 && w !== 1;
}

const THEMES: Record<Season, Theme> = { Advent: "coming", Christmas: "birth", Lent: "passion", Triduum: "passion", Easter: "resurrection", "Ordinary Time": null };

/**
 * The Roman calendar's day for a date: its name, season, rank, colour,
 * whether it is a holy day of obligation, its Mass readings (on the major
 * days), and the plate and painting that go with it.
 */
export function romanDay(date = now()): LiturgicalDay {
  const y = date.getFullYear();
  const t = localDay(date);
  const cycle = sundayCycle(date);
  const tm = temporal(t, y, cycle);
  const fixed = FIXED.find((f) => fixedDay(f, y) === t);
  const wins =
    !!fixed &&
    !tm.privileged &&
    (tm.rank !== "sunday" || fixed.rank === "solemnity" || !!fixed.lord);
  if (fixed && wins) {
    const readings = fixed.readings ? (Array.isArray(fixed.readings) ? fixed.readings : [fixed.readings[cycle]]) : undefined;
    return {
      name: fixed.name,
      also: fixed.also,
      season: tm.season,
      rank: fixed.rank,
      colour: fixed.colour,
      obligation: obliged(fixed, t, y),
      cycle,
      readings,
      plate: fixed.plate ?? tm.plate,
      painting: fixed.painting,
      theme: fixed.theme ?? THEMES[tm.season],
    };
  }
  // Christmas itself is both: the temporal day with the fixed day's Masses.
  const xmas = fixed && fixed.m === 11 && fixed.d === 25 ? fixed : undefined;
  return {
    name: tm.name,
    also: tm.also,
    season: tm.season,
    rank: tm.rank,
    colour: tm.colour,
    obligation: !!tm.obligation,
    cycle,
    readings: tm.readings ?? (xmas?.readings as Readings[] | undefined),
    plate: tm.plate ?? xmas?.plate,
    painting: tm.painting ?? xmas?.painting,
    theme: THEMES[tm.season],
  };
}

// ── Advent and the O Antiphons ──────────────────────────────────────────

/**
 * The Advent wreath on a date: how many of its four candles are lit (one more
 * each Sunday, the third the rose one), whether the Christ candle in the
 * middle is (from Christmas to the Baptism), and the days left to Christmas.
 * Null outside Advent and Christmas.
 */
export function adventWreath(date = now()): { lit: number; christ: boolean; daysToChristmas: number } | null {
  const y = date.getFullYear();
  const t = localDay(date);
  const advent = localDay(adventSunday(y));
  const xmas = D(y, 11, 25);
  if (t >= advent && t < xmas) return { lit: Math.min(4, Math.floor((t - advent) / 7) + 1), christ: false, daysToChristmas: xmas - t };
  if (t >= xmas || t <= movable(y).baptism) return { lit: 4, christ: true, daysToChristmas: 0 };
  return null;
}

export interface Antiphon {
  /** The Latin title: "O Sapientia". */
  latin: string;
  /** The antiphon in English, a plain rendering of the Latin. */
  text: string;
  /** The Scripture it is woven from. */
  refs: string[];
}

/**
 * The great O Antiphons, sung at the Magnificat from 17 to 23 December. The
 * Latin is ancient; the English is a plain rendering of it made for BibleLM.
 */
export const O_ANTIPHONS: Antiphon[] = [
  { latin: "O Sapientia", text: "O Wisdom, who came forth from the mouth of the Most High, reaching from end to end and ordering all things mightily and sweetly: come, and teach us the way of prudence.", refs: ["Sir 24:3", "Wis 8:1", "Isa 11:2-3"] },
  { latin: "O Adonai", text: "O Adonai, and leader of the house of Israel, who appeared to Moses in the fire of the burning bush and gave him the law on Sinai: come, and redeem us with an outstretched arm.", refs: ["Exod 3:2", "Exod 20:1-2", "Isa 33:22"] },
  { latin: "O Radix Jesse", text: "O Root of Jesse, standing as a sign for the peoples, before whom kings shall keep silence and to whom the nations shall pray: come, and deliver us, and delay no longer.", refs: ["Isa 11:1", "Isa 11:10", "Isa 52:15"] },
  { latin: "O Clavis David", text: "O Key of David, and sceptre of the house of Israel, who opens and no one shuts, who shuts and no one opens: come, and lead the prisoner out of the prison house, who sits in darkness and the shadow of death.", refs: ["Isa 22:22", "Rev 3:7", "Isa 42:7"] },
  { latin: "O Oriens", text: "O Morning Star, splendour of the light eternal and sun of justice: come, and give light to those who sit in darkness and the shadow of death.", refs: ["Mal 4:2", "Luke 1:78-79", "Isa 9:2"] },
  { latin: "O Rex Gentium", text: "O King of the nations, and their desire, the cornerstone who makes both one: come, and save the human race, which you fashioned from clay.", refs: ["Hag 2:7", "Isa 28:16", "Eph 2:14", "Gen 2:7"] },
  { latin: "O Emmanuel", text: "O Emmanuel, our king and lawgiver, the hope of the nations and their Saviour: come, and save us, O Lord our God.", refs: ["Isa 7:14", "Isa 33:22", "Gen 49:10"] },
];

/** The O Antiphon for a date (17 to 23 December), or null. */
export function oAntiphon(date = now()): Antiphon | null {
  if (date.getMonth() !== 11 || date.getDate() < 17 || date.getDate() > 23) return null;
  return O_ANTIPHONS[date.getDate() - 17];
}
