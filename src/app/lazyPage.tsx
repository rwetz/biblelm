// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A page loaded only when it is first opened, as its own chunk, with a
// `preload` to fetch it early (App fetches every page once the window is
// idle, so moving between pages stays instant). React.lazy keeps a failed
// load for good, so after a failure the page gets a fresh lazy component:
// the error boundary's "try again" then really tries again.
// A page already fetched is drawn at once: React.lazy would still suspend on
// it the first time, and React holds a fallback up for about 300 ms.

import { lazy, useEffect, useState, type ComponentType } from "react";
import { CrossLoader } from "@/art/Art";

export interface LazyPage {
  (): React.ReactNode;
  preload: () => Promise<unknown>;
}

export function lazyPage<M>(load: () => Promise<M>, pick: (m: M) => ComponentType): LazyPage {
  let ready: ComponentType | undefined;
  let pending: Promise<{ default: ComponentType }> | undefined;
  const get = () =>
    (pending ??= load().then(
      (m) => ({ default: (ready = pick(m)) }),
      (err) => {
        pending = undefined;
        Lazy = lazy(get);
        throw err;
      },
    ));
  let Lazy = lazy(get);
  // Chosen once per visit: changing it as the chunk lands would remount the page and lose its state.
  // Its own component, since App calls Page as a function and so it can hold no hooks.
  const Visit = () => {
    const [Ready] = useState(() => ready);
    return Ready ? <Ready /> : <Lazy />;
  };
  const Page = () => <Visit />;
  return Object.assign(Page, { preload: () => get().catch(() => {}) });
}

/**
 * While a page's chunk loads: nothing for a moment (from disk it is a blink),
 * then the cross, so a slow network still shows something is coming.
 */
export function PageLoading() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 300);
    return () => clearTimeout(t);
  }, []);
  return <div className="grid flex-1 place-items-center">{shown && <CrossLoader label="Opening the page" />}</div>;
}

/** Fetch every page, one after another, once the window has nothing better to do. */
export function preloadWhenIdle(pages: { preload: () => Promise<unknown> }[]) {
  const idle = (fn: () => void) =>
    typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, { timeout: 4000 }) : globalThis.setTimeout(fn, 1500);
  idle(() => void pages.reduce<Promise<unknown>>((chain, p) => chain.then(p.preload), Promise.resolve()));
}
