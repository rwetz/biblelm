// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { describe, expect, it } from "vitest";
import { holyDayFor, holyDaysOf, thanksgiving } from "./holidays";

const on = (y: number, m: number, d: number) => holyDayFor(new Date(y, m - 1, d))?.id ?? null;

describe("the holy days the app dresses for", () => {
  it("knows Advent and Christmas", () => {
    expect(on(2026, 12, 6)).toBe("st-nicholas");
    expect(on(2026, 12, 8)).toBe("immaculate");
    expect(on(2026, 12, 12)).toBe("guadalupe");
    expect(on(2026, 12, 13)).toBe("rose-sunday");
    expect(on(2026, 12, 24)).toBe("christmas-eve");
    expect(on(2026, 12, 25)).toBe("christmas");
    expect(on(2027, 1, 1)).toBe("new-year");
    expect(on(2027, 1, 3)).toBe("epiphany");
    expect(on(2026, 12, 16)).toBeNull();
  });

  it("knows Lent, the Triduum and Easter", () => {
    expect(on(2027, 2, 9)).toBe("mardi-gras");
    expect(on(2027, 2, 10)).toBe("ash-wednesday");
    expect(on(2027, 3, 21)).toBe("palm-sunday");
    expect(on(2027, 3, 25)).toBe("holy-thursday");
    expect(on(2027, 3, 26)).toBe("good-friday");
    expect(on(2027, 3, 27)).toBe("holy-saturday");
    expect(on(2027, 3, 28)).toBe("easter");
    expect(on(2027, 5, 16)).toBe("pentecost");
  });

  it("lets the holier day win when two fall together", () => {
    expect(on(2024, 2, 14)).toBe("ash-wednesday"); // and Valentine's
    expect(on(2027, 2, 14)).toBe("valentine");
    expect(on(2027, 3, 17)).toBe("st-patrick");
    expect(on(2027, 3, 25)).toBe("holy-thursday"); // the Annunciation moves to 5 April
    expect(on(2027, 4, 5)).toBe("annunciation");
  });

  it("knows the autumn", () => {
    expect(on(2026, 10, 31)).toBe("all-hallows-eve");
    expect(on(2026, 11, 1)).toBe("all-saints");
    expect(on(2026, 11, 2)).toBe("all-souls");
    expect(thanksgiving(2026).getDate()).toBe(26);
    expect(thanksgiving(2027).getDate()).toBe(25);
    expect(on(2026, 11, 26)).toBe("thanksgiving");
  });

  it("dresses for some two dozen days a year, each once", () => {
    const days = holyDaysOf(2027);
    expect(days.length).toBeGreaterThanOrEqual(24);
    const ids = days.map((d) => d.id).filter((id) => id !== "rose-sunday");
    expect(new Set(ids).size).toBe(ids.length);
  });
});
