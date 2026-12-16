// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Retakes the landing site's screenshots (site/public/shots) from the running
// study app, in Nocturne and Vellum: Genesis 1 in the reader, and the same
// chapter with the verse panel open on a Hebrew word. Start the app first
// (pnpm dev, or set URL), then: node scripts/site-shots.mjs

import { chromium } from "@playwright/test";

const URL = process.env.URL ?? "http://localhost:1420";
const OUT = "site/public/shots";

const browser = await chromium.launch({ channel: process.env.CI ? undefined : "msedge" });
for (const [name, mode] of [["nocturne", "dark"], ["vellum", "light"]]) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5, colorScheme: mode, reducedMotion: "reduce" });
  await page.addInitScript((mode) => {
    if (sessionStorage.getItem("shots")) return;
    sessionStorage.setItem("shots", "1");
    localStorage.clear();
    localStorage.setItem("biblelm:theme", "scriptorium");
    localStorage.setItem("biblelm:mode", mode);
    localStorage.setItem("biblelm:glass-chrome", "off");
    localStorage.setItem("biblelm:study", JSON.stringify({ welcomed: true, saver: "on", location: { book: "Gen", chapter: 1, verse: 1 } }));
  }, mode);
  await page.goto(URL);
  await page.locator("nav").getByText("Read", { exact: true }).first().click();
  // Not networkidle: the dev server's timing probe polls every few seconds.
  await page.waitForSelector('[data-v="1"]', { timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/reader-${name}.jpg`, type: "jpeg", quality: 86 });

  // The verse panel on Genesis 1:1, then its first Hebrew word.
  await page.locator('[data-v="1"]').first().click();
  await page.waitForTimeout(1500);
  const word = page.getByRole("button", { name: /^beginning/i }).first();
  if (await word.count()) {
    await word.click();
    await page.waitForTimeout(1500);
  }
  await page.screenshot({ path: `${OUT}/study-${name}.jpg`, type: "jpeg", quality: 86 });
  await page.close();
  console.log(`shots: ${name}`);
}
await browser.close();
