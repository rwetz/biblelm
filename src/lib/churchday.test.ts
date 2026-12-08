import { describe, expect, it } from "vitest";
import { churchDay } from "./lectionary";

describe("the church day in words", () => {
  it("spells out the week of a season", () => {
    expect(churchDay("Week of 2 Advent, Monday")).toBe("Monday in the second week of Advent");
    expect(churchDay("Week of Last Epiphany, Friday")).toBe("Friday in the last week of the Epiphany");
    expect(churchDay("Week of 6 Easter, Thursday")).toBe("Thursday in the sixth week of Easter");
  });

  it("names the propers after Pentecost and leaves named days alone", () => {
    expect(churchDay("Proper 12, Tuesday")).toBe("Tuesday of Proper 12, after Pentecost");
    expect(churchDay("The First Sunday of Advent")).toBe("The First Sunday of Advent");
    expect(churchDay("Easter Week, Monday")).toBe("Easter Week, Monday");
  });
});
