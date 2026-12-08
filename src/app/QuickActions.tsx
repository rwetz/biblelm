// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The right-click menu: the kit's ContextMenu, so it turns to liquid glass on
// its own while window glass is on (Nexis R6.17). Over a verse in the reader
// (verses are picked, not selected as text) it copies the verse with its
// reference or opens it in the verse panel; over selected text, where text
// can be selected, it copies it, reads it when it is a reference, or searches
// for it; then
// back and forward, the command palette, the scheme and the glass. A field
// you type in keeps the webview's own menu (cut, paste, spelling).

import { useState, type ReactNode } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  fmtShortcut,
  GLASS_CHROMES,
  Icon,
  MOD_KEY,
  SHIFT_KEY,
  useTheme,
  type GlassChrome,
} from "@nexis/design";
import { formatRef, parseRef, type Ref } from "@/lib/canon";
import { useStudy } from "@/store/study";
import { nextScheme, useScheme } from "./scheme";
import { SCHEMES } from "./theme";

const EDITABLE = "input, textarea, select, [contenteditable=''], [contenteditable='true']";
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const clip = (s: string, n = 28) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function QuickActions({
  children,
  history,
  openPalette,
}: {
  /** The shell; its root becomes the menu's trigger. */
  children: ReactNode;
  history: { back: () => void; forward: () => void };
  openPalette: () => void;
}) {
  const [text, setText] = useState("");
  const [verse, setVerse] = useState<{ ref: Ref; text: string }>();
  const { read, searchFor, pick, page, location } = useStudy();
  const { glassChrome, setGlassChrome } = useTheme();
  const [scheme, setScheme] = useScheme();
  const next = nextScheme(scheme);
  const ref = text ? parseRef(text) : undefined;

  return (
    <ContextMenu modal={false}>
      <ContextMenuTrigger
        asChild
        // A field keeps the webview's menu: stopped on the way down, Radix never
        // sees the event, and the default (not prevented) still opens.
        onContextMenuCapture={(e) => {
          const target = e.target as Element;
          if (target.closest?.(EDITABLE)) { e.stopPropagation(); return; }
          setText(window.getSelection()?.toString().trim().replace(/\s+/g, " ") ?? "");
          const v = page === "read" ? target.closest?.<HTMLElement>("main [data-v]") : null;
          setVerse(v ? { ref: { ...location, verse: Number(v.dataset.v) }, text: v.innerText.replace(/^\s*\d+\s*/, "").replace(/\s+/g, " ").trim() } : undefined);
        }}
      >
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent className="min-w-56">
        {verse && (
          <>
            <ContextMenuItem onSelect={() => void navigator.clipboard?.writeText(`${verse.text} (${formatRef(verse.ref)})`)}>
              <Icon name="copy" />Copy {formatRef(verse.ref)}
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => pick(verse.ref, { ctrl: false, shift: false })}>
              <Icon name="info" />Open in the verse panel
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}
        {text && !verse && (
          <>
            <ContextMenuItem onSelect={() => void navigator.clipboard?.writeText(text)}>
              <Icon name="copy" />Copy<ContextMenuShortcut>{fmtShortcut(MOD_KEY, "C")}</ContextMenuShortcut>
            </ContextMenuItem>
            {ref && (
              <ContextMenuItem onSelect={() => read(ref)}>
                <Icon name="document" />Read {formatRef(ref)}
              </ContextMenuItem>
            )}
            <ContextMenuItem onSelect={() => searchFor(text)}>
              <Icon name="search" />Search for “{clip(text)}”
            </ContextMenuItem>
            <ContextMenuSeparator />
          </>
        )}
        <ContextMenuItem onSelect={history.back}>
          <Icon name="chevron-left" />Back<ContextMenuShortcut>{fmtShortcut(MOD_KEY, "[")}</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={history.forward}>
          <Icon name="chevron-right" />Forward<ContextMenuShortcut>{fmtShortcut(MOD_KEY, "]")}</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={openPalette}>
          <Icon name="command" />Find a page or command<ContextMenuShortcut>{fmtShortcut(MOD_KEY, SHIFT_KEY, "P")}</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => setScheme(next)}>
          <Icon name={scheme === "vellum" ? "theme-dark" : scheme === "nocturne" ? "contrast" : "theme-light"} />
          Switch to {SCHEMES.find((s) => s.id === next)!.label}
        </ContextMenuItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger className="gap-2"><Icon name="layers" />Glass</ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuRadioGroup value={glassChrome} onValueChange={(v) => setGlassChrome(v as GlassChrome)}>
              {GLASS_CHROMES.map((id) => <ContextMenuRadioItem key={id} value={id}>{cap(id)}</ContextMenuRadioItem>)}
            </ContextMenuRadioGroup>
          </ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  );
}
