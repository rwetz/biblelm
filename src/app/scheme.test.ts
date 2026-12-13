import { describe, expect, it } from "vitest";
import { DEFAULT_PLACES, effectOf, GLASS_PRESETS } from "./glass";
import { nextScheme, SCHEMES, swatch } from "./scheme";

// WCAG relative luminance and contrast, for hex colours.
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe("schemes", () => {
  it("has unique ids, and each theme a light and a dark", () => {
    expect(new Set(SCHEMES.map((s) => s.id)).size).toBe(SCHEMES.length);
    for (const s of SCHEMES) {
      const other = SCHEMES.find((x) => x.id === nextScheme(s.id))!;
      expect(other.theme.id).toBe(s.theme.id);
      expect(other.mode).not.toBe(s.mode);
      expect(nextScheme(other.id)).toBe(s.id);
    }
  });

  it("reads: ink on paper, muted ink and the accent stay legible", () => {
    for (const s of SCHEMES) {
      const c = swatch(s);
      expect(contrast(c.ink!, c.paper!), `${s.id} ink`).toBeGreaterThan(10);
      expect(contrast(c.muted!, c.paper!), `${s.id} muted`).toBeGreaterThan(4.5);
      expect(contrast(c.accent!, c.paper!), `${s.id} accent`).toBeGreaterThan(3.5);
    }
  });
});

describe("glass", () => {
  it("offers the five window glass presets only", () => {
    expect(GLASS_PRESETS.map((p) => p.id)).toEqual(["off", "clear", "regular", "frosted", "tinted"]);
  });

  it("frosts every place that follows the preset under Frosted, and nothing when glass is off or a place is solid", () => {
    expect(effectOf(DEFAULT_PLACES.side, "frosted")).toBe("frosted");
    expect(effectOf(DEFAULT_PLACES.side, "regular")).toBe("none");
    expect(effectOf({ glass: true, effect: "reeded" }, "off")).toBe("none");
    expect(effectOf({ glass: false, effect: "block" }, "regular")).toBe("none");
    expect(effectOf({ glass: true, effect: "block" }, "clear")).toBe("block");
  });
});
