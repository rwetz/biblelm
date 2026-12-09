# Glass in BibleLM: the plan

Glass is meant to add to the Scriptorium, not replace it. The dither, the
dithered marks and icons, the engravings and the paintings stay as they are;
glass is what floats over them. Written 2026-12-08, after the Glass setting
review. We take it one piece at a time; tick each as it lands.

## Where it stands

- BibleLM imports no named glass component. It has `GlassBackdrop` (the
  painting of the day behind the window), `GlassTintControl` (Settings,
  Appearance), and `GlassScope glass={false}` seven times, each to keep long
  text still: the reading column, the verse panel, notebooks, the Lab's logs,
  the Cabinet's pages.
- Everything else that turns to glass does so through the kit's automatic swap
  under window glass (Nexis R6.17): `Button`, `Switch`, `Checkbox`, `Slider`,
  menus, popovers, tooltips, dialogs. A `Choice` (a select) only frosts.
- Nexis's rule (docs/GLASS.md in the kit): glass is for what floats over
  imagery; plain chrome and dense text stay ordinary. BibleLM has more
  imagery than most apps (heroes, plates, paintings, the map), so most glass
  components have a real place here.

## Every component, and where it goes

Yes means it goes in. No has a reason. Auto means the kit's swap covers it and
nothing is to be done in BibleLM.

| Component | In BibleLM | Where, or why not |
|---|---|---|
| `GlassDock` | Yes | **The Lab's rooms** (Front page, Training, Model, Lessons): a dock on the plate instead of the list in the right margin, each room an ornament mark that swells toward the pointer. A vertical variant along the margin while working in a room. |
| `GlassSidebar` | Yes | **Look** (the full-window painting viewer): the title, artist, credit and passage float over the picture instead of sitting on a solid band. |
| `GlassToolbar` | Yes | **Look**: previous, next, open the passage, close, in one capsule over the painting. **Atlas**: the map's tools over the map. |
| `GlassButton` | Yes | Actions over art: Daily's "look at the painting", the Read frontispiece's open, the Home hero's credit. Brand variant stays the accent. |
| `GlassPageControl` | Yes | **Look** and the **Gallery**: where you are in the set, as dots under the picture. |
| `GlassField` | Yes | **Home**: the search box over the Doré hero. |
| `GlassChip` | Yes | **Home**: the four ways to search under the field (exact words, a theme, a story or person, a question). |
| `GlassSpotlight` | Yes | **The command palette**, while window glass is on. It is search over everything, which is what the palette is. |
| `GlassBreadcrumb` | Yes | **Read**: book, then chapter, over the frontispiece painting. |
| `GlassSegmented` | Yes | **Atlas**: the map's modes over the map. **Look**: engraving or painting, where a passage has both. |
| `GlassCard` + `GlassBadge` | Yes | **Gallery**: each painting with its title on glass, the artist as a badge. |
| `GlassProgress` | Yes | **The Lab front page**: a training run in progress shows over the plate. |
| `GlassStepper` | Yes | **Read**: text size in the reading toolbar (already glass). |
| `GlassHud` | Yes | **Read**: the text size as it changes. |
| `GlassAccordion` | Maybe | **Daily**: the Office's parts over the day's painting. Decide when we get there: long readings over art may want a solid pane instead. |
| `GlassSheetContent` | Maybe | **The verse panel** as a glass sheet from the side, its body ordinary (the kit already keeps a sheet's body still). Only if it reads better than today's panel. |
| `GlassNotification` | Later | BibleLM shows no notices yet. When it does (a run finished, an export saved), they are these. |
| `GlassBlock` | Yes | Decoration, one per screen, never under text. Leaded glass is the Scriptorium's own window: the **Lab front page** or **Sub Rosa's cabinet**. As built: the cabinet, standing in its hero's picture beside the title (on the Lab it floated in the sky of a battle painting). |
| `ReededGlass`, `FrostedGlass` | Through the setting | Chosen as the glass texture in Settings (Nexis work below), not placed by hand. |
| `GlassCheckbox`, `GlassRadioGroup`, `GlassSlider`, `GlassSwitch` | Auto | The ordinary ones turn to these under window glass. BibleLM has no radio group. |
| `GlassDialog`, `GlassPopover`, tooltips, `GlassDropdownMenu`, the context menu | Auto | Same swap. The right-click quick actions are the kit's context menu and become `GlassContextMenu`'s look. |
| `GlassSpinner` | No | The `CrossLoader` is BibleLM's loader (its art rules: live progress, the one place the accent animates). |
| `GlassTabBar` | No | A phone pattern; BibleLM is a desktop app with a sidebar. Revisit for a narrow window. |
| `GlassActionSheet` | No | A phone pattern too; on desktop the right-click menu does this job. |
| `GlassNowPlaying`, `GlassKnob` | No | Nothing plays, and nothing is a dial. |

## Nexis design (the kit's side)

Found here, fixed in nexis-design, then pulled into BibleLM. Logged in
nexis-design `docs/APP-FINDINGS.md` (BibleLM findings 1, 7, 8).

1. **The Glass setting is presets, not presets plus a slider.** Off, Clear,
   Regular, Frosted, Tinted, and **Custom**, which alone has the slider (how
   opaque every glass surface is). A preset means the slider is not needed.
2. **Tinted has a colour.** Follow the theme (the default: gilt on Nocturne,
   rubric on Vellum), or a colour you pick (the kit's `ColorPicker`).
3. **Texture.** None, Frosted, Reeded or Glass block, and **where it goes**:
   the window chrome, sidebars and docks, menus and popovers, dialogs and
   sheets, cards. The kit's rule is that textured glass never sits directly
   under text (reeded ribs break letters), so a textured surface keeps its
   labels on a smooth inner pane, or the texture runs only on its frame. That
   is a design question to settle in the kit before building it.
4. **Off-palette colours.** The backdrop mesh and the setting's swatch use the
   terminal hues; both should come from the theme (findings 1 and 7).
5. **A public glass-level token** for app panes that follow the level
   (finding 8).
6. **A coverage table, every time.** When an app turns glass on, it carries a
   table like the one above: each glass component, where it goes, or why not.
   Add the rule and a template of the table to the kit's AGENTS.md.

## Comparative versioning

Each step from 2 on is built twice before it goes into its page: two real
versions side by side, one marked as preferred, on one page
(`pnpm dev`, then **/compare.html**; `src/compare`, never built into the
app). The versions are the components in `src/glass`, so the one chosen goes
in as it is. The tactic is the user's, named 2026-12-08, and is to become a
nexis-design practice (to be discussed further).

| # | Component | A | B | Preferred | Chosen |
|---|---|---|---|---|---|
| 1 | Look | `LookCapsule` | `LookEdges` | A | A |
| 2 | Home search | `SearchField` | `SearchPane` | A | A |
| 3 | Gallery tiles | `GalleryCard` | `GalleryPlain` | A | A |
| 4 | Gallery pages | `GalleryDots` | `GalleryPager` | B | B |
| 5 | Where you are (Read) | `ReadCrumbs` | `ReadPill` | A | A |
| 6 | Text size (Read) | `SizeStepper` | `SizeSlider` | A | A |
| 7 | Atlas tools | `AtlasFloat` | `AtlasShelf` | B | B |
| 8 | The palette | `SpotlightPalette` | today's `Palette` | B (keep today's) | **A** |
| 9 | A run in progress | `RunCard` | `RunPill` | B | B |
| 10 | Textured glass | `LeadedWindow` | `ReededWindow` | A | A |
| 11 | The Office | `OfficeAccordion` | `OfficeList` | B | B |

Chosen 2026-12-08: the preferred version throughout, except the palette,
where the user chose the Spotlight. All are in their pages (Order, 2 to 7).
The versions not chosen stay in `src/glass` for the comparison page.

## Order

One at a time, each checked in the app before the next:

1. [x] The Lab's rooms as a `GlassDock`. As built: `RoomDock` (src/app/RoomDock.tsx), the kit's dock in BibleLM's hand, because `GlassDock` takes stock icons only, has no current item and lies flat only (APP-FINDINGS BibleLM 9). It stands upright in the right margin (on the front page and in the working rooms), lying flat only on a narrow window; the open room's mark is lit (not its tile, not a dot), and the dock's corners are concentric with the tiles'.
2. [x] Look: `GlassToolbar`, `GlassSidebar`, `GlassPageControl`. As built: `LookCapsule`, the caption on a glass pane at the picture's foot and one glass toolbar (previous, open the passage, next, close) under the place in the set, dots up to a dozen and "5 of 36" past it. The passage keeps its own column beside the picture (not a `GlassSidebar`: it is reading, and stays solid); its old header is gone.
3. [x] Home: `GlassField` and `GlassChip` over the hero. As built: `SearchField`, held by the page; the four readings show as glass chips only while Jev is on, and the translation and "Continue" are chips after them.
4. [x] Gallery: `GlassCard`, `GlassBadge`, `GlassPageControl`. As built: `GalleryCard` for paintings and engravings alike (a print tinted as an engraving is), the whole picture opening Look; the pages as `GalleryPager` ("Page 1 of 3"), not dots.
5. [x] Read: `GlassBreadcrumb` over the frontispiece, `GlassStepper` and `GlassHud` for text size. As built: `ReadCrumbs` over a chapter's painting, a crumb opening the toolbar's own picker (the pickers can now be opened from outside); `SizeStepper` in the toolbar on a wide reader; `SizeHud` over the text, shown for any change (stepper, palette, keys), set apart from the stepper because a glass toolbar's backdrop filter would hold a fixed HUD inside it.
6. [x] Atlas: `GlassToolbar` and `GlassSegmented` over the map. As built: `AtlasShelf`, the finder and the book menu (a glass dropdown) on one shelf in the map's corner. No segmented control: the map has nothing to switch.
7. [x] The palette as `GlassSpotlight` under glass; `GlassProgress` on the Lab plate; one `GlassBlock`. As built: `SpotlightPalette` while window glass is on, BibleLM's own palette otherwise; `RunPill` at the head of the Lab's plate while a run is going (the pass, a bar, nothing more); `LeadedWindow` set in the plate's upper left, through `DitherHero`'s new `inPlate` slot so it sits on the picture wherever the picture is. Also the Office as `OfficeList` on glass over Daily's painting (the "maybe" row), the day's name above it and the lectionary's source under it.
8. [ ] Nexis: the Glass setting (presets, Custom, tint colour, texture and where), tokens, the coverage rule. Then BibleLM takes the new setting.
