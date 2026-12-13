import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      css: false,
      // tests/visual is Playwright's (pnpm test:visual).
      exclude: ["**/node_modules/**", "tests/visual/**"],
    },
  }),
);
