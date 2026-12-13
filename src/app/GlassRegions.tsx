// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// Glass place by place (src/app/glass.ts). Marks <html> with which places are
// not glass (data-glass-off), which effect each wears (data-fx-<place>) and
// Tinted's colour (--glass-tint-color), for styles.css. Behind the bars, the
// sidebar and the page it draws one fixed layer each, under the window and
// over the backdrop, cut to the part's box, wearing the kit's real frosted,
// reeded or block texture. The filter is never on a part itself: a part with
// a backdrop filter would blind every glass control inside it (Nexis R6.10).

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTexturedGlass, useTheme } from "@nexis/design";
import { effectOf, type GlassPlace, PITCH, PLACES } from "./glass";
import { useSaving } from "@/lib/power";
import { useStudy } from "@/store/study";

type Region = "bars" | "side" | "main";
type Box = { region: Region; top: number; left: number; width: number; height: number };

const REGIONS: { region: Region; selector: string }[] = [
  { region: "bars", selector: '[data-app-shell] [data-slot="title-bar"]' },
  { region: "bars", selector: '[data-app-shell] [data-slot="status-bar"]' },
  { region: "side", selector: '[data-app-shell] [data-glass-region="side"]' },
  { region: "main", selector: "[data-app-shell] main[data-study-pane]" },
];

export function GlassRegions() {
  const { glassChrome } = useTheme();
  const places = useStudy((s) => s.glassPlaces);
  const tint = useStudy((s) => s.glassTintColor);
  const size = useStudy((s) => s.glassSize);
  const saving = useSaving();
  const on = glassChrome !== "off";
  const fx = Object.fromEntries(PLACES.map((p) => [p.id, effectOf(places[p.id], glassChrome)])) as Record<GlassPlace, ReturnType<typeof effectOf>>;
  const off = on ? PLACES.filter((p) => !places[p.id].glass).map((p) => p.id) : [];
  const fxKey = JSON.stringify(fx);
  const textured = on && (["bars", "side", "main"] as Region[]).some((r) => fx[r] !== "none");
  const [boxes, setBoxes] = useState<Box[]>([]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const effects: Record<string, string> = JSON.parse(fxKey);
    if (off.length) root.setAttribute("data-glass-off", off.join(" "));
    else root.removeAttribute("data-glass-off");
    for (const p of PLACES) {
      if (on && effects[p.id] !== "none") root.setAttribute(`data-fx-${p.id}`, effects[p.id]);
      else root.removeAttribute(`data-fx-${p.id}`);
    }
    if (textured) root.setAttribute("data-glass-textured", "");
    else root.removeAttribute("data-glass-textured");
    root.style.setProperty("--fx-rib", `${PITCH[size].reeded}px`);
    root.style.setProperty("--fx-cell", `${PITCH[size].block}px`);
    if (glassChrome === "tinted" && tint) {
      root.setAttribute("data-glass-tint", "");
      root.style.setProperty("--glass-tint-color", tint);
    } else {
      root.removeAttribute("data-glass-tint");
      root.style.removeProperty("--glass-tint-color");
    }
  }, [on, off.join(" "), fxKey, textured, size, tint, glassChrome]);

  // Where each part is, kept as the window and the sidebar change.
  useEffect(() => {
    if (!textured) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next: Box[] = [];
        for (const { region, selector } of REGIONS) {
          const el = document.querySelector<HTMLElement>(selector);
          if (!el) continue;
          const r = el.getBoundingClientRect();
          // Outward to whole pixels, so neighbouring layers meet with no seam.
          const top = Math.floor(r.top), left = Math.floor(r.left);
          if (r.width && r.height) next.push({ region, top, left, width: Math.ceil(r.right) - left, height: Math.ceil(r.bottom) - top });
        }
        setBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    const shell = document.querySelector("[data-app-shell]");
    if (shell) observer.observe(shell);
    for (const { selector } of REGIONS) {
      const el = document.querySelector(selector);
      if (el) observer.observe(el);
    }
    const changes = new MutationObserver(measure);
    if (shell) changes.observe(shell, { childList: true });
    window.addEventListener("resize", measure);
    // A part that slides or scales in is measured mid-move; measure again
    // once anything in the window finishes moving (a transform fires no resize).
    document.addEventListener("animationend", measure, true);
    document.addEventListener("transitionend", measure, true);
    const settle = [300, 1200].map((ms) => window.setTimeout(measure, ms));
    return () => {
      settle.forEach(clearTimeout);
      document.removeEventListener("animationend", measure, true);
      document.removeEventListener("transitionend", measure, true);
      cancelAnimationFrame(frame);
      observer.disconnect();
      changes.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [textured]);

  if (!textured) return null;
  return (
    <>
      {boxes.map((b, i) => {
        const kind = fx[b.region];
        if (kind === "none") return null;
        const style: React.CSSProperties = { position: "fixed", zIndex: -1, top: b.top, left: b.left, width: b.width, height: b.height, pointerEvents: "none" };
        // Block glass bends twice (across and down) in each colour, six passes
        // over the whole box; over the page that is too slow to scroll, so
        // there it wears the block pattern over a plain blur instead.
        const light = kind === "block" && b.region === "main";
        // Saving the battery, reeded and block glass keep their pattern, drawn
        // flat: no bend and no blur. Frosted glass is all blur, so it goes.
        if (saving) return kind === "frosted" ? null : <Textured key={`${i}-${kind}-${size}-flat`} kind={kind} light flat pitch={PITCH[size][kind]} style={style} />;
        return <Textured key={`${i}-${kind}-${size}-${light}`} kind={kind} light={light} pitch={kind === "frosted" ? 0 : PITCH[size][kind]} style={style} />;
      })}
    </>
  );
}

function Textured({ kind, pitch, light, flat = false, style }: { kind: "reeded" | "block" | "frosted"; pitch: number; light: boolean; flat?: boolean; style: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useTexturedGlass(ref, { texture: kind, ...(pitch ? { pitch } : {}), frost: kind === "frosted" ? 18 : undefined, disabled: light });
  const blur = light && !flat ? { backdropFilter: "blur(7px) saturate(1.4)", WebkitBackdropFilter: "blur(7px) saturate(1.4)" } : {};
  return <div ref={ref} aria-hidden data-glass-layer={kind} data-glass-flat={flat || undefined} style={{ ...style, ...blur }} />;
}
