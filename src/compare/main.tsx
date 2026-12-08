// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The comparison page (compare.html, served by `pnpm dev` at /compare.html,
// never built into the app): comparative versioning, two versions of each
// component side by side, the preferred one marked. See ComparePage.tsx.

import "@fontsource/unifrakturmaguntia/400.css";
import "@fontsource-variable/eb-garamond/index.css";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "./compare.css";
import { domAnimation, LazyMotion } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider, TooltipProvider } from "@nexis/design";
import { SCRIPTORIUM_ID, scriptorium, tenebrae } from "../app/theme";
import { ComparePage } from "./ComparePage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={domAnimation} strict>
      <ThemeProvider storageKey="biblelm-compare" defaultThemeId={SCRIPTORIUM_ID} customThemes={[scriptorium, tenebrae]}>
        <TooltipProvider delayDuration={300}>
          <ComparePage />
        </TooltipProvider>
      </ThemeProvider>
    </LazyMotion>
  </StrictMode>,
);
