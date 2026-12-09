// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The app icon (assets/app-icon.png): the Nexis brand heptagram, woven, in
// the old icon's gilt (#c8962a) on a clear ground, dithered like the app's
// plates. Ordered (Bayer 8x8) dots, 8 px each at 1024; fullest at the top
// left, thinning to the lower right; a solid rim one dot wide so the outline
// stays crisp down to 16 px. The path is the kit's own (MARK in
// @nexis/design src/icon/heptagram.tsx).
//
//   node scripts/art/app-icon.mjs      then: pnpm tauri icon assets/app-icon.png
//
// Draws in headless Edge through nexis-design's playwright-core (BibleLM has
// none): NEXIS_DESIGN points at that checkout, ../../nexis-suite/nexis-design
// by default.

import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "../..");
const kit = resolve(process.env.NEXIS_DESIGN ?? join(root, "../../nexis-suite/nexis-design"));
const { chromium } = await import(pathToFileURL(join(kit, "node_modules/playwright-core/index.mjs")).href);
const source = readFileSync(join(root, "node_modules/@nexis/design/src/icon/heptagram.tsx"), "utf8");
const mark = source.match(/const MARK =\s*"([^"]+)"/)[1];

const browser = await chromium.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
const page = await browser.newPage();
const result = await page.evaluate(
  async ({ mark }) => {
    const SIZE = 1024;
    const GILT = [200, 150, 42];
    // The shape as an alpha mask, drawn from an SVG.
    const mask = async (svg) => {
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = SIZE;
      const x = c.getContext("2d");
      x.drawImage(img, 0, 0, SIZE, SIZE);
      return x.getImageData(0, 0, SIZE, SIZE).data;
    };
    // The woven mark sits on a 1024 grid; pad it a little inside the icon.
    const woven = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 40 944 944" width="${SIZE}" height="${SIZE}"><path d="${mark}" fill="#000"/></svg>`;

    // A tone grid (1 = ink), DOT px per dot.
    const DOT = 8;
    const make = async (svg) => {
      const m = await mask(svg);
      const n = SIZE / DOT;
      const tone = new Float32Array(n * n);
      const inside = new Uint8Array(n * n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let a = 0;
          for (let dy = 0; dy < DOT; dy++) for (let dx = 0; dx < DOT; dx++) a += m[((y * DOT + dy) * SIZE + x * DOT + dx) * 4 + 3];
          a /= DOT * DOT * 255;
          inside[y * n + x] = a > 0.5 ? 1 : 0;
          // Light from the top left: the upper left of the mark is fullest,
          // the lower right thins to engraving.
          const lightness = (x + y) / (2 * n);
          tone[y * n + x] = a > 0.5 ? 1.0 - 0.55 * lightness : 0;
        }
      // Ordered (Bayer 8x8) dither: even dots on a flat tone, where error
      // diffusion drew stripes. The rim, one dot wide, stays solid so the
      // outline is crisp and the mark still reads at 16 px.
      const B = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
      const bits = new Uint8Array(n * n);
      const at = (x, y) => (x >= 0 && y >= 0 && x < n && y < n ? inside[y * n + x] : 0);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const i = y * n + x;
          if (!inside[i]) continue;
          const rim = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
          bits[i] = rim || tone[i] > (B[(y & 7) * 8 + (x & 7)] + 0.5) / 64 ? 1 : 0;
        }
      const c = document.createElement("canvas");
      c.width = c.height = SIZE;
      const x = c.getContext("2d");
      x.fillStyle = `rgb(${GILT.join(",")})`;
      for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) if (bits[y * n + xx]) x.fillRect(xx * DOT, y * DOT, DOT, DOT);
      return c.toDataURL("image/png");
    };
    return { woven: await make(woven) };
  },
  { mark },
);
writeFileSync(join(root, "assets/app-icon.png"), Buffer.from(result.woven.split(",")[1], "base64"));
await browser.close();
console.log("assets/app-icon.png");
