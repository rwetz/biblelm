// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The landing site (site/), built apart from the app: its own root, public
// folder and output, sharing the app's dither engine and fonts. See site/README.md.

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "fs";
import { resolve } from "path";

const VERSION = (JSON.parse(readFileSync(resolve(__dirname, "package.json"), "utf8")) as { version: string }).version;

export default defineConfig({
  root: resolve(__dirname, "site"),
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  clearScreen: false,
  server: { port: 1430, strictPort: true },
  preview: { port: 1432, strictPort: true },
  build: { outDir: resolve(__dirname, "dist-site"), emptyOutDir: true },
  resolve: { alias: { "@": resolve(__dirname, "./src") } },
});
