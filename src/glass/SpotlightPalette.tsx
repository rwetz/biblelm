// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The command palette as the kit's GlassSpotlight, for while window glass is
// on (docs/GLASS-PLAN.md, step 7): the same commands (useCommands in App.tsx),
// grouped and ranked as the palette groups and ranks them, on one pane of
// liquid glass. Each command carries its group's dithered ornament, as the
// palette's group headings do (GROUP_ORNAMENT); with ornaments off, the icon.

import { useEffect, useState } from "react";
import { GlassSpotlight, useTheme, type PaletteCommand } from "@nexis/design";
import { dither, inkColor, loadImage, paint, toneGrid } from "@/art/dither";
import { ORNAMENTS, ornamentSrc, type OrnamentName } from "@/art/ornaments";
import { GROUP_ORNAMENT } from "@/app/Palette";
import { useStudy } from "@/store/study";

// A palette lists about a hundred commands and ten marks. As live Dither
// canvases (Ornament) that was a hundred canvases, size observers and
// dithers each time it opened, a quarter of a second; here each group's mark
// is dithered once, at the 16px it is drawn, and every row shares the image.
const SIZE = 16;
const markCache = new Map<string, Promise<string>>();

function markUrl(name: OrnamentName, dark: boolean, epoch: number): Promise<string> {
  const dpr = window.devicePixelRatio || 1;
  const key = `${name}|${dark}|${epoch}|${dpr}`;
  let url = markCache.get(key);
  if (!url) {
    url = loadImage(ornamentSrc(name, dark)).then((img) => {
      const { w: ow, h: oh } = ORNAMENTS[name];
      // Fit the 16px square: upright marks by height, a wide one (the fleuron) by width.
      const scale = SIZE / Math.max(ow, oh);
      const w = Math.max(1, Math.round(ow * scale * dpr));
      const h = Math.max(1, Math.round(oh * scale * dpr));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      const bits = dither(toneGrid(img, w, h, 50, 50), w, h, "atkinson");
      // Light: the ink dots; dark: the lit ones (as Dither draws them).
      paint(ctx, ctx.createImageData(w, h), bits, w, h, inkColor(document.body), dark);
      return canvas.toDataURL();
    });
    markCache.set(key, url);
  }
  return url;
}

function Mark({ name }: { name: OrnamentName }) {
  const { resolvedMode, paletteEpoch } = useTheme();
  const dark = resolvedMode === "dark";
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    markUrl(name, dark, paletteEpoch).then((u) => live && setUrl(u), () => {});
    return () => {
      live = false;
    };
  }, [name, dark, paletteEpoch]);
  const { w, h } = ORNAMENTS[name];
  return url ? <img src={url} alt="" draggable={false} className={w > h ? "w-4" : "h-4"} style={{ imageRendering: "pixelated" }} /> : <span className="size-4" />;
}

export function SpotlightPalette({ open, onOpenChange, commands }: { open: boolean; onOpenChange: (o: boolean) => void; commands: readonly PaletteCommand[] }) {
  const marks = useStudy((s) => s.ornaments && s.illustrations !== "off");
  const byId = new Map(commands.map((c) => [c.id, c]));
  const glyph = (group: string | undefined) => {
    const name = marks && group ? GROUP_ORNAMENT[group] : undefined;
    return name ? <Mark name={name} /> : undefined;
  };
  return (
    <GlassSpotlight
      open={open}
      onOpenChange={onOpenChange}
      placeholder="Find a page, setting or command"
      items={commands
        .filter((c) => !c.disabled)
        .map((c) => ({ id: c.id, label: c.label, icon: c.icon, glyph: glyph(c.group), group: c.group, hint: c.shortcut, keywords: c.keywords ? [...c.keywords] : undefined }))}
      onSelect={(item) => byId.get(item.id)?.run()}
    />
  );
}
