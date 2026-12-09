# BibleLM 2.4.0: a critic's pass

Tested on the installed Windows release (fresh install, Jev key in the
keychain), 2026-12-09. Ratings are out of 5. Bugs are numbered in order of how
much they hurt; each has the cause where I found it.

## Bugs

All fifteen are fixed under Unreleased in CHANGELOG.md (2026-12-09).

| # | Where | What happens | Cause |
|---|---|---|---|
| 1 | Topics, Map | Shows a developer message to users: "The map is built with the semantic index: run pnpm data:embed. (/data/map.u16: missing (200))". The tab never works in the release. | The file *is* in the installer. Tauri serves an unknown extension (`.u16`) as `text/html`, and the kit's `fetchData` rejects any non-HTML path served as HTML. `xrefs.bin` works because `.bin` is served as octet-stream. Fix: rename to `map.bin` (or fetch binaries without the HTML check). Also never show `pnpm` commands outside dev. |
| 2 | Notebooks, New notebook | The dialog overflows: fields flush to its left edge, the right half (WEB, Douay-Rheims, Vulgate, the Create button) off-screen, a horizontal scrollbar. A new user cannot make a notebook. | The cover-plate row (`flex overflow-x-auto`, 24 plates) has no `min-w-0` in a grid child, so it sets the dialog's width. Add `min-w-0` to the field container. |
| 3 | Home | The search box is not drawn on first launch: four chips float under the picture with nothing above them. It appears after a resize or once typed into. | The glass field misses its first paint (it measures before layout settles). |
| 4 | Settings, About | Still says BibleLM is "a small language model trained from scratch on Scripture". | Missed in the GPT removal. Also: About shows no version number. |
| 5 | Lab, Bible codes | A one-letter word shows "0 found" beside "chance predicts about 61,877,046". | `findEls` refuses words under 2 letters, `expectedEls` does not. Also hits stop at 200,000, so a short word with a big skip looks *rarer* than chance, the opposite of the lesson. Require 3+ letters and say when the count was capped. |
| 6 | Read, toolbar | With Parallel on, the Interlinear button toggles "pressed" but nothing changes. | Parallel wins silently in `ReadView` (line ~154). Disable the button, or say "Interlinear needs one translation". |
| 7 | Read, verse panel | Connections list "Shared wording: believeth in me" but Side by side marks only "believeth" (and misses live/liveth). Phrases cross punctuation ("life he that"). | Two different matchers (phrases vs stems). Mark the phrase; split phrases at punctuation. |
| 8 | Lab, Zipf | The "times used" axis label sits on top of the rank-2 point. | Label placed inside the plot area. |
| 9 | Topics, Walk | The Walk box and Connect's first box share one value: typing in one changes the other. Prefilled "John 3:16" looks like a placeholder, so typed text is appended to it. | Shared state; use placeholders, not values. |
| 10 | Settings, Jev | "Where Jev is used" omits the answer box ("Where Scripture speaks to this"), which calls Jev on every question. | List out of date. |
| 11 | Search | The Jev rerank is labelled "Closest first" with a filter icon (Settings calls it "Rank with Jev"); it reads as a sort menu, and once pressed it disappears with no way back. | Label and affordance. |
| 12 | Study sheets | Verses "40-999" in John 11 (57 verses) is rejected outright instead of trimmed to 40-57; "abc" is ignored silently. | Strict range check. |
| 13 | Topics, Structure | Shows a score ("17 points above the passage's average likeness"), against the no-scores rule. | Copy. |
| 14 | Install | The install folder still holds `python/` from older versions. | NSIS does not remove old resources; add a cleanup step. |
| 15 | Palette | Typing a reference ("John 11:25") gives "Nothing in BibleLM matches". | The palette does not parse references. |

## Ratings

### Machine features

| Feature | Rating | Verdict |
|---|---|---|
| Jev answer box ("Where Scripture speaks to this") | 5 | The best thing in the app. Three verses, the answering words marked, right every time I tried. |
| Jev query reading (exact / theme / story / question) | 4.5 | Correct on every query. The emblem is subtle enough to ignore and clear enough to trust. |
| Search by meaning, themes | 4 | "Forgiving someone who hurt me" gives Matthew 6:14, Mark 11:25, 2 Cor 2:7. One stray. |
| Search by meaning, stories | 2 | "The woman at the well": two verses of John 4, then Proverbs' strange woman and Jael. A story should open the passage. |
| Jev rerank | 4 | Real improvement (Ephesians 4:32 to the top, strays drop). Let down by its label (bug 11). |
| Verse panel: Jev reading + reordered cross references | 4 | "Teaching" on John 11:25, John 3:36 first. Quiet and useful. |
| Passage connections | 3.5 | Now ranks John 11:26 first. Side by side is cramped in the panel and marks the wrong words (bug 7). |
| Study walk | 4.5 | Psalm 23:1 walks to John 10:11, Isaiah 40:11, John 10:27, Rev 7:17. Exactly right. |
| Connect two passages | 4.5 | Ps 23:1, Heb 13:5, Isa 41:10, Ps 46:1, Gen 22:14 "Jehovah-jireh". A small sermon. |
| Scripture map | 0 | Broken in the release (bug 1). |
| Structure (chiasm finder) | 2 | An unlabelled heatmap and trivial four-verse "mirrors". Needs axes, hover, and a better example. |
| Echoes | 2.5 | Swamped by stock phrases ("the angel of the Lord appeared"); one NT verse listed three times. Group by NT verse, drop formulae. |
| Words | 4 | Ecclesiastes' fingerprint and the company "grace" keeps are both good reading. |
| Links | 3.5 | The arc diagram is beautiful; the communities list under it is dry. |

### The Lab

| Room | Rating | Verdict |
|---|---|---|
| Front page | 3 | Handsome, but the rooms are four unlabelled icons at the window's far edge; nothing on the page says what is inside. When the plate is a John Martin painting the lede sits on top of it. |
| Zipf's law | 2 | One static chart and a word list. No hover, no translation choice, and the Moby-Dick comparison the text promises is not drawn. Bug 8. |
| Bible codes | 3.5 | The honest side-by-side (Genesis 4,701 vs chance 4,703; Moby-Dick 6,067 vs 6,092) lands the point in one glance. Edge cases break it (bug 5). |
| Retrieval workshop | 4 | The one room that teaches something you cannot get elsewhere. Jargon-heavy; the boxed vs plain ranks have no legend; Jev, the best finder, is missing from it. |

Overall: the Lab without the GPT is a better Lab, but it is three exhibits, not
a place to play. It needs one thing you can *do* repeatedly.

### Study pages

| Page | Rating | Verdict |
|---|---|---|
| Home | 3 | Beautiful plate; the invisible search box (bug 3) undoes it on first launch. |
| Read | 4.5 | The core is excellent: parallel with the Vulgate lines up, red letter, the panel is rich. Three unlabelled toolbar icons. |
| Search | 4 | Fast, honest, and Jev makes it feel smart. Story queries are the weak spot. |
| Topics, Index | 3.5 | 6,712 topics in a plain list; fine as reference. |
| Atlas | 3.5 | A lovely engraved map you cannot zoom; Jerusalem's labels pile up. Picking a place does not move the map to it. |
| Gallery | 3.5 | Titles on dark paintings are nearly unreadable. |
| Daily | 4 | The Office over a painting is the right mood. Plans and By heart are clear. |
| Notebooks | 2 | Cannot create one (bug 2). The study sheet builder beside it is a 4. |
| Settings | 3.5 | Well organised and searchable. Developer mode and "Art on demand" are exposed to everyone; About is stale (bug 4). |

## Ideas worth building

1. **Ask Scripture, as a page.** The answer box is the best thing here; give it
   its own room. One question, the three verses Jev picks with their marked
   words, then "read around it" opening each in context. Keep everything
   labelled as found, not written.
2. **A Jev column in the retrieval workshop.** Show "Fused, then Jev" beside
   the other finders, so the Lab shows what the judgement adds. It already
   runs on the desktop.
3. **Stories open as passages.** When the query reads as a story, lead with
   the passage (John 4:5-42) as a card, then the meaning hits.
4. **Lab: a "guess the book" game.** Show a verse's word fingerprint (from
   Words) and let the reader guess the book; reveal Burrows' Delta's guess.
   One repeatable thing to do in the Lab.
5. **Zipf you can touch.** Hover a point for the word and its count; overlay
   Moby-Dick and a chosen book in two inks; drag a window to fit the slope.
6. **Bible codes: draw the grid big.** Let the reader click a find and see the
   letters laid out at that skip around the word, Genesis and Moby-Dick
   side by side, with "chance said N" beneath both.
7. **Atlas: zoom and fly.** Wheel and pinch to zoom; picking a place eases the
   map to it and rings it.
8. **Name the Lab's rooms on its front page.** Four short cards under the
   title (mark, name, one line), so the page explains itself.
9. **References in the palette.** "jn 11:25" offers "Read John 11:25" as the
   first command.
10. **A wider Side by side.** Open connections in a centred overlay with both
    verses at reading size, the shared phrase marked, and the arrows to step
    through the list.
