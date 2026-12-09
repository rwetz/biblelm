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

import { GlassSpotlight, type PaletteCommand } from "@nexis/design";
import { Ornament } from "@/art/Art";
import { ORNAMENTS } from "@/art/ornaments";
import { GROUP_ORNAMENT } from "@/app/Palette";
import { useStudy } from "@/store/study";

export function SpotlightPalette({ open, onOpenChange, commands }: { open: boolean; onOpenChange: (o: boolean) => void; commands: readonly PaletteCommand[] }) {
  const marks = useStudy((s) => s.ornaments && s.illustrations !== "off");
  const byId = new Map(commands.map((c) => [c.id, c]));
  const glyph = (group: string | undefined) => {
    const name = marks && group ? GROUP_ORNAMENT[group] : undefined;
    if (!name) return undefined;
    // Fit the 16px square: upright marks by height, a wide one (the fleuron) by width.
    const wide = ORNAMENTS[name].w > ORNAMENTS[name].h;
    return <Ornament name={name} reveal={false} className={wide ? "w-4" : "h-4"} />;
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
