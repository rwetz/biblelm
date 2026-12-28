# Study features: texts, canon, notebooks

> **As built (2.0):** the verse store is compact JSON per translation, loaded
> into the webview, not SQLite in Rust. Search, the cross-reference graph and
> topics run in TypeScript over in-memory arrays (31k verses scan in
> milliseconds), so every study feature works in `pnpm dev` with real data and
> needs no backend. Topics come from OpenBible.info's topical Bible (CC-BY,
> 6,712 topics with reader-scored passages) instead of Nave's, which is only
> distributed in hard-to-parse formats. Notes are one JSON file written by Rust
> (atomic, with 14 daily backups), not `notes.db`. Parallel reading is a
> verse-aligned grid rather than dockview. The KJV and WEB are built from
> eBible's USFM, which adds Strong's numbers (word study in the verse panel and
> by typing a number like G26 into Search) and the words of Christ (red letter,
> on by default); the KJV text is checked identical to the verse-per-line edition
> (`scripts/data/check-usfm.mjs`). Details: [DATA.md](DATA.md).

## Verse store (replaces Gutenberg parsing)

All text lives in one SQLite file, `bible.db`, owned by Rust (`rusqlite`), so
reading and exact search need no Python.

```sql
translation(id TEXT PRIMARY KEY, name, language, licence, source_url, sha256)
book(osis TEXT PRIMARY KEY, name, testament, canon, ord)   -- canon: protestant | deuterocanon | apocrypha
verse(translation, osis_ref, book, chapter, verse, text)   -- osis_ref: "John.3.16"
verse_fts USING fts5(text, content='verse')                -- instant phrase search
```

- Import structured sources instead of scraping prose: **eBible.org** publishes
  public-domain translations in USFM/USFX/VPL (KJV with Apocrypha, WEB with
  deuterocanon, ASV, Douay-Rheims, Brenton Septuagint, Latin Vulgate and many
  languages).
- `osis_ref` is translation-independent. Everything else (notes, highlights,
  cross references, embeddings) keys on it, so a note follows a verse across
  translations.
- `sha256` of the imported text is stored so a note can say which text it was
  written against.

Study datasets worth importing (all public domain or CC-BY):

| Dataset | Gives you |
|---|---|
| OpenBible.info cross references (CC-BY) | About 340k scored verse-to-verse links |
| Treasury of Scripture Knowledge (PD) | Classic cross references |
| Nave's Topical Bible (PD) | About 20k topics mapped to verses: the seed for topic search |
| Strong's concordance (PD) | Hebrew and Greek lemma behind each English word (via KJV+Strong's from eBible/STEPBible) |
| Easton's Bible Dictionary (PD) | Short articles on people, places, terms |

## Canon shelves

Your Apocrypha case ("fascinated, but would not study it"): canon is a
**shelf**, not a filter buried in settings.

- **Shelves:** Protestant 66 (always on), Deuterocanon (on by default) (Tobit, Judith, Wisdom,
  Sirach, Baruch, 1–2 Maccabees, additions to Esther and Daniel), Apocrypha
  (1–2 Esdras, Prayer of Manasseh), and later Pseudepigrapha (1 Enoch in the
  public-domain R. H. Charles translation).
- Default search and topic results draw only from enabled shelves. Results from
  other shelves appear in a separate, collapsed "Also found in" group.
- Non-default shelves show a small badge (`Deuterocanon`) on every verse card so
  you always know what you are reading.

> **As built (the Catholic canon by default):** a new reader starts with the
> Protestant and Deuterocanon shelves on, 73 books, in the WEB
> (`DEFAULTS` in `src/store/study.ts`); saved settings keep what they had. The
> WEB and not the Douay-Rheims, because cross references, topics, the
> lectionary and search by meaning key on the KJV's verse numbers. The WEB
> shares them; the Douay-Rheims numbers most Psalms one lower and follows a
> different text of Tobit, Judith and Sirach, so links would open the wrong
> verse. The WEB also has Strong's numbers and the words of Christ.
> The deuterocanon is read in its Catholic places (`READING_ORDER` in
> `src/lib/canon.ts`); `books.json` keeps its order, which the verse index and
> embeddings are built on. The WEB has Esther and Daniel twice, translated
> from the Hebrew and from the longer Greek. With the deuterocanon on only the
> longer is listed, searched and read, under the plain name (`Translation.longer`,
> `readingBooks`, `place`; `setReading` in canon.ts for names); with it off,
> the shorter. Saved notes are never rewritten: art, links, Strong's, notes and
> highlights are matched across the two forms (`longerRef`, `kjvRef`,
> `sameVerse`), which part only in Daniel 3, where the Hebrew's 24 to 30 are
> the longer form's 91 to 97. `Translation.resolve` turns the KJV's Susanna, Bel and Prayer
> of Azariah into the chapters of Daniel other texts print them in.

> **As built (Pseudepigrapha):** the fourth shelf holds 1 Enoch in Charles's
> 1917 translation, off by default like the others. No translation has the
> book, so it is a *companion text* (`bible/enoch.json`, `companion: true`):
> `loadTranslation` lets every translation borrow its books, and
> `Translation.sourceOf(book)` says whose text a book is. The reader's footer,
> the verse panel and parallel columns credit Charles. A parallel view shows
> one column for 1 Enoch, since every translation borrows the same one, and
> "Compare every translation" is hidden there. Search, Ask and meaning search
> reach it when the shelf is on. Phrase counts in every translation count each
> translation's own text only. Its verses come after the KJV's in the verse
> index, so it has no cross references or topics of its own; "More like this"
> and the Scripture map include it. Exact search folds accents
> (`foldAccents`, `Verse.folded`), so "Azazel" finds Charles's "Azâzêl"; a
> result count names whose text it counted in (`Translation.textsOf`).

> **As built (the shelf grows, Sub Rosa S3):** four more books joined 1 Enoch,
> each a companion text in the same way: Jubilees (Charles, 1917), the
> Testament of Solomon (Conybeare, 1898), and from M. R. James's
> *Apocryphal New Testament* (1924) the Gospel of Nicodemus and the
> Apocalypse of Paul (DATA.md). Nicodemus and Paul are New Testament books,
> so they sit after Revelation. Conybeare and James number paragraphs, not
> verses, so the Testament and Paul are one chapter each. "Beyond the canon"
> (`src/lib/companions.ts`) now links the canon to all five: Genesis 6 is
> retold in Enoch and in Jubilees, Mastema asks for Isaac in Jubilees as the
> Satan asks for Job, Asmodeus at Tobit 3:8 meets Solomon in the Testament,
> and Psalm 24's gates are the gates of hell in Nicodemus.

## Notebooks ("instances")

A **notebook** is a study: its own translations, shelves and notes. Example:
"Romans with Paul" (KJV + WEB, Protestant) and "Apocrypha curiosities" (KJV
1611 Apocrypha only, kept apart from everything else).

```sql
notebook(id, title, created, translations JSON, shelves JSON, plate TEXT)
note(id, notebook, osis_start, osis_end, translation NULL, body_md, created, updated)
highlight(id, notebook, osis_ref, color_token, created)
tag(note, name)
```

- Stored in `notes.db` in the app data directory, separate from `bible.db`
  (the Bible can be rebuilt; your notes cannot). Plain Markdown bodies.
- A note is anchored to a verse range. `translation` is set only when the note
  is about wording ("KJV says *charity*, WEB says *love*").
- Each notebook opens as its own dockview layout: reading pane(s) per
  translation, notes pane, search pane. Layouts are saved per notebook.
- **Export** a notebook to a folder of Markdown files (Obsidian-friendly, with
  `[[John.3.16]]` links) so your study outlives the app.
- Backup: an automatic daily copy of `notes.db` (keep 14).

> **As built (notes version 2):** `notes.json` gained `memory` (verses learned
> by heart, scheduled by FSRS-4.5, `src/lib/fsrs.ts`), `plans` (reading plans
> followed, with the days read) and `deleted` (tombstones). With tombstones the
> file is a state-based CRDT: Notebooks, "Merge another copy" folds in a
> notes.json from another machine or a backup; newer edits win, deletions hold,
> plan days union, and merging is commutative and idempotent (`mergeNotes`,
> tested). This replaces the Automerge idea in IDEAS.md: no sync server, no new
> dependency, and the file stays plain JSON. A note about a translation's
> wording records that edition's content hash (`textHash`) and says so if the
> text changes. "Print illustrated" lays a notebook out for paper with the
> plates and paintings of each passage (`PrintNotebook.tsx`).

> **As built (notes version 3):** a note can cover separate runs of verses in
> one chapter: `start` and `end` hold the first run, `more` the rest
> (`spansOf`, `noteSpans`, `noteCovers` in `src/store/notebooks.ts`, tested).
> The reader picks verses like a file list (`pick` in `src/store/study.ts`:
> ctrl toggles, shift takes the run from the anchor, ctrl+shift adds it), and
> with more than one picked the verse panel becomes the passage panel. A
> selection stays within one chapter. Export (`ExportDialog.tsx`) takes the
> whole notebook, one book or one chapter, as one Markdown file, a file per
> book or a file per chapter, with the verses quoted in the notebook's main
> translation, or sends the same choice to Print illustrated.

> **As built (Studies for young men):** Topics, Studies (`src/lib/studies.ts`,
> `src/features/topics/Studies.tsx`) is a study finder for men around 18 to 25
> fighting temptation: eighteen struggles in four groups. The flesh: lust and
> pornography, drink and escape, laziness and screens, money and betting. The
> heart: anger, pride and comparison, bitterness and forgiving, guilt and
> shame, fear about the future, darkness and despair (which gives the 988
> line in its first lines). With others: loneliness, the tongue, going along
> and the fear of men, dating and marriage, fathers and family. Faith and
> calling: doubt, prayer and a cold heart, identity and purpose (2.3; the
> first eight came in 2.1, with fewer passages each). Ideas carry two to
> five passages, studies five to seven ideas and stories, and twenty
> readers' passages; `studies.test.ts` checks every reference against the
> KJV and every topic against OpenBible's list when the data is built. Each has hand-written ideas with
> their verses quoted and a question, the stories where Scripture shows it,
> the passages OpenBible readers vote for across its topics (merged by
> reciprocal rank), and a study walk seeded with every verse the study quotes.
> Passages written to young men sit beside every study. "Work through it in a
> notebook" makes a notebook with a note per question. The headings and
> questions are editorial, chosen by hand, shown as study notes, never as
> Scripture; every reference is checked by a test. Each struggle is also in the
> command palette.

> **As built (review fixes, 23 October):** notes draw their Markdown
> (`src/lib/markdown.tsx`, React elements only, never raw HTML) and become
> the text box on a click (`NoteBody`). The verse panel's "Beyond the canon"
> links the canon and 1 Enoch from a fixed table (`src/lib/companions.ts`):
> Jude 14-15 quotes 1 Enoch 1:9; Jude 6 and 2 Peter 2:4 echo 1 Enoch 10:4-6;
> Genesis 6:1-4 and 5:21-24 are retold in 1 Enoch 6 and 1. A place's or
> person's long verse list opens with the first mention and a chip per book.

## Study sheets

Choose **Create study sheet** from Notebooks, from the reader's passage panel,
or from the command palette. The reader carries over the displayed edition and
all selected verse runs. In the sheet editor, choose a title, template, passage,
paper size, and ornament placement. Separate runs remain visibly separated on paper. A
companion book is credited to its actual source.

The six templates cover passage study, wide-margin annotation, journaling,
cross references, group discussion, and Scripture plates. Journal and group
sheets can include explicitly selected notebook notes. Cross-reference sheets
include only the related passages checked in the editor. Group guides have a
separate field for each question, with room to add more. Each template can end
with a custom closing reflection and writing space. The sheet draft is
temporary. Printing does not write to a notebook.

**As built.** The preview and **Print or save as PDF** use the same page
model, with writing space and page numbers already laid out. The system print
dialog handles printing and PDF saving. See [the sheet specification](STUDY-SHEETS.md).

## Atlas, Daily and the interlinear

> **As built:** three study pages beyond the plan.
>
> - **Atlas** (`src/features/atlas`): an engraved map (sea ruled in fine lines,
>   land in the page colour) of every geocoded place, sized by how often it is
>   named; people with their family and every verse; a timeline of nine eras with
>   the conventional dates most study Bibles print, labelled approximate. The
>   verse panel lists the people and places a verse names.
> - **Daily** (`src/features/daily`): the Daily Office for today from the 1979
>   Book of Common Prayer (the calendar is `officeFor` in `src/lib/lectionary.ts`:
>   Year One from Advent before an odd year, Propers by the Sunday closest to
>   May 11 + 7n), the day's painting, four reading plans portioned by verse
>   count (`src/lib/plans.ts`), and verses by heart, prompted by their first
>   letters.
> - **Interlinear**: a reader mode (toolbar or palette) that sets the Hebrew or
>   Greek under each verse with transliteration and gloss, right to left for
>   Hebrew. The 66 books only; the deuterocanon reads plainly.
> - **Gallery** and **Look**: every picture in Bible order; Look shows one
>   picture full window beside its passage ("look, read, look again").

## The church year

> **As built:** the app's church year is the Roman (Catholic) calendar as kept
> in the United States (`romanDay` in `src/lib/liturgy.ts`), all of it rules:
>
> - **Seasons and days.** Advent from the fourth Sunday before Christmas;
>   Christmas Time to the Baptism of the Lord (Epiphany on the Sunday from 2
>   to 8 January, the Baptism the Sunday after, or the Monday when Epiphany is
>   the 7th or 8th); Ordinary Time counted from the Baptism and, after
>   Pentecost, back from Christ the King as the 34th week; Lent from Ash
>   Wednesday; the Triduum; Easter Time to Pentecost, with the Ascension on
>   the Seventh Sunday of Easter. Sundays follow the A, B, C cycle.
> - **Feasts.** The major days only: the solemnities and feasts of the General
>   Roman Calendar and the US feast of Our Lady of Guadalupe, no memorials.
>   Sundays of Advent, Lent and Easter, Holy Week, the Easter octave and the
>   Lord's solemnities outrank them; a solemnity or a feast of the Lord takes
>   an ordinary Sunday, another feast does not. Transfers: the Immaculate
>   Conception off a Sunday to the Monday, Saint Joseph out of Holy Week to the
>   Saturday before Palm Sunday, the Annunciation out of Holy Week and the
>   octave to the Monday after Divine Mercy Sunday, a fixed solemnity on the
>   Sacred Heart to the day before. Holy days of obligation by US rule (1
>   January, 15 August and 1 November not on a Saturday or Monday).
> - **Mass readings** on the major days and the Sundays of Advent are
>   references from the Lectionary's table, typed in by hand and numbered as
>   the King James Version numbers them; the words come from the translation
>   you read. `readingsFor` puts them before the Office's, so the day's
>   painting and Thread start from them.
> - **Daily** opens on the day (season, colour, cycle, obligation); in Advent
>   with an engraved wreath (`src/art/Wreath.tsx`, the rose candle hatched,
>   since art never takes the accent), from 17 to 23 December with the O
>   Antiphon (the Latin is ancient, the English a plain rendering made for
>   BibleLM, labelled so) and its verses.
> - **Art and the verse of the day.** A feast's plate leads Home
>   (`seasonalHero`; eleven feast heroes were added to `scripts/art/heroes.mjs`)
>   and a feast's painting leads Daily. In Advent, Christmas Time, Lent, the
>   Triduum and Easter Time the verse of the day comes from that season's list
>   (`SEASON_VERSES` in HomeView.tsx: his coming, birth, death, rising).
> - **The Daily Office** stays the 1979 Book of Common Prayer's, labelled as
>   such; only the day's name changed calendars.

## The Library

> **As built:** not in the original plan. Catechisms, confessions and theology
> by tradition, read beside the Bible and never as it.
>
> - **Built, not fetched.** `pnpm data:works` (`scripts/data/works.mjs`)
>   downloads and parses every work offline into `public/data/works`; the app
>   makes no new network call. Install and Remove choose which works sit on
>   the shelf; installing loads every part once and the list is kept in
>   `biblelm:works` (`src/store/works.ts`).
> - **A page of its own.** The Library page is the store and the shelf at
>   once: every work by tradition, yours first in each, as a card with its
>   tradition, date, translator, size and licence and a few lines of the text
>   itself. The builder ships that taste in the catalogue (`preview`, from a
>   passage each work names, such as the Shorter Catechism's first question),
>   so a work reads a little before it is installed. An installed card opens
>   the reader: a contents column, a part at a time (the Summa is 24 parts,
>   about 14 MB). Every action is in the palette ("Library: install", "read",
>   "remove"). It began as a chapter of Settings; it moved here so the books
>   are browsed where they are read.
> - **Public domain only.** The Catechism of the Catholic Church (1992) belongs
>   to the Libreria Editrice Vaticana, so the Baltimore Catechism stands in for
>   it. The Westminster Confession is the 1690 text the Scottish Parliament
>   ratified, as Wikisource has it whole. The 1662 Book of Common Prayer is
>   left out for now (Crown rights in the UK); the Articles come from the
>   American 1863 book.
> - **The kit's catalogue.** The page is built from `@nexis/design`'s
>   Vitrine pieces, wrapped, not forked: a `Shelf` per tradition, a
>   `ProductCard` per work (`WorkCard.tsx`) whose media is a Garamond page
>   of the preview, `CardBadge` for Installed, `PriceTag` for size, and
>   `FilterPanel` with `ActiveFilters` for tradition, shelf and century,
>   beside a search over title, author, translator, gist and date. Where the
>   kit fell short (labels in `ActiveFilters`, a price that is not money, a
>   fixed title size) is recorded as Nexis findings, not patched here.
> - **Read's tools in the reader** (`WorkReader.tsx`): pick a paragraph or
>   a run, then highlight, copy with its place, or note it (the panel is
>   VersePanel's `PANEL`); bookmark a section; find across every part; text
>   size and reading face. An anchor is `{work, part, section, para, end?,
>   quote, label}`: `resolveAnchor` trusts the index while the paragraph
>   still opens with `quote`, and looks for the quote if a rebuild moved it.
>   They live in `notes.json` as `workNotes` and `workMarks` (VERSION 4).
> - **Eight shelves, sixteen works.** The early Church, Catholic, Lutheran,
>   Reformed, Anglican, Orthodox, Baptist and Methodist. Each builder checks
>   its counts (the Summa's 512 questions and 99 of the Supplement, the
>   Imitation's 25, 12, 59 and 18 chapters, Wesley's 141 sermons) and throws if
>   its source has changed. The Rule of St Benedict (Verheyen, 1949) is
>   public domain in the United States by non-renewal; its card says so.
> - **Not offered,** for want of a clean public-domain English text: the
>   Formula of Concord (only an ad-laden transcription), the Confession of
>   Dositheus and the Racovian Catechism (scans only), the Philokalia and
>   Schleitheim (English translations still in copyright), the Savoy
>   Declaration (no source found) and the 1928 American Prayer Book (rights
>   unclear).

## Study flows to build first

1. **Read**: open a chapter, scroll, tap a verse for its cross references,
   notes and other translations.
2. **Topic study**: type "forgiveness" → Nave's topic verses + semantic
   neighbours ([ML.md](ML.md)) → add the good ones to a notebook.
3. **Compare**: one verse across all enabled translations, with word-level diff.
4. **Word study**: tap an English word → Strong's lemma → every verse using
   that lemma.

> **As built (Scripture in the works):** the works' citations are found by
> rule in their text (`src/lib/workRefs.ts`: a book that resolves to one
> book of the canon, then chapter and verse, Roman chapters read too), about
> 13,000 across the Summa, Heidelberg, Augsburg, Helvetic, 1689, Wesley,
> Philaret, Benedict and the Imitation. Five works print none (their sources
> dropped the footnotes). The reader makes each live (`Cited.tsx`); the verse
> panel's In the Library section reads an index built once from the
> installed works, showing the answer a line of proof texts proves.

> **As built (the confessions side by side):** `src/lib/articles.ts` maps 21
> topics to each confession's article by its own heading (the shortest
> heading that answers the topic's pattern, so "Of Baptism" wins over "Of
> Sin after Baptism"); the Heidelberg, headed by Lord's Day, is mapped by
> hand. No ranking is involved: a confession without an article on the topic
> simply has no column.
