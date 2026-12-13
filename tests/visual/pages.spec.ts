// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Each page in each classic scheme, held still: a fixed day (so the hero,
// the plates and the readings are the same every run), glass off, the
// battery saver on (art holds still), and no motion.

import { expect, test, type Page } from "@playwright/test";

const SCHEMES = [
  { id: "vellum", mode: "light" },
  { id: "nocturne", mode: "dark" },
] as const;

const PAGES = [
  { id: "home", nav: "Home" },
  { id: "read", nav: "Read" },
  { id: "settings", nav: "Settings" },
] as const;

async function prepare(page: Page, mode: "light" | "dark") {
  await page.addInitScript((mode) => {
    if (sessionStorage.getItem("visual-ready")) return;
    sessionStorage.setItem("visual-ready", "1");
    localStorage.clear();
    localStorage.setItem("biblelm:theme", "scriptorium");
    localStorage.setItem("biblelm:mode", mode);
    localStorage.setItem("biblelm:glass-chrome", "off");
    localStorage.setItem(
      "biblelm:study",
      JSON.stringify({ welcomed: true, saver: "on", devMode: true, devDate: "2026-12-13", location: { book: "John", chapter: 1, verse: 1 } }),
    );
  }, mode);
}

for (const scheme of SCHEMES)
  for (const p of PAGES)
    test(`${p.id} in ${scheme.id}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme: scheme.mode });
      await prepare(page, scheme.mode);
      await page.goto("/");
      await page.getByRole("button", { name: p.nav, exact: true }).first().click();
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      // Let lazy pages and their dithered art settle.
      await page.waitForTimeout(1200);
      // Nothing is typed, so the search boxes' haze (canvas[data-seek]) is blank.
      await expect(page).toHaveScreenshot(`${p.id}-${scheme.id}.png`);
    });
