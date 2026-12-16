// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The landing site's entry. Faces are the app's: true blackletter for the
// name and the big titles, EB Garamond for everything else.

import "@fontsource/unifrakturmaguntia/400.css";
import "@fontsource-variable/eb-garamond/index.css";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "./site.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { ThemeProvider } from "./theme";
import { Nav } from "./sections/Nav";
import { Hero } from "./sections/Hero";
import { Finding } from "./sections/Finding";
import { Reader } from "./sections/Reader";
import { Gallery } from "./sections/Gallery";
import { Numbers } from "./sections/Numbers";
import { Nave } from "./sections/Nave";
import { Close } from "./sections/Close";

function Site() {
  return (
    <div className="grain">
      <a href="#finding" className="caps sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-bg focus:px-4 focus:py-2">
        Skip to the page
      </a>
      <Nav />
      <main>
        <Hero />
        <Finding />
        <Reader />
        <Numbers />
        <Gallery />
        <Nave />
      </main>
      <Close />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <Site />
        </MotionConfig>
      </LazyMotion>
    </ThemeProvider>
  </StrictMode>,
);
