# Changelog

All notable changes to BibleLM. Format based on
[Keep a Changelog](https://keepachangelog.com/); this project follows
[Semantic Versioning](https://semver.org/).

## Unreleased

## [2.6.0] — 2026-12-27

### Added

- **BibleLM follows the look Nexis Hub shares.** With look sharing on in Hub, it starts in the same light or dark mode, contrast and interface size. The reader's own theme and glass stay as they are.
- A reading plan, The Catholic Bible in a year: all 73 books, with the longer Esther and Daniel read once.

### Changed

- A new reader opens the Catholic canon, 73 books, in the World English Bible (before: the 66 books in the King James). Settings you already have are kept: to change over, turn on the Deuterocanon in Settings, Canon, and choose a translation in Read.
- The deuterocanon stands in its Catholic places in the book picker and when turning chapters: Tobit and Judith after Nehemiah, Maccabees after Esther, Wisdom and Sirach after the Song, Baruch after Lamentations.

### Fixed

- With the deuterocanon on, the World English Bible lists, finds and counts Esther and Daniel once, in the longer form, called simply Esther and Daniel; with it off, in the shorter. Art, cross references, word study, and notes and highlights already saved on either form show on both.
- Susanna, Bel and the Dragon and the Prayer of Azariah open, by name or from a search by meaning, in translations that print them inside Daniel.

## [2.5.1] — 2026-12-23

### Added

- Holy-day flair (`src/art/Flair.tsx`, `src/lib/holidays.ts`). On the great feasts and the best-loved Christian days the whole app takes the day's colour and one small drawing of its own: snow and holly at Christmas, a rayed star on Christmas Eve, the Magi's star crossing the sky at Epiphany, gold coins for Saint Nicholas, the crown of twelve stars for the Immaculate Conception, rays and stars for Our Lady of Guadalupe, hearts for Saint Valentine, beads and confetti at Mardi Gras, an ash cross on Ash Wednesday, shamrocks for Saint Patrick, palms on Palm Sunday, candlelight on Holy Thursday, the world gone grey on Good Friday (darkest from noon to three), a vigil light on Holy Saturday night, sunrise and a lily at Easter, tongues of fire at Pentecost, bats under a moon on All Hallows' Eve, gold lights for All Saints, votives for All Souls, falling leaves at Thanksgiving, and more. The status bar names the day. Settings, Appearance, Holiday decorations turns it off; it holds still when your system asks for less motion or the battery is saved; Developer, The day jumps to any of them.
- The Catholic church year (`src/lib/liturgy.ts`). The status bar, Daily and Home now follow the Roman calendar as kept in the United States: Advent, Christmas Time, Lent, the Triduum, Easter Time and Ordinary Time, every Sunday and weekday by name, and the solemnities and feasts (Christmas, Mary Mother of God, Epiphany, the Baptism, Ash Wednesday, Holy Week, Easter, the Ascension, Pentecost, All Saints, All Souls, the Immaculate Conception, Our Lady of Guadalupe and the rest), moved when the calendar moves them, with the holy days of obligation marked. Daily opens on the day: its season, colour and Sunday cycle, in Advent an engraved wreath lit one candle a week (Gaudete's rose) with the days left to Christmas, from 17 to 23 December the O Antiphon with the verses it is woven from, and on the major days the Mass readings, each opening the reader. Feasts have their own Doré plate on Home (eleven more heroes: the Magi, the Baptism, the Last Supper, the Crucifixion and others) and their own painting on Daily. In Advent the verse of the day is a promise of his coming, from Christmas to the Baptism his birth, in Lent and Holy Week his passion and death, and in Easter Time his rising. The Daily Office from the Book of Common Prayer stays as it was.
- The landing site in `site/` (`pnpm site:dev`, `pnpm site:build`): Nocturne by default with Vellum a click away, Doré's Creation of Light dithered live across the opening, twelve plain-words questions typed in turn, each held about half a minute, answered only with the verses the app finds for them, beside the app's woven star turning in 3D as dots, one ribbon over and under with solid edges like the icon, the reader and its verse panel in whichever theme you read by, the figures in a band of the other theme's colours beside a dithered statue of the Virgin and Child, the art (Doré's engravings in ink dots, his Paradise Lost plates, and Caravaggio in coloured dots) as slices that open into the picture itself, which comes through its dots as the slice widens, the app icon as the mark, a dithered scrollbar, and a still of St. Vigilia, a fictional cathedral, marked in progress until its walkthrough is ready. It deploys to GitHub Pages at biblelm.ryanwetzstein.com (`.github/workflows/site.yml`). `scripts/site-shots.mjs` retakes its screenshots from the running app. See [site/README.md](site/README.md).
- Licences in Settings, Credits: the full notices for the texts, data, pictures, model and typefaces ([THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)), and every JavaScript library's licence text, which `pnpm build` writes into the build (`scripts/notices.mjs`), so each installer carries what MIT, OFL and the Creative Commons licences require. The licence policy now records the Strong's dictionaries as the one CC BY-SA file, kept separate under that licence.
- Read is set as a printed Bible, chosen side by side on `/compare.html`: a running head in small capitals once the title has scrolled away, verse numbers in the reading face's old-style italic, justified and hyphenated text, a folio at the foot of every chapter with the next chapter's first word as its catchword (click it to turn the page), a framed initial for chapters with no picture, and each new chapter inked in from dots of paper.
- The cross references in a column between the two columns of text, two a verse, each level with its verse, as a reference Bible prints them. On by default; Settings, The printed page turns it off.
- A book's ending: the book's cross and Finis, or its last verses narrowing to a point over "The end of" the book. Chosen in Settings, The printed page.
- Your notes beside their verses in the margin, after a small pointing hand, or gathered at the foot of the chapter, each marked by a letter. Chosen in Settings, The printed page; the margin falls back to the foot when the window is too narrow for it.
- Settings, The printed page shows each of its three choices in both looks, in small, with your translation and face.
- The Library opens on its eight traditions as plaques, each its cross over its name, that take you to its shelf.
- The machine, everywhere, chosen side by side on `/compare.html`. Every drawing is search's own embeddings; nearness is drawn as clarity, never printed:
  - Three new Lab rooms, three.js loaded only when shown and dithered as the art is. The space of meaning: all 31,102 verses of the 66 books as a turning cloud, book names where their verses gather, a search lighting what it finds with lines from where your words land, any point clicked to read it and walk to its nearest, and a part of the Bible to light. The web of Scripture: the 1,189 chapters in a ring, the 1,800 strongest cross references arching over it; point at a book to light its references and see the books it is read with most. How a sentence becomes a place: your words cut into word pieces, read into 384 numbers, placed among the verses and their nearest found, and a bench for two sentences, how alike they are and the verses that walk from one to the other.
  - The Lab opens, as before, on its engraving turning every half minute, filling the window; under it a card for each room, each a small drawing of its own data, the space of meaning turning in its own.
  - Daily: under the Office, the verse of the day among the verses nearest it in meaning, as a turning constellation, each a way into the reader.
  - Search: over the results by meaning, the whole Bible as one band, darker where the verses found gather.
  - The verse panel: Near in meaning, six verses in full, each fainter than the one before.
  - Read: a red pilcrow where a chapter's subject turns most sharply, about one in twelve verses. Off by default; Settings, Reading, or the palette.
  - Daily: stepping stones from the first lesson to the Gospel, verse by verse, each near in meaning to the last.
  - Notebooks: what a notebook keeps returning to, its noted verses in two or three themes, each named by the topic its verses share.
  - The palette: Verses like this, under the commands, once what you type reads as a phrase.
  - Settings, Machine help: twelve engraved tablets at the head of the chapter, and under Search by meaning a lattice of the reader's layers, a pulse climbing it while it wakes.

### Changed

- Quicker to answer: a page opens at once the first time too, instead of after about a third of a second; search by meaning readies its model when Search opens rather than at the first search; and "Count in every translation" no longer builds an index first (about four seconds on first use).
- The sidebar reads as a book's contents, chosen side by side on `/compare.html`: four parts under rubric numerals (The Word, The day, Study, Shelves), each page in Garamond with a gloss on hover; the Lab and Settings stand apart in a row after them. Folded, it is the icon rail, in the same order.
- The Bible codes room opens already searched: Genesis and Moby-Dick as two facing pages, each with its word standing in a column of letters and its count against chance as two bars. Pick a word from seven or type one; a slider sets how far apart its letters may be.
- The Zipf's law room sets the thirty commonest words as large as they are used, with a box to find any word's place on the line and Moby-Dick's line beside Scripture's. The data builder now counts Moby-Dick's words (`moby-dick-words.json`).
- Home is its plate again, filling the window; the verse of the day among its kin moved to Daily.
- A search box with nothing typed in it draws no dots.
- Heavy chapters, chosen side by side on John 1: the book's title is a masthead at the top left, larger, beside the evangelist's dithered mark; a chapter's lead picture (its painting, else its first plate) is set in the text, in the middle of two columns with the text round it where there is room, else after its verse, and its other pictures follow their verses; paintings dissolve on all four sides; a Gospel's portrait closes its first chapter at the bottom right, its last verses wrapping round it; the two columns round a centred picture are balanced by measured height.
- Two columns are the default, and are turned on once for settings saved before; the button is drawn as a page in two columns of text rather than a sidebar.
- Home's search box keeps its typing haze inside its rounded ends.

### Fixed

- Search by meaning works with no internet. Its runtime was being fetched from a public CDN; it now ships with the app.
- The sidebar's pages are named by the page alone ("Home", not "Home the day's plate"), with the gloss read as its description, so screen readers and the visual tests find them again.
- Read: with the verse panel open in a small window, the text now drops to one column beside the panel instead of running under it, and the references between the columns step aside until there are two columns again. The toolbar no longer runs under the panel: text size folds into More reading options when room is short.
- Library: the shelves stay inside their column, clear of the corner plate, and the kit's scrolling filter lists keep room for their bar beside the counts.
- Topics, Map: each book is named once, where most of it gathers, and never cut by the edge.
- Atlas: the Terra Sancta cartouche sits out in the Great Sea under the finder, the scale bar clear of the sources line, and zoom buttons stand at the map's corner; the map opens closer on the Holy Land.
- The palette and search read a space between chapter and verse ("jn 3 16").

### Changed (from a sweep of every page)

- Lists drawn by nearness (Home, the verse panel, the Lab) fade far less, so the last is still easy to read; the verse panel's Near in meaning leaves out the chapter you are in and verses that say nearly what one already shown says, and so does Home.
- Home: the verse of the day runs on to the end of its sentence (Romans 8:38 to 39), and more of its neighbours are named in the drawing.
- Daily: each stepping stone follows on from the one before, and the band behind the title is never the painting to look at today.
- Search: a division of the Bible clicked on the band keeps the results to it; the words of Christ stay in ink in results; plainer words for what finds them.
- Topics: the index files names past a leading article ("A Healthy Marriage" under H), mends OpenBible's missing apostrophe ("A Man's Character"), and before a topic is chosen offers the themes many begin with. The Topics and Gallery banners crop wider.
- Gallery: one wall that grows as you scroll instead of pages of twelve, with titles over two lines.
- Verse panel: the word study gives one chip a word of the original, with the English words it is rendered by, and none for small words alone.
- Notebooks: the empty page tells a notebook from a study sheet to print. Settings: edition hashes only in developer mode; the pilcrow's colour said rightly. Lab: the rooms in the dock in the order of the cards.

## [2.5.0] — 2026-12-13

### Added

- Fourteen crosses and crucifixes among the ornaments, drawn here (`src/art/crosses.ts`): Calvary, Celtic, Jerusalem, patriarchal, Orthodox, Maltese, flory, formée, crosslet, the tau with the brazen serpent, the labarum, an Orthodox crucifix, a crucifix on Golgotha, and a fleuron with a cross. The reader's mark beside the title and in the sidebar is now each book's own cross, taking turns through the canon; every other break between sections carries the small cross; the palette's Canon and Scripture groups, the timeline's eras and the end of a study wear them too. Each is drawn in two inks, carved and engraved, side by side on `/compare.html`.
- Visual-regression pictures in CI: Home, Read and Settings in Vellum and Nocturne on a fixed day, compared with Playwright against Linux pictures in `tests/visual` (`pnpm test:visual`; locally in the installed Edge). Missing pictures are taken on main and committed back; a difference uploads the report.
- Glass setups by name (Settings, Glass): the preset, every place's effect, the tint, the rib size and what the glass is over, under one name. Three come with the app (Quiet reading, Chapel window, Vestry); save your own and return to any from the palette.
- The Library's works are set like printed books: a running head in small capitals once the title has gone by, section titles in blackletter, a rubricated drop cap on the first paragraph of prose (never on a line of proofs), the catechisms' question numbers rubricated, old-style figures, and prose justified and hyphenated.
- The confessions side by side: with two or more installed, pick one of 21 topics of faith (justification, baptism, the Lord's Supper...) and each confession's article on it stands in its own column: Augsburg, Belgic, Heidelberg, the Thirty-nine Articles, Second Helvetic, Westminster, the 1689 and Baltimore. From the Library page or the palette.
- The Library's search box also finds words in the text of your installed works, grouped by work; a passage opens with its paragraph picked. The palette has "Library: find words in your works".
- Scripture cited in the Library's works is live: hover a reference to read the verse in your translation, click it to open it in Read. The verse panel lists, under In the Library, the installed works that cite the verse, each opening the work at that place.

- Thirteen more schemes, sixteen in all, each a paper by day and its ink by night: Bone and Lamplit (Nocturne by day, Vellum by night), Gesso (Tenebrae by day), Ash and Smoke (Sub Rosa's colours, outside the cabinet), Newsprint and Graphite, Linen and Lapis, Celadon and Verdigris, Kraft and Umber. Settings shows each as a small window in its own colours, by day above by night. The title bar's switch turns a scheme to its other side.
- Effects, in Settings: place by place (the top and bottom bars, the sidebar, the page, buttons, search fields, menus and popovers, cards and panels), glass on or off, and an effect: as the preset, none, frosted, reeded or glass block. The bars, sidebar and page wear the real textured glass; the smaller places a lighter version of each. Settings previews it all in a small window over a cross.
- Tinted glass takes a colour: eight suggestions or any colour from a picker. Frosted glass is now sandblasted (the textured frost), not only more opaque.
- Behind the glass: the day's painting, soft light, colour, or a picture of your own, kept on this computer.
- Developer mode does more: a pretend date that the church year, Daily, the verse of the day, the omen and the front room all follow; any of the 72 spirits as the spirit of the day, with its seal turning; every painting as it is drawn; a dither bench showing the chosen plate under all four dithers at any dot size; box outlines on every page; and the stored state, with ways to show the welcome again, forget the quiz answers, copy the preferences or reset them (notes are never touched). Palette commands step the day and the spirit and toggle the outlines.
- Sub Rosa opens on a front room: a bento of the day's pieces, one from each shelf. The day's spirit has the largest tile, its seal turning slowly as a dithered engraving (the app's one 3D piece, three.js, loaded only there); beside it a sign, a number worked out, a quiz question you answer in place, a dossier, the library and the other shelves. "The cabinet's front room" in the palette opens it.
- Book illustrations by William Hole, Harold Copping, Robert Leinweber, W. H. Margetson and R. Payton Reid open 58 chapters that had no picture, among them Exodus 3, 1 Kings 10, Matthew 3, John 13 and Acts 16. They join the Gallery and the round of daily pictures.
- The Library: catechisms, confessions and theology to read beside the Bible, browsed by tradition, installed and read on a new Library page. Each card opens with a few lines of the work itself (the Shorter Catechism's first question, the opening of Calvin's Institutes), readable before installing. Eight public-domain works to begin: the Summa Theologica (English Dominicans, 1920) and the Baltimore Catechism for Catholics; the Book of Concord's Augsburg Confession, Apology, Smalcald Articles and Large Catechism (Triglot, 1921) for Lutherans; the Westminster Standards, the Three Forms of Unity and Calvin's Institutes (Beveridge, 1845) for the Reformed; the Thirty-nine Articles and Philaret's Longer Catechism for Anglicans and the Orthodox. Each card gives its tradition, date, translator, size and licence, with Install and Remove; large works load a part at a time. The palette can install, read and remove each one. The Catechism of the Catholic Church is still under copyright, so it is not offered.
- The Library is built from the catalogue components of the design kit: a shelf per tradition, each work a product card whose picture is a page of its text set in Garamond, an "Installed" badge, its size as the price, and a filter panel (tradition, on your shelf, century written) with a search, active filters and counts. A card opens a details sheet with the whole preview, its edition, sources and licence.
- The Library's reader has Read's study tools: pick a paragraph (shift-click for a run) to highlight it, copy it with its place, or write a note into a notebook; bookmark a section; find words across the whole work; change the text size and reading face. Notes, highlights and bookmarks keep the paragraph's opening words, so they find their place again if a rebuild moves it. Notebooks lists them under "In the Library", each a link back to its passage, and exports them as `Library.md`. Every tool is in the palette. The notes file moves to version 4 (`workNotes`, `workMarks`); older files migrate with nothing dropped.
- The Library grows to sixteen works on eight shelves. New: the early Church (Lightfoot's Apostolic Fathers with the Didache, Augustine's Confessions in Pusey's translation, the Rule of St Benedict), the Roman Catechism (Donovan, 1829), the Imitation of Christ (Benham), the Second Helvetic Confession (Schaff), the 1689 London Baptist Confession, and Wesley's 141 sermons. The Book of Concord gains the Small Catechism and the Treatise on the Power and Primacy of the Pope, and the Summa its Supplement (99 questions and two appendices). Not offered, for want of a clean public-domain English text: the Formula of Concord, the Confession of Dositheus, the Philokalia, Schleitheim, the Racovian Catechism, the Savoy Declaration and the 1928 Prayer Book.

### Changed

- Saving the battery, reeded and block glass keep their pattern, drawn flat with no bend or blur, instead of vanishing; frosted glass, which is all blur, still goes.

- The sidebar's groups are no longer labelled Study and Machine; space alone sets them apart.

- The search haze takes its measure from its box: coarser dots in a tall box, more letters to a full tide in a wide one, and it gathers on the line of text, thinning toward the box's top and foot.

- Search boxes lose the line of dots under them: as you type, a faint dithered haze rises behind the text in the scheme's accent (every search box, the command palette and Home's search), and small boxes answer each letter with a dotted ripple from the caret. The section cards lose their dotted underline.
- A chapter's painting in Read breaks into dots at its left and right sides, as the Gallery's does.
- Home's and the Lab's hero plates dissolve into the page on all four sides again, and the sidebar plate at its top; the rest stay square.
- Block glass on the page draws its block pattern over a plain blur, so the page scrolls smoothly; the bars and sidebar keep the full bend.
- Glass in Settings has its own group with the five presets (Off, Clear, Regular, Frosted, Tinted), and the tint slider is gone: every preset is drawn as designed.
- The sidebar plate, the corner plates, the empty-state spots, every hero band and the paintings that open chapters are drawn as whole rectangles, without fading into the page at their edges.
- In Settings, Sub Rosa's doorway has a button that turns Sub Rosa on and goes into the room, and the shelf names no longer break across lines.
- Small headings (a settings group, a list's label, the palette's groups) are set in Garamond italic in sentence case, in place of tiny letter-spaced capitals.
- Settings, Sub Rosa: the switch says what it does, and a doorway below it shows the day's seal and the shelves, with a way into the room when you are under the rose.
- Text size in Settings shows a verse at the chosen size.
- Daily's painting is of one of the day's readings when one is painted (83 days a year with the present collection), and follows the church year otherwise. "Look: today's painting" in the palette shows the same one.
- A tall painting opens its chapter whole, in a taller band, instead of cropped to a strip with its lower half dissolved.

### Fixed

- Accessibility: the tint swatches are named (Rubric red, Gilt...) and show a focus ring, as does the colour picker; Effects rows dimmed while glass is off cannot be changed from the keyboard either; the Library's find results and Find in this work announce their counts; the topic counts beside the confessions read as words; Scripture links in the works read the full reference; a picture that cannot be read behind the glass is announced.

- Light schemes: words over a picture (the Lab's title and lede, the titles on Daily, the Gallery and Topics) stand on a soft ground of paper, no longer on the picture's dark dots; the Gallery's card captions and badges and the Daily Office's pane are thicker glass by day, so their words read over dark canvases.
- Two palette commands shared one id (the hell dossier and the map of hell).
- A lesson in two pieces joined by a semicolon ("Gal 3:23-29; 4:4-7") opens in the reader instead of doing nothing.

## [2.4.1] — 2026-12-09

### Fixed

The 2.4.0 review's fifteen bugs (docs/REVIEW-2.4.0.md).

- The Scripture map works in the desktop app. Its file is now `map.bin`; as `map.u16` the desktop app served it as a web page and the loader refused it. Missing-data messages no longer show `pnpm` commands outside development.
- New notebook: the cover plates scroll inside the dialog instead of pushing the translations and the Create button off its right edge.
- Home's search field has a paper ground and a firmer rim, so it stands out from the dithered picture with glass on or off, and is drawn on first launch.
- About describes BibleLM as it is now (no language model) and shows the version.
- Bible codes: words need three letters, and every find is counted (the count stopped at 200,000 before, so short words looked rarer than chance).
- Read: Interlinear and Two columns are disabled while Parallel is on, and say why.
- Passage connections: Side by side marks the whole shared phrase ("believeth in me"), phrases stay within a clause, and live, lives and liveth (believe, believest, believeth) match.
- Zipf's law: the "times used" label runs along its axis, off the points.
- Topics, Walk: the walk and Connect have their own boxes, empty with examples as placeholders.
- Settings, Jev: "Where Jev is used" lists the answer to a question on Search.
- Search: the reordering button reads "Put the closest first" and "As found" puts the order back.
- Study sheets: a range past the chapter's end is trimmed to it, a trailing comma is forgiven, and anything else says what it could not read.
- Structure speaks of strong, clear and faint mirrors, and of how alike two verses are, in words instead of numbers.
- The Windows installer removes the `python` folder older versions left behind.
- The command palette opens a typed reference ("jn 11:25") and offers to search Scripture for text that matches no command.

## [2.4.0] — 2026-12-09

### Removed

- The Lab's GPT: training, generation, the model card, the look inside, the corpus room, the Python package, the Axon integration, the Rust workers that ran them, Settings' model groups and Jev's `judge` task. The Lab is now its three lessons (Zipf's law, the Bible codes, the retrieval workshop), each a room in the dock.

### Fixed

- A palette jump to a page that had not loaded yet (a Lab room, Trails, a verse's connections, a new notebook, a setting) now lands where it pointed, not on the page's first tab.
- Topic matching no longer joins words that only share letters ("happens" and "happiness", "bread" and "breath", "die" and "diet"), and does join a word's family ("die" and "death", "child" and "children").
- Search reads several references at once ("1 John 4:8; Rom 8:28"), a verse in a one-chapter book ("Jude 2"), and a dangling range ("Gen 1:1-"); input with no words ("((((") no longer runs a search by meaning.
- Passage connections no longer count filler as shared wording ("unto her I", "I am the").
- A screen reader hears a drop-capped verse as "1 Now", not "N 1 ow".
- The palette drops letters scattered across a long title when another command holds the typed words whole.
- The Lab's dock label no longer sticks after a click.

### Added

- Glass in the pages, the versions chosen on the comparison page: Look's furniture on glass at the picture's foot (caption, place in the set, one toolbar); Home's search a glass field, how a query reads and where you were as glass chips; the Gallery's pictures in glass cards, its pages turned on a glass toolbar; Read's place as glass crumbs over a chapter's painting (each opening its picker), text size on a glass stepper in the toolbar with a glass HUD over the text as it changes; the Atlas's finder and book menu on one glass shelf; the palette as a glass Spotlight while window glass is on; the Daily Office on glass over the day's painting.
- Comparative versioning for glass: `/compare.html` under `pnpm dev` (never built into the app) shows every glass component the plan puts in, in two versions side by side over BibleLM's own art (paintings, dithered heroes, the engraved map, today's Office), one marked as preferred and why. The versions are real components in `src/glass` (Look, Home search, Gallery tiles and pages, Read's place and text size, Atlas tools, a Spotlight palette, textured glass, the Office), ready to go into their pages once chosen. `EngravedMap` is exported from the Atlas for it.
- The Lab's rooms are a glass dock (`RoomDock`): each room's dithered mark on a glass tile that swells toward the pointer, the open room's mark lit (inked in the accent, with a glow of it), its tile like the others, the dock's corners concentric with the tiles', its name and gist on a glass label on hover. It stands upright in the right margin, on the front page and in the working rooms alike (the plate and the working column leave it 9rem), and lies under the title only on a narrow window. Glass over the picture whether window glass is on or not. Replaces the contents column (`Contents.tsx`, removed).
- Pages load when first opened: Search, Topics, the Atlas, the Gallery,
  Daily, Notebooks, the Lab, Settings and the cabinet are each their own
  chunk, fetched in the background once the window is idle so moving
  between them stays instant. Home and Read stay in the first bundle.
- The Lab opens on a front page and nothing else: the plate filling the
  window, the rose and title over it, and the rooms in the margin.
- Right-click opens BibleLM's own quick actions in place of the webview's
  menu, in glass when glass is on: over a verse, copy it with its reference
  or open it in the verse panel; over selected text, copy, read (when it is a
  reference) or search; then back, forward, the command palette, the scheme
  and the glass. Fields keep the system menu for cut, paste and spelling.
- Window glass is glass over the painting of the day, blurred to its colours
  (washed toward the page on Vellum), in place of the kit's six-hue mesh,
  and the page is a paler pane of it instead of solid, so the glass reaches
  past the chrome while text keeps a near-solid ground.
- Home is one screen: the season's plate whole, as large as the window
  allows, with the search box set across its foot. The verse of the day (and
  the omen under the rose), continue reading, notebooks and the day's painting
  are gone from it; the search box still offers to continue reading.
- John Martin's apocalyptic canvases turn with Doré's plates on the Lab,
  one after the other, in colour.
- The status bar's right corner names the day in the church year ("Monday
  in the second week of Advent") and opens Daily; the shelf count shows only
  when more than the Protestant canon is on.
- The Lab's retrieval workshop: pick a benchmark question, or ask your own,
  and see the passages the word search, meaning, the topic index and the
  fused list each return, ranked side by side, with the labelled answers
  marked and the ones no finder reached listed. The questions offered first
  are where the finders part ways in the offline report. Runs in the browser.
- Medieval Garden ornaments: 26 vines, rules, frames and flourishes from
  Design Family Market's free pack, dithered in the theme's ink like the
  hand-drawn ones. Under the rose the fleuron grows thorns, and the library
  reader opens on a thorned headpiece and closes on a briar. Home's verse of
  the day ends on a scrolled rule, and Gallery's mark is the fleur-de-lis.
- Find connected verses by shared wording, meaning, or sourced cross references
  and compare retrieval methods with an offline benchmark.
- Create printable study sheets from Notebooks or a selection in the reader.
  Six templates support writing space, optional notes and related passages, a
  paginated preview, and Letter or A4 printing and PDF saving.
- Motif trails (Topics, Trails): follow a motif such as wilderness or
  covenant through Scripture in canonical order, keep the passages that
  belong, and save them to a notebook.
- From your notebooks: on request, the verse panel recalls your notes on
  passages related to the one you are reading.
- Search like one verse, unlike another (Topics, Walk): passages near the
  first verse's meaning and away from the second's.
- Passage connections open side by side, with the words two verses share
  marked, so a possible parallel can be judged by its wording.
- Study sheets include individual group questions, optional closing reflections,
  two ornament placements, and a framed Scripture plate.

### Changed

- Glass is Nexis design's window glass (0.7). Settings, Glass chooses Off,
  Clear, Regular, Frosted or Tinted and how see-through glass is. With it on,
  the title bar, sidebar and status bar are glass over a soft backdrop, and
  buttons, switches, sliders, menus and dialogs turn to liquid glass. The
  page stays on solid ground, and Scripture, the verse panel, notebooks, the
  Lab and the library keep their own controls plain. A saved glass setting
  carries over: any coverage becomes window glass in the same style, Custom
  becomes Tinted. The old colour and opacity choices are gone.
- Nexis design 0.7.1. The glass Spotlight palette ranks what you type (best
  match first, matched letters marked), lists every command before you type,
  and no longer jumps or smears its rim as the list changes.
- The app icon is the Nexis woven heptagram, dithered in the old icon's
  gilt (assets/app-icon.png, made by scripts/art/app-icon.mjs).
- Nexis design 0.7.4: the text size display lights one dot per size; its
  fourth step used to jump two.
- Sub Rosa under glass is smoked glass: its painting shows through at a
  third, so a bright picture no longer washes the window pale.
- The leaded glass window moves from the Lab's front page to Sub Rosa's
  cabinet, standing in its picture beside the title.
- Under glass, the Gallery's filter bar (and a trail's tally) is clear in
  place, part of the page, and frosts only once it sticks over what scrolls
  under it.
- The book picker leaves out a testament the text does not have (the
  Septuagint showed an empty New Testament), and lists its Greek Esther and
  Daniel in those books' places instead of at the end.
- Nexis design 0.7.3: large glass panels (the book picker, sheets, long
  dialogs) frost instead of bending, and a page of glass cards is set up in
  one pass, so turning a Gallery page no longer stalls. Spotlight draws each
  group's mark once instead of a canvas per row.
- Nexis design 0.7.2: the Gallery's caption cards and the Spotlight
  palette frost without bending (Spotlight held a page to 28 to 48 fps
  while typing). Under glass, the Gallery's filter bar is a frosted strip
  instead of a black slab.
- The glass Spotlight palette marks each command with its group's dithered
  ornament, as the palette's headings do (the icon when ornaments are off).
- Glass is lighter: the Gallery's caption cards frost without bending (they
  held it to about 31 fps at 1.5x density), and the current section's
  underline holds still instead of looping (a loop keeps every glass bend on
  the page redrawing).
- Developer: "Print render timing in the terminal" (dev builds only) prints a
  line a second in the `pnpm dev` terminal: frame rate and slow frames, React
  render time and the slowest part, glass bends, and any endless animation.
- Ask about a verse or passage from the verse panel. Open cited context,
  speaker evidence, or related passages found by on-device search.

## [2.3.1] — 2026-11-30

The first installer release with the 2.3 changes.

### Fixed

- The command palette's group headings were paragraphs holding a dithered mark (a div), which React reported as invalid nesting; they are divs now.
- Developer mode's plate slider reaches the woodcuts. It walked plate numbers, so positions 242 to 259 matched nothing (the woodcuts are numbered from 1001); it now walks the list, and the sidebar is still pinned by the plate's own number.
- Window glass shows more of the painting the clearer it is set. The page pane follows the glass level and the Glass slider (it was a fixed half-opaque sheet, which hid most of what Clear lets through), and the painting is blurred less on Clear (1.25rem) and more on Frosted (4rem) than on Regular and Tinted (3rem).
- The Glass setting's swatch is striped in the page's own inks (accent, ink, muted) instead of the kit's terminal magenta, cyan and yellow.
- Opening Settings, About no longer stutters. The KJV model page measures the KJV alone instead of every shelf, each text is measured once and kept (`corpusStats`, also used by the Lab's corpus list), and the KJV model and Axon pages are built in idle moments after the tree opens, with their space held. Long tasks on open fell from about 1.9 s to under 0.4 s; the worst frame from about 1 s to under 0.2 s.
- Release builds fetch the library and Moby-Dick from a second Gutenberg
  mirror when preparing offline study data.

## [2.3.0] — 2026-11-30

### Added

- Added Crimson Pro and Source Serif 4 to Reading face. The verse panel
  follows the chapter's selected font and size.
- Resized the corner artwork and added Gallery filters for book, artist and
  title, with paged results and a reduced-motion-aware hover effect.
- Glass can cover components or the whole window. Presets set their own
  opacity, Tinted and Custom offer a colour choice, and Custom adds an
  opacity slider. Glass uses static fills, and corner plates stay still
  while scrolling.
- Kept verse numbers with their words in columns and used the displayed
  text's attribution in the reader and verse notes.

### Fixed

- **macOS traffic lights** sit centred on the title bar, and follow it as
  the interface size changes (src-tauri/src/traffic_lights.rs, ported from
  Nexis; nexis-design APP-FINDINGS, Nexis #1 and #2). In fullscreen the bar
  drops their inset, and a double-click on it leaves fullscreen.
- A page with a corner plate (Settings, Search and others) no longer pads
  its column by more than the plate is wide, which squeezed the text on a
  narrow window or at a larger interface size.
- **Pictures on a laptop screen**: heroes keep their proportions instead of
  being sliced to a strip on a short window. Home keeps at least its 4K share
  of the plate and of the page, and banners (Daily, Gallery, Topics, the Lab)
  hold their painting to the right, beside the title.
  The sidebar vignette sizes to the room under the nav, so it no longer
  covers Settings, and the Atlas cartouche and compass scale with the map.
- The 2.2.0 installers shipped without Sub Rosa's art (the Bestiary's seals,
  its plates and paintings) and the woodcuts: the release job built them but
  never handed them to the installer builds. It now uploads all of
  `public/art`, fails if anything is missing, and a test checks the upload
  against every git-ignored folder under `public/`.
- A book with no Hebrew or Greek (the deuterocanon, the Pseudepigrapha) no
  longer spins forever in interlinear reading. The app answers a missing data
  file with its own page rather than a 404; data loading now treats that as
  missing everywhere.

### Changed

- Upgraded to **@nexis/design 0.5.0**. Appearance has a continuous Interface
  size slider with Auto and Fixed modes, plus optional window glass and tint.
  The Settings tree uses a shared Nexis component.

- Studies for young men: eighteen studies in four groups, up from eight.
  New: money and betting, bitterness and forgiving, guilt and shame,
  darkness and despair, the tongue, going along and the fear of men, dating
  and marriage, fathers and family, doubt, and prayer and a cold heart. Every
  study has more passages per idea, more ideas and stories, and twenty
  readers' passages instead of twelve; every reference is checked against
  the KJV.
- Settings is a tree: seven chapters in a contents nav with a search, one
  chapter at a time on the Nexis settings template. Notes folder and name
  have their own chapter; the command palette's settings come from the same
  tree.

## [2.2.0] — 2026-11-09

### Media

- Re-recorded the 30-second browser walkthrough at native 3840 × 2160 in
  MP4 and WebM, with matching exports for the personal website.

### Fixed

- Printing one book or one chapter from Export no longer prints the Export
  dialog itself: on paper, everything but the illustrated sheet is hidden,
  including dialogs portaled outside the app.
- Turning to another chapter closes the verse panel that belonged to the last
  one, instead of leaving its notes beside the new text.
- Translation changes clear the previous text immediately while the selected
  edition loads; late responses cannot replace the current edition.
- Copy actions wait for the clipboard, report failures, and credit companion
  passages to their own source. Missing verses cannot be copied as empty text.
- The rose mark tolerates an unavailable canvas. App smoke tests check for the
  crash screen as well as the shell.
- The Gallery's description sits below its hero on clear paper; engravings
  follow Bible order and the count excludes detail crops.
- Floating verse panels start below the reader toolbar. Theme crossfades no
  longer intercept clicks on the app.

### Added

- Eleven John Martin paintings, each opening the chapter it depicts: The
  Deluge, The Eve of the Deluge, The Assuaging of the Waters, Sodom and
  Gomorrah, The Seventh Plague, Joshua Commanding the Sun, Belshazzar's Feast,
  The Destruction of Tyre, and the Last Judgement triptych.
- Settings, Keys: paste a TypeSafe key for Jev and it is saved in the system
  keychain (Windows Credential Manager, macOS Keychain) through the `keyring`
  crate. The page can save or remove the key but never reads it back;
  `TYPESAFE_API_KEY` still works as a fallback.
- Seven screenshots in Vellum and Nocturne, a refreshed README image, and a
  silent 30-second walkthrough in MP4 and WebM (`docs/media/`).
- **Sub Rosa's symbols are a database** (`src/lib/symbols.ts`): 74 signs in
  six families (planets and metals, alchemy, magic and the occult, Masonic,
  Christian, ancient), each drawn (`src/art/sigils.ts`) and dithered in a halo
  of dots, filtered by family or by a word, opening on a sheet of facts, any
  tagged claims, its pictures and its neighbours. New: the seven planets and
  their metals, the zodiac, the four elements, sulfur, salt, antimony, the
  squared circle, the ouroboros, Dee's monad, the unicursal hexagram, the
  caduceus and the rod of Asclepius, the Rose Cross, the Leviathan cross, the
  Sigillum Dei, the square of Saturn, the tree of life, the Sator square,
  Abracadabra, the triquetra, the vesica piscis, the seed of life, the ankh,
  the eye of Horus, the tau, Alpha and Omega, the shield of the Trinity, the
  cross pattée, and 26 Masonic emblems.
- **The lodge**, a cabinet shelf on Freemasonry (`src/lib/lodge.ts`): the
  Craft, York Rite and Scottish Rite degrees by body (4 to 33 named), the
  officers with their stations and jewels, the numbers (3, 5, 7, 15, 24, 33,
  47, Anno Lucis), the emblems, the tracing boards and charts, and the dates.
- **More public-domain art** for both: Bowring's tracing boards (1819) and a
  set of 1832, the Library of Congress's Masonic charts (1846 to 1877),
  Splendor Solis's seven planetary flasks, Maier's squared circle, Khunrath's
  laboratory and cosmic rose, the Emerald Tablet, Dee's Monas, Fludd and the
  Mutus Liber. Khunrath's laboratory heads the symbols, the 1846 chart the lodge.

### Changed

- **@nexis/design follows the family rules** (`cfb2b06`): the chrome is set
  in Inter (Geist and Space Grotesk are gone, so `font-heading` is too), and
  the whole interface scales with the window. Settings has an Interface size
  (Auto, 100% to 150%; Ctrl+= / Ctrl+- / Ctrl+0), and the reading text size is
  in rem so Scripture scales with it. Selects open below, overlays no longer
  pop a tooltip as they open. BibleLM's rubric selection tints stay.
- **Sub Rosa says less.** The acknowledgement before going under is gone; so
  are the "Not Scripture" kickers over the library, the bestiary and the omen,
  the cabinet's subtitle and the footers that repeated what the tags show.
  Generated text from the Lab is still labelled.
- **The Goetia's seals are dithered** like the rest of the art, ink in a halo
  of dots, instead of drawn flat through a mask.

- **Sub Rosa**, the curiosities mode (docs/SUBROSA.md), off by default.
  Settings, Sub Rosa (or "Go under the rose" in the palette) turns it on at
  once. Under the rose the app wears its own theme
  (smoked glass, ash and brimstone), every shelf comes on without a word, the
  rose mark hangs head down and the loader's cross is St Peter's. Coming out
  is one click and puts the scheme and shelves back.
- **Sub Rosa's art** (`scripts/art/curios.mjs`, credits in
  docs/curios-credits.md): under the rose every page's corner and sidebar
  plate gives way to Doré's Inferno, Dürer's Apocalypse, Schongauer, Callot,
  Goya, Blake or Lévi's Baphomet; Home and the Lab turn through dithered hell
  scenes; the day's painting comes from Bosch, Bruegel, Michelangelo,
  Memling, Signorelli, Botticelli's map of hell, Blake's dragon and beast and
  Martin's Pandemonium; and the demons of the Dictionnaire infernal that
  Scripture names stand beside their verses (Asmodeus at Tobit 3:8, Azazel
  at Leviticus 16:8, Beelzebub at 2 Kings 1:2).
- **Sub Rosa's texts**: four books join 1 Enoch on the Pseudepigrapha shelf,
  read in the Bible like it: Jubilees (Charles), the Testament of Solomon
  (Conybeare), and the Gospel of Nicodemus, with the Harrowing of Hell, and
  the Apocalypse of Paul (M. R. James). The verse panel's "Beyond the canon"
  links them to the passages they retell or echo. Under the rose a new page,
  **Sub Rosa**, holds a library read beside the Bible and never as it: the
  Goetia's seventy-two spirits, Dionysius's nine choirs of angels, James's
  Apocalypse of Peter, Dante's *Inferno*, *Paradise Lost*, Mackey's
  *Symbolism of Freemasonry* and five degrees of Pike's *Morals and Dogma*.
- **Sub Rosa's dossiers and symbols**: two more shelves in the cabinet. Twelve
  dossiers (biblically accurate angels, the words for hell, Lucifer, 666 or
  616, Boaz and Jachin, why the Masons build Solomon's Temple, Azazel,
  Lilith, Legion, the witch of Endor, the Nephilim, Solomon and the demons)
  and eleven symbols, from the crucifix and the fish to the inverted
  pentagram, the eye of Providence and Baphomet. Every claim is tagged
  Scripture, tradition, folklore or modern invention, with its verses quoted,
  the pictures that show it, and where to read on.
- **Hide the Lab**: Settings, Lab in the sidebar (or the palette) takes the
  Lab out of the sidebar and the palette, for a study-only app and a shorter
  nav. Hiding it while on it goes Home.
- **A macOS build**: `tauri.macos.conf.json` bundles an `.app` and a `.dmg`;
  Windows still builds its NSIS installer.
- **A Go menu on macOS** (Back, Forward, each page, Find, the palette, the
  sidebar, Settings), and the shortcuts a Mac app is expected to have
  everywhere: Cmd+, Settings, Cmd+F Find, Cmd+\ folds the sidebar, Cmd+[ and
  Cmd+] go back and forward through the pages visited (Ctrl elsewhere). A
  two-finger sideways swipe does the same, except over a map or anything that
  scrolls sideways.
- **The window comes back where it was** (app data, `window.json`), unless
  that place is no longer on a screen.
- **Compact spacing**, **Fold the sidebar to icons** and **Save battery**
  (Auto, Always, Never) in Settings. Saving the battery holds the art still,
  as reduced motion does, and drops the blur behind glass; Auto does it on
  battery power or in Low Power Mode (`power_state`: pmset on macOS, /sys on
  Linux, the Battery Status API on Windows). The blur also goes when the
  system asks for reduced transparency.

- **Sub Rosa's extras** (docs/SUBROSA.md, S5). The cabinet gains three
  shelves: a **Bestiary** of the Goetia's 72 spirits, each with its seal,
  rank and legions as the book gives them, and the Testament of Solomon's
  demons before them; **Numbers**, gematria and isopsephy worked by rule
  (Nero Caesar 666 and 616, Iesous 888) beside the Bible codes run against
  Moby-Dick; and **Scripture or myth?**, 22 things people think the Bible
  says, answered with the verses and brought back on the memory scheduler.
  Home's verse of the day becomes the day's omen, a verse of signs or a
  spirit of the day. The Atlas has Botticelli's map of hell, marked from the
  gate to Lucifer, each mark opening its canto. The Lab can train on the
  Goetia's catalogue and invent spirits, every one labelled as invented.

### Changed (memory and layout)

- The semantic and phrase-search workers stop after four quiet minutes and
  give back their index, model and suffix arrays; the next search starts them
  again.
- Decoded pictures for dithering are kept for the last 12 only, not every
  picture ever drawn (a hero is tens of MB decoded).
- The chiasm finder takes passages of up to 400 verses (a whole book was
  millions of pairs).
- The Lab's memory meter knows Apple silicon: it reads Metal's recommended
  working set as the ceiling and says the memory is shared, where it used to
  say no GPU and training on CPU (training already used MPS).
- The verse panel floats over the text when the reader is under 60rem wide,
  instead of squeezing it.
- Thumbnails load lazily and decode off the main thread.

### Changed

- **Laptop spacing**: the window opens at 90% of the screen's work area (in
  logical pixels, so a 1080p panel at 150% counts as 1280 by 720), capped at
  1440 by 960, instead of a fixed 1280 by 840. Page margins and the space above
  each page follow the window (`--gutter`, `--page-top`), and the hero bands on
  Home, Read, Gallery, Daily and the Lab shrink on short windows to their old
  size at about 900 pixels tall. The sidebar folds to icons below 1024 pixels
  wide (was 900), so the verse panel leaves the text room on small laptops.

### Fixed

- **Small screens**: the window opens inside the screen's work area, centred,
  instead of at 1280 by 840 with its right and bottom edges off screen on a
  13-inch laptop (the hero and its credit looked cut, the status bar was gone).
- **The sidebar ornament** is centred in the measured gap between the last nav
  item and the vignette, and hidden when the gap cannot hold it; it no longer
  sits over Settings on a window under about 900 pixels tall.
- **Home's first screen** sets the verse of the day by window height too, so
  the hero keeps more of its picture on a short window.
- **The Lab's translations on macOS**: the app looked for `python`, which macOS
  does not have; it now finds `python3` (Homebrew, python.org or the system's),
  and says the Lab needs Python 3 when none is found.

## [2.1.0] — 2026-10-23

### Added

- **The Pseudepigrapha shelf**: 1 Enoch in R. H. Charles's translation (1917,
  public domain, from Project Gutenberg), off by default like the other
  shelves. It reads beside any translation and is credited to Charles in the
  reader, the verse panel and parallel columns; search, questions and search by
  meaning reach it when the shelf is on. The book picker lists every shelf.
- **Search by meaning listens to readers**: the verses OpenBible readers vote
  for under the topics a question names are fused into the results, so "when
  I feel anxious about tomorrow" finds Philippians 4:6.
- **Beyond the canon**: the verse panel links Jude 14-15 to 1 Enoch 1:9, and
  the echoes in Jude 6, 2 Peter 2:4 and Genesis 5 and 6, from either side,
  each with the passage and a labelled study note.
- **Notes read as written**: their Markdown is drawn (bold, italic, lists,
  quotes, [[John.3.16]] links) and becomes the text box again on a click.
- **Look at any engraving**: a plate beside the text opens full window.
- **Places and people by book**: a long verse list opens with where Scripture
  first names them and a chip per book.
- **The Lab's Corpus in the browser**, read from the study texts.
- **An end-to-end walk test** over the built data (`src/test/walk.test.tsx`).
- **Exact search ignores accents**: "Azazel" finds Charles's "Azâzêl" (and
  Latin with accents in the Vulgate); the text is shown as printed.

- **Seraphim and ophanim**: Merian's engraving of Ezekiel's vision (1630,
  public domain) beside Ezekiel 1, its wheel full of eyes and its four-faced
  creature as spots; hand-drawn ornaments of a six-winged seraph, the winged
  eye and an ophan, used across the Lab.
- **Numbered sections** in place of icon tabs on the Lab, Topics, the Atlas and
  the Gallery: a numeral, a name, a line on what is there, a dithered ornament.
- The Lab's front page shows the translations and the whole alphabet under its
  title, beside the dithered rose.

- **A new command palette** for the app only (pages, every setting, the
  Lab's rooms; Scripture stays in Search): the placeholder types out things to
  try, a dithered compass resolves as matches narrow, each group has its
  ornament, and a settings command opens Settings on that row and flashes it.
- **Search fields and dropdowns of one family** (`src/app/controls.tsx`): no
  glow ring on focus, a line of ink dots that drifts while you type; the
  browser's native dropdowns are gone.
- **Ornaments everywhere, and a switch for them**: the current page's
  ornament in the sidebar (re-dithered on each move), marks beside page
  titles, hand-drawn emblems of the four evangelists beside every Gospel
  chapter; Settings, Ornaments turns them all off.
- **The Lab's front page**: a much larger title and lit rose, the model's
  vital numbers, and the six rooms as a numbered table of contents.
- **The Atlas**: the map glides to a chosen place, ripples its coasts like an
  engraved map, names the seas, carries a cartouche and a scale bar, and
  brings the places in most-named first; the timeline's eras are hatched,
  each has its ornament, and the rows arrive as you scroll.
- **Your name**: asked once on first start (optional), printed on a
  notebook's title page; Settings, Your name.

- **Woodcuts and engravings beyond Doré**, only from public-domain or CC0
  sources and checked file by file (`scripts/art/woodcuts.mjs`): Dürer's
  Apocalypse and St Jerome, Schnorr von Carolsfeld, Blake's Job, the
  Nuremberg Chronicle, the 1534 Luther Bible. Each Gospel opens with its
  evangelist, chapter initials sit over a tiny dither of the book's art, and
  the empty notebook (Jerome's lion), empty search (Abraham and the stars) and
  error page (St Michael and the dragon) have their pictures.
- **The Lab on Axon**: with Axon 0.11 or newer installed, Training can run on
  Axon (no PyTorch) and Generate streams from it.
- **Jev's shadow evaluation** (docs/evals/shadow.md): on 30 study questions,
  reranking search lifts nDCG@10 from 0.33 to 0.55.

- **Studies for young men** (Topics, Studies, or "Study:" in the command
  palette): for men around 18 to 25 fighting temptation. Pick a struggle (lust
  and pornography, anger, pride, laziness and screens, drink, loneliness,
  fear, identity) for ideas with their verses and a question each, the
  stories, the passages readers return to, a walk through the cross
  references from the whole study, and passages written to young men. One
  click turns it into a notebook with a note per question.

- **Notes on several verses at once**: in the reader, ctrl-click (cmd on a
  Mac) adds or drops a verse, shift-click takes every verse from the last one
  clicked, ctrl+shift-click adds that run, as in a file list. The verse panel
  then shows the passage ("Romans 8:2–5, 9–11") and a note written there
  covers all of it. Highlight, copy and learn by heart work on the passage too.
- **Export, your way**: the whole notebook, one book or one chapter, as one
  Markdown file, a file per book or a file per chapter, with the verses quoted
  above each note; or printed (and saved as PDF) with the pictures.

- **Ornaments**: twelve hand-drawn ornaments dithered live in the theme's
  ink: a vine headpiece opens each book and an urn closes it, the fleuron is
  now dotted, a sun and lamp mark Morning and Evening on Daily, a compass rose
  sits on the Atlas, a quill in an empty notebook. All of them in Settings,
  developer mode.
- **The trinity mark** on Home, glowing slowly in rubric and gilt.
- **The rose mark** in Settings, About: the rose window filled with moving
  dithered waves that the pointer stirs.
- **The lit rose** beside the Lab's title: the window in dark metal, two
  lights, rubric and gilt, circling it.

### Changed

- Home's hero follows the church year in every scheme (the day's painting
  stays in Look at today).
- Printing leaves out the browser's own header and footer (date, address,
  page count) and sets everything in the book faces.
- A hero's credit sits under the picture's own edge, and a windowed hero
  dissolves at the top as well.

- The Topics view strip scrolls on a narrow window instead of running off it.

- Notes file version 3: a note can cover several separate runs of verses in
  one chapter (`more`). Older files load unchanged.
- Notes are listed and exported in Bible order (Genesis before Exodus), not by
  the letters of the book's abbreviation.
- The reader marks a note once, where each of its runs ends, not on every verse.

### Fixed

From the end-to-end review (docs/evals/e2e-2026-10-23.md):

- Today's painting and the Home hero change at local midnight, not at UTC's
  (7 pm in Chicago).
- At the smallest window the verse panel no longer covers the reader's
  toolbar: the rarer buttons fold into a More menu.
- Corner plates never sit under text: pages pad their column clear of the
  plate, and Topics shows its plate only while no topic is open.
- The Lab no longer says "Loading translations…" forever in a browser, and
  names Axon beside Python.
- About credits 1 Enoch (Charles) and Merian's engraving; "1 note", not
  "1 notes"; the evangelist's emblem no longer nests a block in a paragraph.
- Compare says why a translation has nothing ("The LXX is the Old Testament
  only"); the verse panel credits woodcuts to their makers.
- The reader's sidebar shows the scene before the chapter rather than repeat
  the plate beside it.
- The topic index opens on names, not "10 Commandments" and "2012".
- The Scripture map is no longer squeezed by a few far outliers.
- Two people of one name are told apart in the timeline; the sons of Jacob
  read as men, not as their tribes.
- A sentence that no verse matches word for word opens on its meaning
  results, not on "Nothing here".
- Walk and Connect say when they cannot read a reference.
- The palette finds each shelf by its own books ("enoch", "tobit").
- A window narrower than the desktop's minimum (in `pnpm dev`) folds the
  sidebar to its icons instead of squeezing the page.

## [2.0.0] — 2026-10-21

BibleLM becomes an illustrated Bible study tool with the ML lab inside it.

### Added

- **A reader**: every chapter of six public-domain translations (KJV with the
  1611 Apocrypha, WEB, ASV, Douay-Rheims, Brenton Septuagint, Vulgate), with
  blackletter titles and drop caps, Garamond or Fell English text, the KJV's
  supplied words in italics, two-column and parallel reading, `[` and `]` to
  turn chapters.
- **All 241 Doré plates** from the 1866 *Grande Bible de Tours*, each set beside
  the verse it depicts; dithered Doré heroes on Home (changing with the church
  year) and the Lab; a plate in the corner of every other page.
- **A verse panel**: the verse in your translations, a word-level comparison
  across all six, cross references (341k, OpenBible.info), topics, verses like
  it by meaning, highlights and notes.
- **Search** by reference, word, question (the old Ask grammar, now in-app and on
  every translation), and by meaning with a local embedding model; hidden
  shelves are listed apart, never mixed in.
- **Topics**: OpenBible's 6,712-topic index, study walks (personalised
  PageRank over cross references), the strongest chain between two passages,
  a map of every verse placed by meaning, and a chiasm finder.
- **Notebooks**: one per study, each with its own translations, canon and cover
  plate; verse-anchored notes with tags; Markdown export; daily backups.
- **Word study**: Strong's numbers for every tagged word of the KJV and WEB,
  with the Hebrew or Greek lemma, Strong's definition, how the translation
  renders it, and every verse that uses it; type a number like G26 into Search.
- **Red letter**: the words of Christ in red in the KJV and WEB (Settings or
  the command palette).
- **Canon shelves**: Protestant, Deuterocanon, Apocrypha.
- **Lab, Inside the model**: attention heads, the logit lens, and the most and
  least surprising verses to the model.
- **Optional machine help**: Jev query routing and reranking, with the user's
  own TypeSafe key. No large hosted model is used.
- The Scriptorium theme (Vellum and Nocturne) on `@nexis/design`, with a command
  palette for every action.
- Planning docs, tests (TypeScript, Python, Rust), and CI.
- **Installers for Windows and macOS**, built by CI when a version is tagged
  (`.github/workflows/release.yml`).

- **Paintings.** All thirteen Caravaggios from the research list (The Calling
  of Saint Matthew, Supper at Emmaus, The Taking of Christ, The Incredulity of
  Saint Thomas, The Conversion on the Way to Damascus, The Sacrifice of Isaac,
  David with the Head of Goliath, The Raising of Lazarus, The Entombment, The
  Denial of Saint Peter, The Seven Works of Mercy, Judith Beheading Holofernes,
  Saint Jerome Writing), ten Rembrandts, Honthorst and Georges de La Tour,
  public domain (docs/painting-credits.md). Each opens the chapter it depicts
  as a frontispiece.
- **Partial dithering.** Heroes keep the original picture intact and turn
  only its dissolving edges, and a dark painting's ground, into dots, in the
  painting's own colours; prints are drawn in the theme's ink. The light
  arrives first.
- **Tenebrae**, a third scheme: Caravaggio's black and vermilion. Vellum and
  Nocturne are unchanged; the title bar button steps through all three.
- **Look**: one picture, the whole window, beside its passage. **Gallery**:
  every painting and plate in Bible order. **Seen in art** in the verse panel.
- **Atlas**: an engraved map of 1,278 places (OpenBible.info), 3,127 people
  with their families (STEPBible), and a timeline of the eras. The verse panel
  lists the people and places a verse names.
- **Daily**: the 1979 Prayer Book's Daily Office for today, the day's
  painting, four reading plans, and verses learned by heart (FSRS).
- **Interlinear** reading: the Hebrew and Greek under each verse with
  transliteration and gloss (STEPBible, CC BY).
- **Topics**: Words (a book's own words, collocations, words used once,
  closeness in style), Links (every cross reference as an arc diagram, and
  347 communities of passages) and Echoes (536 places the New Testament quotes
  the Old). Walk can go "between two ideas" by meaning.
- **Search** counts a phrase in every translation at once (a suffix array).
- **Lab, Lessons**: Zipf's law, and the Bible-codes search run on Genesis and
  Moby-Dick side by side against what chance predicts.
- **Notebooks**: print one illustrated, or merge in another copy of your notes.
  Notes on a translation's wording record the exact edition.

### Changed

- The five ML tabs moved under **Lab**. Ask is now part of Search and no longer
  needs Python.
- Release builds find their files properly: the Lab's scripts are bundled and
  its data lives in the app data folder, not the folder the app was built in.

- **Notes file version 2** adds memory verses, reading plans and tombstones;
  version 1 files migrate without losing anything.
- Empty states dither with blue noise.

- **Sharper plates.** 42 Doré plates that came from small copies (as narrow as
  330 px) are rebuilt from larger public-domain scans, cropped from page scans
  where needed; the source of each is in docs/art-credits.md.
- **Training sweep.** Four model shapes trained and scored by the same judge:
  6 layers × 384 (10.8M parameters) scores best, 2.92 against 2.75 for the
  current 4 × 256, and a longer context or dropout alone do not help
  (docs/evals/tuning.md). Training now defaults to that shape with dropout 0.1.
- **Generate samples at temperature 0.4, top-k 10** by default (was 0.8 and 40).
  Tuned against Jev's two scores over 576 samples: about 25% higher, without
  the repetition cooler settings bring (docs/evals/tuning.md).
- **Questions answered by choosing.** Ask Search a question and the passages
  found by meaning are weighed against it: the ones that answer appear first
  with the answering words marked. A question about the Bible as a book (“why is
  LORD in capitals?”) gets one of ten short notes written for BibleLM
  (`src/lib/notes.ts`), labelled as not Scripture. Nothing is generated.
- **Number fields in Training** have their own minus and plus buttons instead of
  the browser's spinner.
- **The sidebar picture** shows the nearest earlier scene for a book with no
  plate of its own, and says so when Developer mode has pinned one.
- **Readings without the machinery.** Search shows how a query reads as four
  dithered sigils (book, lamp, crook, key) that form as far as the reading is
  sure; Jev's name, percentages and timings are gone from every screen. Cross
  references offer "Closest first" or "Most voted".
- **The map, close up.** Zoom in and every verse is labelled, then quoted;
  hovering a verse threads its chapter through the map in reading order; dots
  and labels are easy to click at any zoom (up to 120x).
- **The Lab's front page.** Corpus opens on a Doré plate from Paradise Lost
  or the Ancient Mariner, turning every 30 seconds. Its figures are now hours to read aloud, printed pages and letters,
  the whole alphabet as a type case inked by use, and BibleLM as one dot in a
  field of 54,688 that is GPT-3.
- **Topics you can browse.** The 6,712 topics filter by kind (people, places,
  God and Christ, virtues, sins, practices, everyday life, feelings, events,
  things, today), by where in Scripture they mostly live, and by size; the
  index runs A to Z. The kinds were tagged once, offline, by Jev
  (`scripts/data/topic-kinds.mjs`, 13 seconds for all of them).
- **Corner plates stay in the corner.** On Search and Settings the plate is
  pinned to the window; scrolling blows its dots loose with the page and they
  gather again when you stop.
- **The Lab's front page shows the whole plate**, as tall as the window beside
  the title, and switching tabs swaps it for the band instead of animating a
  height (which re-dithered every frame).
- **Home fits the window**: picture, search and verse of the day on the first
  screen; your reading and notebooks below.

### Fixed

- **Export to ONNX** works with current PyTorch (it fell over without
  `onnxscript`), says plainly when the `onnx` package is missing, and shows a
  failure on the step that failed.

- **Art, dithered live** at the drawn size: Home's hero is framed so more of
  the plate shows, with a lighter fade; the Lab's title sits on clean paper;
  corner plates are crisp dots behind the page instead of a faint photo over it.
- **A sidebar vignette** that follows the book you are reading (or the verse
  of the day, or your notebook's cover) and opens its passage on click.
- **Empty states with art** (Training, Generate, Surprise, Notebooks) and a
  dithered cross loader for long work.
- **The Lab, reworked**: one centred column, section heads in Garamond,
  corpus figures that say what they mean, no status pills, and a Surprise view
  that explains loss as a chance per letter, folds repeated refrains and links
  every verse to the reader.
- **Reading**: brighter red letters on Vellum, a larger drop cap, quieter note
  fields, and no plate from a later chapter at the foot of a chapter.
- **Verse of the day** reads on to the end of its sentence (Galatians 5:22-23)
  and is set in Garamond; blackletter stays on big titles only.
- Pages keep a centred column on a maximised window; the Home hero no longer
  shrinks in short windows.
- Dithered art has no soft blur: edges break up into dots, and small art uses
  1 px Floyd-Steinberg dots from the full scan, so the scene reads.
- **Book picker**: books under their sections (Law, History, Prophets,
  Gospels, Letters...), then a chapter grid, instead of a 66-row dropdown.
- **Verse panel** comes back with `p`, a toolbar button or the palette.
- **Scripture map** zooms (wheel, buttons, double-click), pans by dragging,
  labels the densest places (books, then chapters close in) and finds a book.
- **Developer mode** (Settings): pick any Home hero and browse all 241 plates,
  engraved and dithered, to find art bugs.
- Settings explains how to give Jev its key (there is deliberately no field) and
  lists every place Jev is used. The desktop app also reads the key from the
  saved Windows user environment.
- **Jev, live**: Search and the Home box show how Jev reads your query as you
  type (the odds and the round trip in ms); the verse panel shows what kind of
  passage Jev takes each verse to be.
- **Search as you type**: four lanes (verses with these words, topics, people
  and stories with dithered plates, passages by meaning) answer every
  keystroke; Jev's reading orders them, sliding the likeliest to the top, and a
  plate beside them resolves as clearly as Jev is sure.
- **Jev elsewhere**: cross references in the verse panel are ordered by how
  closely each speaks to the verse (dots show Jev's reading; votes one click
  away), and the Lab's Generate tab has Jev judge what the model wrote (sounds
  like the KJV, makes sense). Jev calls share one kept-alive connection.
- **Benchmarks**: `node scripts/bench/jev.ts` (latency and agreement for every
  Jev question) and dither timings, in `docs/evals/benchmarks.md`.

### Removed

- The Python search worker for Ask (`bible_search`), replaced by the in-app engine.

## [1.2.0] — 2026-09-02

### Added

- **Drop-in model import** — drag a `.pt` checkpoint, a `.onnx` graph, or a
  `tokenizer.json` onto the app (**Model** tab) to run the released
  model without training. Each file is validated by `python/biblelm/model_io.py`
  before it replaces anything, so a wrong or corrupt file fails at import with a real
  message instead of at generation time. A path field covers cases where dragging
  isn't practical.
- **Self-contained checkpoints** — training now embeds the character vocabulary in the
  `.pt` (`tokenizer_stoi`), so a single checkpoint file is enough to generate from;
  the import unpacks `tokenizer.json` from it. Older checkpoints that only reference
  the tokenizer still import, and the report says to drop that file too.
- **Remove a custom translation** — the trash icon on a user-added row deletes it and
  its downloaded corpus. A mistyped URL used to be permanent.

### Changed

- **The Export tab is now the Model tab**, covering both directions: import a model to
  run without training, or export a checkpoint you trained to ONNX. The view moved to
  `src/modules/model/ModelView.tsx` alongside the import card.

### Fixed

- **Gutenberg book pages were silently trained on as scripture.** Pasting the URL from
  your browser's address bar (`gutenberg.org/ebooks/10`) returns an HTML page with
  status 200, so nothing errored: the markup was saved as a corpus, given real-looking
  stats, and marked ready. That form is now rewritten to the corresponding `.txt`, and
  any other response that is a web page is rejected with an explanation.
- **The selected translation reset to KJV on every restart**, so a run started after a
  restart could train on a different corpus than the one shown as selected. The choice
  now persists, and a selection pointing at a translation that was removed or never
  downloaded falls back to one that is actually available.
- **The VRAM guard always assumed a 75-token vocabulary** regardless of the selected
  translation — nothing ever populated the corpus stats it reads. The Training tab's
  estimate now follows the selected corpus.
- **Carriage returns were tokens.** Gutenberg files are CRLF, so a bare `
` took a
  vocabulary slot and preceded all ~100k newlines; the model spent capacity learning
  to emit it and leaked stray CRs into generated text. Corpora are normalised to LF
  (KJV vocabulary: 75 → 74).
- **Ask was missing the entire book of Genesis.** The KJV parser found the start
  of the text by a hardcoded line offset (`TOC_END = 140`) measured against an older
  Project Gutenberg layout. Gutenberg has since shortened the front matter, so both
  Genesis headers fell before the cutoff and were skipped: the parser began at Exodus
  and produced 29,569 verses across 65 books. Every answer was wrong as a result —
  "how many books" said 65, "how many verses" said 29,569, and `Genesis 1:1` could not
  be found at all. The body is now located by structure (a table-of-contents entry is
  followed by another heading; a real one is followed by verse content), which is not
  sensitive to reformatting. Parses 31,102 verses across 66 books, matching the
  canonical KJV.
- **A built-in Ask example returned no results** — "find do unto others" is not the
  KJV's wording, so the one example demonstrating phrase search demonstrated it
  failing. Replaced with "find fishers of men".
- **The Ask tab had no title** in the window header — `ask` was missing from the
  header's label map. The map is now typed by `View`, so a future view without a label
  fails to compile instead of rendering blank.
- **The VRAM meter could sit on "querying GPU…" forever.** The probe shells out to
  Python/torch and fails for ordinary reasons (no venv, torch missing), but the error
  was swallowed. It now reports the failure and offers a retry.
- **Corpus sample and vocabulary count were hardcoded to the KJV** and didn't change
  when another translation was selected. Both now come from the selected corpus.
- **Translations named in a non-Latin script could not be added at all** — the id was
  slugged from the name and came out empty, permanently disabling the Add button with
  no explanation. Names now fold accents, fall back to a stable hash, and the form
  says which field is blocking.
- **User-added translations never showed the "custom" badge** — they were written to
  the registry as `verified: true`.
- Checkpoints are loaded with `weights_only=True` at import, generation, and export. A
  `.pt` is a pickle, and these files now come from the internet.

## [1.0.0] — 2026-06-23

First public release — a complete, from-scratch language-model pipeline with a live
training dashboard.

### Added

- **From-scratch GPT** (`python/biblelm/model.py`) — character-level decoder-only
  transformer: token + positional embeddings, causal multi-head attention, pre-norm
  blocks, weight-tied LM head. No model libraries.
- **Live training** — PyTorch training loop that streams loss / val-loss / throughput
  metrics on a ~20 Hz wall-clock cadence; checkpoints the best validation loss. CUDA
  auto-detected.
- **Real-time dashboard** — Tauri 2 + React 19 + Tailwind v4 UI with a hand-rolled SVG
  loss chart that fills its container at any aspect ratio, live metric cards, and a
  borderless window chrome.
- **Multi-translation corpus** — download Bible translations or add your own by URL
  (any language; the char tokenizer adapts to the script). Select which translation to
  train on.
- **Streaming inference** — prompt the model and stream a completion token by token,
  with temperature / max-tokens / top-k controls.
- **ONNX export** — convert a checkpoint to a portable `.onnx` graph, validated with
  `onnx.checker`.
- **Plain-English help** — every ML knob (d_model, n_heads, temperature, top-k, …) has
  an info tooltip aimed at readers with zero ML background.
- **Architecture** — Rust backend spawns the Python scripts and bridges their NDJSON
  stdout to Tauri events; the frontend never touches PyTorch.

[2.1.0]: https://github.com/rwetz/biblelm/releases/tag/v2.1.0
[2.0.0]: https://github.com/rwetz/biblelm/releases/tag/v2.0.0
[1.2.0]: https://github.com/rwetz/biblelm/releases/tag/v1.2.0
[1.0.0]: https://github.com/rwetz/biblelm/releases/tag/v1.0.0
