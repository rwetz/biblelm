// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Visual regression: Home, Read and Settings in Vellum and Nocturne, compared
// against pictures taken on Linux in CI (tests/visual). Locally it runs in the
// installed Edge (no browser download) and keeps its own Windows pictures,
// which are not committed.

import { defineConfig } from "@playwright/test";

const ci = !!process.env.CI;

export default defineConfig({
  testDir: "tests/visual",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}-{platform}{ext}",
  fullyParallel: false,
  workers: 1,
  retries: ci ? 1 : 0,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide" } },
  use: {
    baseURL: "http://localhost:1431",
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    colorScheme: "light",
    ...(ci ? {} : { channel: "msedge" }),
  },
  webServer: {
    command: "pnpm vite --port 1431 --strictPort",
    url: "http://localhost:1431",
    reuseExistingServer: !ci,
    timeout: 120_000,
  },
});
