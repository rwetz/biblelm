# Passage Q&A

**Proposed for review.** Add a question box to the reader passage panel so people can ask about the verse or range they are reading. Keep the selected passage and its edition visible next to the answer.

## First version

- Add an **Ask about this passage** action for a single verse or several selected runs. Offer **What's the context?**, **Who's speaking?**, and a free-text field.
- For context, show a short study note using the book introduction and nearby verses when available. Make it clear when a cited verse falls outside the selection.
- For speaker questions, use explicit cues in the text and any edition markup. Cite the line that establishes the speaker. When the selection includes a change of speaker, identify the supported ranges. If the boundary is unclear, say so. John 3 is an example where editions can disagree about where Jesus stops speaking.
- For other questions, use the existing on-device semantic search to return a few relevant, verified passages in the selected edition. Label those results **Related passages**. When there is no directly supported answer, give the reader the evidence to explore.
- Put references beside the claims or passages they support. Clicking one opens the verse in the reader. Keep study notes visually distinct from quoted Scripture and preserve the source credit on companion texts.

## Data and scope

The initial feature works offline with the bundled Bible data and existing semantic model. The question and its context stay local. The app keeps a question open for the current selection and starts fresh when the passage or edition changes. It never changes saved notebook notes.

A later, separate option could produce a short explanation from those same sources and handle follow-up questions. Before enabling that option, review the local model, download and memory costs, and whether it can consistently support each claim with a cited passage. Keep any generated explanation clearly labeled.

## Checks before shipping

- Check explicit speaker changes in Job and the Gospels and uncertain quotation boundaries in John 3.
- Test multiple selected runs, different editions, missing verses, and companion sources.
- Verify that cited references resolve to the displayed wording, including references outside the selection.
- Test missing model files, weak results, and changing the selection while a question is running.
- Keep test fixtures for unsupported attributions and answers that should report uncertainty.
