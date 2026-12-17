# Design

BibleLM moves onto **@nexis/design** (tokens, themes, motion, chrome,
command palette) and adds a scriptorium layer on top: Bible typography,
illustrations ([ART.md](ART.md)) and two themes of its own. Epoch is the
family reference for how a finished app feels.

## Adopting @nexis/design

Read `nexis-suite/nexis-design/AGENTS.md`; its rules are binding here. The
ones that change the current code most:

- Replace `src/components/ui/*` (shadcn copy) with package components.
- Replace Hugeicons with `<Icon name>`; add missing names upstream.
- Providers once at the root (`LazyMotion`, `ThemeProvider storageKey="biblelm"`,
  `TooltipProvider`, `Toaster`).
- `CommandPalette` on Mod+Shift+P exposing every action (go to reference, new
  note, switch translation, toggle illustrations, start training).
- `SidebarNav` for navigation, `ViewEnter` on page switch, `CallChip` for a
  training run, `StatusBar` for facts (translation, verse count, device).
- Parallel translations use **dockview** (as Epoch does).
- No em dashes in any user-facing text.

## Themes

Two new themes registered with the Nexis theme engine:

| Theme | Mode | Background | Ink | Accent (`brand`) |
|---|---|---|---|---|
| **Vellum** | light | warm parchment, oklch(0.96 0.02 85) | iron-gall brown-black | rubric red, oklch(0.52 0.17 28) |
| **Nocturne** | dark | lamp-black, oklch(0.16 0.01 60) | bone, oklch(0.90 0.02 85) | gilt, oklch(0.78 0.13 80) |

Rubric red as the accent is historically right: medieval scribes "rubricated"
headings and initials in red. It also fits the one-accent rule: red marks the
current verse, the selected note and the primary action.

Optional: a faint paper texture (noise at 3% opacity) on Vellum only.

> **As built (Tenebrae):** a third scheme for the paintings, its own theme
> (`tenebrae` in `src/app/theme.ts`) rather than a third mode: Caravaggio's
> black ground `#0b0907`, lead-white text `#efe6d3`, and his vermilion
> `#d9603f` as the one accent. Vellum and Nocturne are unchanged. The title
> bar's button steps Vellum, Nocturne, Tenebrae (`useScheme` in
> `src/app/scheme.ts`); Settings and the command palette offer all three. In
> Tenebrae, Home opens on the day's painting instead of a Doré plate. Its light
> variant (gesso and umber) is reached only by forcing light while in it.

> **As built (Sub Rosa):** a fourth theme that is not a scheme: it comes
> and goes with the curiosities mode (docs/SUBROSA.md) and hides the scheme
> choice while on. Cold where the others are warm: green-black `#0a0c0a`,
> ash and bone `#d8d6c6`, brimstone `#cdbf45` as the one accent.

> **As built (palette and controls):** the command palette is the app's own
> (`src/app/Palette.tsx`, Mod+Shift+P or the title bar): every page, setting
> and Lab room, and nothing from Scripture, which stays in Search. It ranks
> with the design system's `rankCommands`. While it is empty the placeholder
> types out things to try; a dithered compass resolves as matches narrow; each
> group has its ornament; a settings command opens Settings on that row and
> flashes it. Search boxes and dropdowns share `src/app/controls.tsx`: a
> `SearchField` has no glow ring on focus, only a line of ink dots that drifts
> while you type, and a `Choice` (a Radix select) replaces the browser's
> dropdown. A page that switches between views uses numbered sections
> (`src/app/Sections.tsx`): a Roman numeral, a name, a line on what is there and
> a dithered ornament in place of an icon tab.

> **As built (Settings as a tree, 2.3):** Settings outgrew one long column,
> so it follows Nexis R4.2 (`SettingsPage`, `SettingsGroup`, `SettingRow`:
> left-aligned, hairline rows, controls in a 280px column) with one change:
> the flat `SidebarNav` becomes the shared Nexis `SettingsTree`, a contents page. Seven chapters
> carry Roman numerals in Garamond; a chapter's groups hang from a hairline
> spine under it. Two rails from Nexis's `useGlidingRail` glide: a soft
> highlight between chapters and a short accent mark down the spine to the
> group in view (a scroll spy follows the page). Moving to a chapter folds the
> others. "Find a setting" filters the tree to matching settings with their
> group beside them; Enter opens the first and flashes its row. The tree
> itself is `src/features/settings/sections.ts`, which also makes the
> palette's "Settings:" commands.

> **As built (Nexis 0.7):** Appearance groups Interface size and Glass under
> Layout. Auto scales to both window dimensions and keeps the reader's
> adjustment across screens. Fixed keeps the selected scale. Glass is the
> package's window glass (`GlassTintControl`, Nexis RULES R6.10, R6.17), off
> by default: on, the title bar, sidebar and status bar are glass over
> `<GlassBackdrop />`, and the package's buttons, switches, sliders, menus,
> popovers, tooltips, dialogs and sheets turn to liquid glass on their own.
> The page (`<main>`) stays on `bg-background` so text reads, and the reader's
> text, the verse panel's body, notebooks, the Lab's rooms and the library
> reader sit in `<GlassScope glass={false}>`. BibleLM's own glass (coverage,
> style, colour, opacity) migrated once in `src/store/study.ts`. Save battery
> drops the blur and the bend (`[data-liquid]`); high contrast and reduced
> transparency make glass solid. Settings rows stack their labels and
> controls as the pane narrows, and the corner plate gives back room to the
> controls.

> **As built (narrow windows):** the reader column is a container: below 36rem
> its toolbar folds Interlinear, Two columns and the chapter arrows into a
> More menu, and the translation name and "Parallel" drop to their icons;
> the verse panel is `clamp(18rem, 34vw, 25rem)` wide. So at the 900 px
> minimum window, with the panel open, nothing in the toolbar is covered.
> Below 900 px (only `pnpm dev` gets there) the sidebar folds to its icon
> rail without its art (`useNarrow` in App.tsx) and the title-bar search
> narrows.

> **As built (the Lab's lessons round):** open, the sidebar is a book's
> contents (`src/app/Contents.tsx`), not the kit's `SidebarNav`: four parts
> under rubric numerals, pages in Garamond with a gloss on hover, no icons,
> and the Lab and Settings as a row of tools after the parts (not pinned to
> the foot, so the ornament and vignette keep the room below). Folded it is
> the kit's icon rail, in the same order, as a contents list cannot fold.

> **As built (November polish):** when the verse panel floats, its top starts
> below the toolbar so translation and chapter controls remain reachable.
> The Gallery description is below the hero, on clear paper. Theme transition
> snapshots ignore pointer input so the live app receives the next click.

> **As built (more papers and glass by region, December 2026):** the three
> schemes became sixteen, eight themes each with a light and a dark side
> (`src/app/scheme.ts`; the new five pairs and Ash are built in
> `src/app/papers.ts` from a paper, an ink and one accent a side, and a test
> holds every one's ink, muted ink and accent to a readable contrast). Each
> keeps one accent, its own: gilt, rubric, vermilion, brimstone, red ink,
> ultramarine, copper green or sienna. The title bar's switch now turns a
> scheme to its other side instead of stepping through all of them.
> Window glass keeps the kit's five presets; Tinted takes a colour, and
> Frosted wears the kit's sandblasted texture. Effects (`src/app/glass.ts`)
> say place by place whether a place is glass and which effect it wears. The
> bars, sidebar and page get the kit's reeded, block and frosted textures
> from a fixed layer behind each (`GlassRegions.tsx`), never a filter on the
> part itself, so glass controls inside still see through; buttons, fields,
> menus and cards take a CSS version (styles.css, `data-fx-*`). The kit's
> tint slider is no longer shown. Your own backdrop picture is kept in
> localStorage at 1920 px (`src/lib/glassImage.ts`).

> **As built (holy-day flair, December 2026):** a deliberate exception to the
> one accent and to "art is never in the accent". On some two dozen days a
> year (`holyDayFor` in `src/lib/holidays.ts`: the great feasts of the Roman
> calendar and the Christian days most kept in America, from Saint Nicholas
> and Mardi Gras to All Hallows' Eve and Thanksgiving) `<html data-holiday>`
> swaps every scheme's accent for the day's own, light and dark (styles.css),
> and `HolyDayFlair` (`src/art/Flair.tsx`) lays one small drawing over the
> whole window that never catches the mouse: snow and holly at Christmas, a
> rayed star the night before, the Magi's star crossing the top at Epiphany,
> beads and confetti at Mardi Gras, an ash cross and a drained world on Ash
> Wednesday, palms on Palm Sunday, the world in grey on Good Friday (darkest
> from noon to three), a single vigil light on Holy Saturday night, sunrise
> and a lily at Easter, tongues of fire at Pentecost, bats under a moon on All
> Hallows' Eve, gold lights for All Saints, a row of votives for All Souls,
> falling leaves at Thanksgiving, gold coins for Saint Nicholas, the crown of
> twelve stars for the Immaculate Conception, rays and stars for Guadalupe.
> The holier day wins a clash (Ash Wednesday over Valentine's). Particles
> stand still under reduced motion and power saving, which also drops the
> grey filter. Settings, Appearance, Holiday decorations (and the palette) turn it off;
> under the rose only All Hallows' Eve shows. Developer, The day lists the
> year's holy days to jump to.

## Typography

> **As built (small heads and words on pictures, December 2026):** small
> headings are Garamond italic in sentence case (`.small-head` in
> `src/styles.css`, which also restyles the kit's `SectionLabel` and
> `SettingsGroup` overline); no tiny letter-spaced capitals. In the light
> schemes, words over a picture sit on a soft ground of paper (`.art-words`)
> and glass carrying words over a picture is thicker (`glass-card` captions,
> `.glass-over-art`); by night both are unchanged.

| Use | Face | Licence | Notes |
|---|---|---|---|
| Book titles, chapter numbers, drop caps, hero verse | **UnifrakturMaguntia** | OFL (Google Fonts) | True textura blackletter. Display only, 28 px and up. |
| Same, when readability matters more | **Grenze Gotisch** (variable) | OFL | Blackletter shapes, modern legibility; good at 18 to 24 px. |
| Verse text (reading view) | **EB Garamond** or **IM Fell English** | OFL | Fell types are real 17th-century English faces, period-matched to the KJV. |
| UI chrome | Inter (Nexis default) | OFL | From @nexis/design; follows the interface scale. |
| References, Strong's numbers, code | Geist Mono / JetBrains Mono | OFL | `tabular-nums`. Numbers in readouts are Inter with `tabular-nums`. |

**When blackletter is appropriate:** headings, the verse of the day, a verse
"plate" you export as an image, drop caps, and an opt-in "Gothic reading" mode.
**Not** for body text by default: full blackletter paragraphs are slow to read
and hurt study.

Reading view details:

- Verse numbers as superscripts in rubric red.
- Optional red-letter words of Christ (needs a translation with markup; the
  WEB on eBible.org has it).
- Two-column layout above 1100 px, like a printed Bible, with the plate in the
  gutter.
- Hanging punctuation, `text-wrap: pretty`, 62 to 72 characters per line.

## Study sheets on paper

**As built.** Letter and A4 use fixed physical dimensions, readable EB
Garamond, and margins around the content and bottom page number. A dithered
vine or fleuron and a cross or crucifix use black ink in every colour scheme
and have dedicated space away from the text. The vine or fleuron can sit at
the top left or below the content at the center. Scripture plates default to
the lower placement and use a double frame, centered heading, inline verse
numbers, named verse gaps, and a right-aligned page count. Continuation pages
retain the passage and edition in a compact header. Preview and print render
the same measured pages. The macOS print dialog starts at the paper size selected in
the editor. A verse or note that exceeds a page can continue on the next page
at the same type size.

## The BibleLM language (draft)

Nexis gives the components; this is what makes them BibleLM. One idea runs
through it: **an illustrated Bible printed in one ink, where the machine's
work shows only as how clearly things come into focus.**

### Materials

- **Paper and ink.** Vellum is paper with black-brown ink; Nocturne is the same
  page by lamplight. Pictures are one-bit dots in the ink colour, dithered live
  at their drawn size (`src/art/dither.ts`). Nothing is blurred, tinted or
  photographic; an edge breaks up into scattered dots (`fadeEdges`).
- **Rubric.** One accent, used as a scribe used red: references, the words of
  Christ, the one action that matters on a screen. Never on art.
- **Type.** Blackletter for big titles, book names and drop caps; Garamond for
  Scripture, figures a person reads (`91 hours`, `1,494 pages`) and captions;
  the sans for controls. Numbers worth feeling are set large in Garamond with a
  small italic unit, never in a stat tile.

### Confidence is clarity

The machine never speaks in numbers, timings or its own name. What it is sure
of is drawn as how far a picture has formed:

- **Sigils** (`src/art/Sigil.tsx`): small emblems drawn as vectors, shaded,
  then dithered like the plates. A reading's probability is how many of the
  sigil's dots are placed, filled in Bayer order so a half-formed sigil is
  evenly faint, not half drawn. The set: book (exact words), lamp (a theme),
  crook (a story or person), key (a question), scroll, dove, laurel, sword.
- **Lens plates**: on Search the plate beside the results resolves as far as the
  reading is sure (`level` on `<Dither>`).
- **Order, not scores.** Ranked lists move into the machine's order (FLIP,
  `src/lib/flip.ts`); a quiet row of dots is the most a score may show.

### Motion

Things arrive dot by dot (the Bayer reveal) and rearrange by sliding. Pictures
that rotate (the Lab's literary plates, every 30 s) resolve in rather than
cross-fade. Reduced motion shows the end state.

### Pictures by place

Home follows the church year with Doré's Bible; the Lab, the study of the
machine, takes its pictures from beside the Bible (Doré's Milton and
Coleridge, `scripts/art/literary.mjs`); each page has a corner plate and the
sidebar a vignette; empty states get an `ArtSpot`. A plate beside its own
passage is the one place art appears as a positive engraving, undithered.

**As built: pictures keep their proportions.** Sizes were first tuned on a 4K
screen, and on a laptop the same fixed heights sliced heroes to strips. Now
every hero band with a window (`width`) or a cleared left (`clearLeft`) keeps
at least `PLATE_SHOWN` of its picture's height in view, sizing its window from
the band's height and the picture's own aspect (container units, so it follows
a resize). Banners hold the picture from the band's middle rightward and centre
its point of light in the part that stays solid. Home's band keeps at least
`BAND_SHARE` of the page, both measured from the 4K design, and its plate
runs the band's full height under a liquid-glass search bar. The sidebar
vignette and the Atlas cartouche and compass size to the room they have.
No sizes are per screen.

### As built (reading and Gallery)

The reader and verse panel share the selected face and size. Crimson Pro
and Source Serif 4 are bundled for offline reading under the SIL Open Font
License. Their upstream sources are [Crimson Pro](https://github.com/Fonthausen/CrimsonPro)
and [Source Serif](https://github.com/adobe-fonts/source-serif).
Verse markers stay with the first word of each numbered verse in columns.
Corner plates stay still during scrolling and their maximum width takes
window height into account. Gallery shows a paged grid in Bible order and
lets readers narrow it by book, artist, or text. Fine-pointer hover uses a
brief scale transition. Reduced Motion and Save Battery keep the images still.

### As built (the printed page)

Chosen side by side on `/compare.html` (the printed Bible round), then set
in Read from `src/features/read/Printed.tsx`. Always on: a running head in
small capitals once the masthead has scrolled away; verse numbers in the
reading face's old-style italic, the text justified and hyphenated (the
`printed` class); a folio (book and chapter in roman) at the foot with the
next chapter's first word as its catchword, which turns the page; a chapter
with no plate or painting opens with a framed initial, the rubric letter in a
ruled square over the book's mark at 20%; and a new chapter is inked in, dots
of paper thinning from the top over 0.65 s (none under Reduced Motion or Save
Battery). The Library's traditions are plaques, each its cross over its name,
that take you to its shelf (`TRADITION_CROSS` in `LibraryView.tsx`).

Three are choices in Settings, Reading, The printed page, each previewed in
both its looks: the cross references in a column between the two of text
(on by default: two a verse with at least 8 votes, level with their verse,
pushed under any picture across the middle, none past the foot of the text);
a book's ending (the cross and Finis by default, or its last three verses
narrowing to a point over "The end of" the book); and your notes, beside
their verses in the margin (by default, where the window has room for two
9rem margins) or gathered at the foot of the chapter, each marked by a letter.

### Still to decide

- A sigil for each verse kind (narrative, law, praise, lament, prophecy,
  teaching, prayer, list), so the verse panel's reading can be an emblem too.
- Whether ornaments (laurel borders, rules, fleurons) should come from scanned
  public-domain printers' ornaments rather than drawn vectors.
- A display face to pair with the blackletter for mid-size headings.

> **As built (seeking, December 2026):** a search box answers typing in dots
> (`src/app/Seek.tsx`): a faint dithered haze rises behind the text from the
> left as you type, in every search box, the command palette and Home's
> search; small boxes send a dotted ripple from the caret with each letter.
> The dots are in the scheme's accent: they are live response to typing, like
> the `CrossLoader`, not art, so the rule that keeps dithered art out of the
> accent does not apply. Chosen from four on the compare page.
