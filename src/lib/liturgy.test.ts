// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it } from "vitest";
import { adventWreath, oAntiphon, O_ANTIPHONS, romanDay, sundayCycle } from "./liturgy";
import { lessonRef } from "./lectionary";
import { parseOsis } from "./canon";
import { SEASON_VERSES, verseOfTheDay } from "@/features/home/HomeView";

const on = (y: number, m: number, d: number) => romanDay(new Date(y, m - 1, d));

describe("the Roman calendar", () => {
  it("names the days of Advent, with Gaudete in rose", () => {
    expect(on(2026, 12, 16).name).toBe("Wednesday of the Third Week of Advent");
    expect(on(2026, 11, 29).name).toBe("First Sunday of Advent");
    const gaudete = on(2026, 12, 13);
    expect(gaudete).toMatchObject({ name: "Third Sunday of Advent", also: "Gaudete Sunday", colour: "rose", season: "Advent" });
    expect(gaudete.readings?.[0].gospel).toBe("John 1:6-8, 19-28");
  });

  it("follows the three-year Sunday cycle", () => {
    expect(sundayCycle(new Date(2026, 11, 16))).toBe("B");
    expect(sundayCycle(new Date(2026, 5, 1))).toBe("A");
    expect(sundayCycle(new Date(2025, 5, 1))).toBe("C");
  });

  it("keeps the Marian feasts of December, and moves the Immaculate Conception off a Sunday", () => {
    expect(on(2026, 12, 8)).toMatchObject({ name: "The Immaculate Conception of the Blessed Virgin Mary", rank: "solemnity", obligation: true });
    expect(on(2026, 12, 12).name).toBe("Our Lady of Guadalupe");
    expect(on(2024, 12, 8).name).toBe("Second Sunday of Advent");
    expect(on(2024, 12, 9)).toMatchObject({ name: "The Immaculate Conception of the Blessed Virgin Mary", obligation: false });
  });

  it("keeps Christmas and its octave", () => {
    const xmas = on(2026, 12, 25);
    expect(xmas).toMatchObject({ name: "The Nativity of the Lord", also: "Christmas", obligation: true, colour: "white", plate: "dore-194" });
    expect(xmas.readings?.map((r) => r.mass)).toEqual(["The Vigil", "At Midnight", "At Dawn", "During the Day"]);
    expect(on(2026, 12, 26).name).toBe("Saint Stephen, the First Martyr");
    expect(on(2026, 12, 27).name).toBe("The Holy Family of Jesus, Mary and Joseph");
    expect(on(2026, 12, 29).name).toBe("The Fifth Day within the Octave of Christmas");
    // Christmas on a Sunday: the Holy Family on Friday the 30th.
    expect(on(2022, 12, 30).name).toBe("The Holy Family of Jesus, Mary and Joseph");
    expect(on(2027, 1, 1)).toMatchObject({ name: "Mary, the Holy Mother of God", obligation: true });
    expect(on(2028, 1, 1).obligation).toBe(false); // a Saturday
  });

  it("puts Epiphany on a Sunday and the Baptism after it", () => {
    expect(on(2027, 1, 3).name).toBe("The Epiphany of the Lord");
    expect(on(2027, 1, 10).name).toBe("The Baptism of the Lord");
    expect(on(2027, 1, 17).name).toBe("Second Sunday in Ordinary Time");
    // Epiphany on the 7th: the Baptism the next day.
    expect(on(2024, 1, 7).name).toBe("The Epiphany of the Lord");
    expect(on(2024, 1, 8).name).toBe("The Baptism of the Lord");
    expect(on(2024, 1, 9).name).toBe("Tuesday of the First Week in Ordinary Time");
  });

  it("keeps Lent, Holy Week and Easter", () => {
    expect(on(2027, 2, 10)).toMatchObject({ name: "Ash Wednesday", season: "Lent", colour: "violet" });
    expect(on(2027, 2, 11).name).toBe("Thursday after Ash Wednesday");
    expect(on(2027, 3, 7)).toMatchObject({ name: "Fourth Sunday of Lent", also: "Laetare Sunday", colour: "rose" });
    expect(on(2027, 3, 21).also).toBe("Palm Sunday");
    expect(on(2027, 3, 25).name).toBe("Holy Thursday");
    expect(on(2027, 3, 26)).toMatchObject({ name: "Good Friday", colour: "red", plate: "dore-210" });
    expect(on(2027, 3, 28).name).toBe("Easter Sunday of the Resurrection of the Lord");
    expect(on(2027, 3, 30).name).toBe("Tuesday within the Octave of Easter");
    expect(on(2027, 4, 4).also).toBe("Divine Mercy Sunday");
    expect(on(2027, 5, 9).name).toBe("The Ascension of the Lord");
    expect(on(2027, 5, 16).name).toBe("Pentecost Sunday");
    expect(on(2027, 5, 23).name).toBe("The Most Holy Trinity");
  });

  it("moves the Annunciation out of Holy Week, and the Baptist off the Sacred Heart", () => {
    expect(on(2027, 4, 5).name).toBe("The Annunciation of the Lord");
    expect(on(2027, 3, 19).name).toBe("Saint Joseph, Spouse of the Blessed Virgin Mary");
    expect(on(2022, 6, 24).name).toBe("The Most Sacred Heart of Jesus");
    expect(on(2022, 6, 23).name).toBe("The Nativity of Saint John the Baptist");
  });

  it("lets a solemnity or a feast of the Lord take an ordinary Sunday, but not a saint's feast", () => {
    expect(on(2026, 11, 1)).toMatchObject({ name: "All Saints", obligation: true });
    expect(on(2026, 11, 2).also).toBe("All Souls' Day");
    expect(on(2025, 2, 2).name).toBe("The Presentation of the Lord");
    expect(on(2026, 5, 3).name).toBe("Fifth Sunday of Easter"); // not Philip and James
    expect(on(2026, 8, 15).obligation).toBe(false); // a Saturday
  });

  it("counts Ordinary Time back from Christ the King", () => {
    expect(on(2026, 11, 22).name).toBe("Our Lord Jesus Christ, King of the Universe");
    expect(on(2026, 11, 15).name).toBe("Thirty-Third Sunday in Ordinary Time");
    expect(on(2026, 10, 21).name).toBe("Wednesday of the Twenty-Ninth Week in Ordinary Time");
  });

  it("reads every reference it gives", () => {
    for (let t = new Date(2026, 0, 1); t.getFullYear() < 2029; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1))
      for (const r of romanDay(t).readings ?? [])
        for (const ref of [r.first, r.psalm, r.second, r.gospel].filter((x): x is string => !!x && !x.startsWith("Luke 1:46") && !x.startsWith("Isa 12")))
          expect(lessonRef(ref), `${ref} on ${t.toDateString()}`).not.toBeNull();
    for (const a of O_ANTIPHONS) for (const ref of a.refs) expect(lessonRef(ref), ref).not.toBeNull();
  });
});

describe("Advent and Christmas", () => {
  it("lights the wreath a candle a week", () => {
    expect(adventWreath(new Date(2026, 11, 16))).toEqual({ lit: 3, christ: false, daysToChristmas: 9 });
    expect(adventWreath(new Date(2026, 10, 29))?.lit).toBe(1);
    expect(adventWreath(new Date(2026, 11, 25))).toMatchObject({ christ: true, lit: 4 });
    expect(adventWreath(new Date(2027, 0, 10))?.christ).toBe(true);
    expect(adventWreath(new Date(2027, 0, 11))).toBeNull();
  });

  it("sings the O Antiphons from the 17th to the 23rd", () => {
    expect(oAntiphon(new Date(2026, 11, 16))).toBeNull();
    expect(oAntiphon(new Date(2026, 11, 17))?.latin).toBe("O Sapientia");
    expect(oAntiphon(new Date(2026, 11, 23))?.latin).toBe("O Emmanuel");
    expect(oAntiphon(new Date(2026, 11, 24))).toBeNull();
  });
});

describe("the verse of the day follows the season", () => {
  it("lists only real verses", () => {
    for (const list of Object.values(SEASON_VERSES)) for (const v of list) expect(parseOsis(v), v).toBeTruthy();
  });
  it("is about his coming, birth, death and rising in the great seasons", () => {
    const osis = (d: Date) => { const r = verseOfTheDay(d); return `${r.book}.${r.chapter}.${r.verse}`; };
    expect(SEASON_VERSES.coming).toContain(osis(new Date(2026, 11, 16)));
    expect(SEASON_VERSES.birth).toContain(osis(new Date(2026, 11, 30)));
    expect(SEASON_VERSES.passion).toContain(osis(new Date(2027, 2, 26)));
    expect(SEASON_VERSES.resurrection).toContain(osis(new Date(2027, 3, 20)));
  });
});
