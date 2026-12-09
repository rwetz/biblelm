import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { appendFileSync, existsSync, readFileSync } from "fs";
import { resolve } from "path";

const VERSION = (JSON.parse(readFileSync(resolve(__dirname, "package.json"), "utf8")) as { version: string }).version;

// Dev only: prints the app's render timing (src/lib/perfDebug.ts) in this
// terminal, one line a second while it is on, and appends it to
// node_modules/.biblelm-perf.log. The file node_modules/.biblelm-perf-on
// turns the timing on in a running app without touching it (it asks
// GET /__perf every few seconds).
const PERF_LOG = resolve(__dirname, "node_modules/.biblelm-perf.log");
const PERF_ON = resolve(__dirname, "node_modules/.biblelm-perf-on");
function perfLog(): Plugin {
  const pad = (v: unknown, n: number) => String(v ?? "-").padStart(n);
  return {
    name: "biblelm-perf-log",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__perf", (req, res) => {
        if (req.method === "GET") {
          res.setHeader("content-type", "application/json");
          return res.end(JSON.stringify({ on: existsSync(PERF_ON) }));
        }
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", () => {
          res.statusCode = 204;
          res.end();
          try {
            const r = JSON.parse(body);
            const say = (line: string) => {
              console.log(line);
              appendFileSync(PERF_LOG, `${line}\n`);
            };
            if (r.note) return say(`[perf] ${r.note}`);
            const time = new Date().toTimeString().slice(0, 8);
            say(
              `[perf ${time}] ${String(r.page).padEnd(9)} ` +
                `fps ${pad(r.fps, 3)}  p95 ${pad(r.p95, 5)}ms  worst ${pad(r.worst, 5)}ms | ` +
                `slow frames ${pad(r.slow, 2)} (${r.slowMs}ms: script ${r.slowScript}, layout ${r.slowLayout}) | ` +
                `react ${pad(r.commits, 3)} commits ${pad(r.renderMs, 6)}ms, max ${r.renderMax}ms ${r.slowest} | ` +
                `glass ${r.bends} bends ${r.bendKpx}k px @${r.dpr}x` +
                (r.endless?.length ? ` | endless: ${r.endless.join(", ")}` : "") +
                (r.culprits?.length ? `
    slow script: ${r.culprits.join("; ")}` : ""),
            );
          } catch {
            // Not a timing line.
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), perfLog()],
  // About shows it (SettingsView).
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: [
        "**/src-tauri/**",
        "**/.venv/**",
        // The Lab's data/ and runs/ at the repo root. Not "**/data/**": that
        // also hid public/data, so Vite never saw newly built data files.
        resolve(__dirname, "data") + "/**",
        resolve(__dirname, "runs") + "/**",
        "**/data-src/**",
        "**/art-src/**",
      ],
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
});
