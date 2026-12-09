// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// A bar that sticks to the top of the page as it scrolls (the Gallery's
// filters, a trail's tally). Under window glass it is part of the page until
// it sticks: clear, so the page's glass runs on behind it unbroken. Once
// stuck it covers what scrolls under it, so then, and only then, it frosts
// (styles.css, [data-pane-bar][data-stuck]). Painted the page's ground all
// the time, it was a dark slab across the glass.

import { useEffect, useRef, useState } from "react";

function scrollParent(el: HTMLElement | null): HTMLElement | null {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

/**
 * Whether a sticky bar is stuck. Put `mark` on an empty element just above
 * the bar, and `data-stuck` on the bar while `stuck`.
 */
export function useStuck() {
  const mark = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = mark.current;
    if (!el) return;
    // Once the mark has scrolled out of sight, the bar under it is stuck.
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry!.isIntersecting), { root: scrollParent(el) });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [mark, stuck] as const;
}
