# Study sheets: implementation plan

**Status: implemented.** Study Sheets adds a printable study sheet generator to BibleLM. A reader can choose a passage, arrange it for a particular kind of study, preview the pages, and use the system print dialog to print or save a PDF. The generator runs offline and works without a notebook.

## Where it lives

Place **Study sheets** inside Notebooks as a view available even when no notebook exists. It complements the existing notebook export, which prints or exports a notebook's saved notes. Do not replace that workflow.

Offer two ways in:

- **Notebooks:** Create study sheet opens the generator with controls to choose a passage.
- **Reader passage panel:** Create study sheet opens the generator with the selected chapter, verses, and translation already filled in. Preserve separate runs of verses.

Add the actions to the command palette. A sheet does not create or change a notebook unless the reader explicitly chooses a feature that does so. Including existing notes is opt-in and read-only.

## Generator

Provide a live, paginated preview alongside controls for:

- Study title, editable and set in EB Garamond.
- Template: Passage study, Wide margin, Study journal, Cross references, Group guide, or Scripture plate.
- Translation, book, and chapter.
- Individual verses and ranges, including gaps, for example `9-13, 16-21`. Indicate omitted verses in the sheet so separate passages are not mistaken for continuous text.
- US Letter or A4 paper.
- BibleLM's dithered vine or fleuron at the top left or bottom center, and a cross or crucifix in the upper-right corner.
- Template-specific content, including optional notebook notes, selected cross references, and individually editable group questions.
- An optional closing reflection or open-ended question with writing space on every template.

Show the title, selected reference, and translation at the top of the sheet. Use EB Garamond for the title, Scripture, prompts, and page numbers. Keep type at a comfortable print size rather than shrinking it to fit. The footer contains a page count at the bottom margin, without a repeated passage reference or separator under the ornament. Leave enough room for the symbol and writing areas; artwork must not cover text.

The prototype established the visual direction, not a fixed layout or pagination algorithm. Dither the existing BibleLM ornaments in ink, never in the accent color. Reuse the art and font assets already shipped with the app, and keep the printed page legible in black and white.

## Templates

1. **Passage study:** Scripture followed by observation, interpretation, and application prompts with writing space.
2. **Wide margin:** Scripture with generous annotation space beside it and space for additional notes.
3. **Study journal:** Scripture, optional selected notebook notes, and space for reflection and prayer.
4. **Cross references:** The selected passage and user-selected related passages, with space to record connections. Label each passage and translation clearly.
5. **Group guide:** Scripture, editable discussion questions, and room to write. Do not include private notebook notes unless explicitly selected.
6. **Scripture plate:** A more decorative presentation of the selected Scripture, still readable and capable of continuing to additional pages.

Long passages and writing areas continue to further pages. Never truncate verses or force a passage onto one page by making the type too small. Print only the explicitly selected verses; preserve their original order, wording, numbers, and translation. If a translation does not contain a selected passage, explain the problem and ask for another selection rather than substituting text silently. Companion texts retain their source credit where applicable.

## Implementation

1. **Passage model and validation.** Reuse the reference, translation, and span helpers in `src/lib/canon.ts`, `src/lib/bible.ts`, and `src/store/notebooks.ts` where they fit. Represent selected verses as ordered, non-overlapping runs within one chapter, matching the reader's current selection. Normalize overlaps, reject invalid or unavailable verses, and use the translation's actual text and source metadata.
2. **Entry points and state.** Add the generator to `src/features/notebooks` and wire its Notebooks and reader entry points through the existing app navigation and command palette. Pass an initial selection from the reader without requiring a notebook. Keep draft settings in local UI state unless persistence is deliberately designed; avoid a notes schema migration for this feature.
3. **Template and page rendering.** Create a shared print document model and render the preview and print output from the same content. Give each template its own layout while sharing typography, paper dimensions, margins, headings, ornament rendering, and footer treatment. Use the existing `Ornament` artwork and the app's bundled fonts. Respect chapter-specific art placement and provenance rules if passage illustrations are added later.
4. **Pagination.** Allow Scripture, annotations, and questions to continue across pages, with usable writing space and stable headers or labels. Page breaks must not lose or repeat content. Investigate a dependable way to calculate page numbers and totals in both preview and printed output: browser print engines differ, so verify the chosen approach in supported desktop environments instead of assuming print CSS exposes a reliable total.
5. **Print and PDF.** Reuse lessons from `PrintNotebook.tsx` and the existing print styles, while keeping notebook export intact. Wait for the bundled fonts and artwork to be ready before opening the system print dialog. Label the action **Print or save as PDF**; PDF saving happens in that dialog. Study features must work in the browser and Tauri without Python, a backend service, or a network call.
6. **Documentation.** When implemented, record the actual design and any changed decisions in `docs/STUDY.md` and `docs/DESIGN.md`, tick the milestone in `docs/ROADMAP.md`, and add an Unreleased entry to the changelog.

## Acceptance checks

- Start from Notebooks without creating a notebook, and from a selection in the reader. The reader's translation and all selected runs carry through.
- Validate single verses, a range of more than ten verses, multiple separated runs, overlaps, invalid references, and passages unavailable in the chosen translation. Check text and attribution against the verse store, including companion texts.
- Preview all six templates with short and long passages, long study titles, optional notes, selected cross references, and editable questions. No private notes appear unless selected.
- Check both paper sizes, multiple pages, page counts, writing space, text wrapping, readable type, art placement, and bottom margins. Compare the preview with actual print or saved PDF output in supported browser and Tauri environments.
- Verify the app's offline fonts and ornament assets load before printing, and check the result in black and white. Test loading and print failures without losing the draft.
- Run the relevant focused tests, `pnpm typecheck`, and `pnpm test`; perform a browser smoke test. Follow the repository's build restrictions and leave Rust release builds and `cargo test` to CI.
