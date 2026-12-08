// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The command palette as the kit's GlassSpotlight, for while window glass is
// on (docs/GLASS-PLAN.md, step 7): the same commands (useCommands in App.tsx),
// grouped as the palette groups them, on one pane of liquid glass. Compared
// in src/compare with today's palette (src/app/Palette.tsx), which already
// turns to glass with the window.

import { GlassSpotlight, type PaletteCommand } from "@nexis/design";

export function SpotlightPalette({ open, onOpenChange, commands }: { open: boolean; onOpenChange: (o: boolean) => void; commands: readonly PaletteCommand[] }) {
  const byId = new Map(commands.map((c) => [c.id, c]));
  return (
    <GlassSpotlight
      open={open}
      onOpenChange={onOpenChange}
      placeholder="Find a page, setting or command"
      items={commands
        .filter((c) => !c.disabled)
        .map((c) => ({ id: c.id, label: c.label, icon: c.icon, group: c.group, hint: c.shortcut, keywords: c.keywords ? [...c.keywords] : undefined }))}
      onSelect={(item) => byId.get(item.id)?.run()}
    />
  );
}
