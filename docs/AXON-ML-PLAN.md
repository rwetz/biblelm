# Axon and BibleLM ML milestones

**Status: retired in 2.4.** The Lab's GPT was removed, and with it every Axon route; this plan is kept as history. Passage connections, motif trails and the retrieval workshop (A6 and the future-work passes) were study features and stay.

**Former status: integrated in source. Managed provisioning awaits a released Axon build.** BibleLM is the proving ground for Axon's
local text-model capabilities. Axon becomes the primary Lab engine, while
study features remain usable offline without Axon, Python, or a backend. The
machine finds real, referenced passages; generated text stays labelled in the
Lab. This plan does not add hosted generative commentary.

These milestones are independently reviewable. Axon work belongs in its own
repository and releases; BibleLM consumes a pinned, verified release once the
required capability ships. Do not assume that the local Axon checkout is a
published release. Update this plan's as-built notes and the roadmap as work
lands.

## As built

- **A1:** the Lab probes `axon env`, prefers a capable Axon, and saves the
  selected run and checkpoint. Set `BIBLELM_AXON` to a build of the accompanying
  Axon changes (commit `c9f7bfd`), or put the binary on PATH. On macOS, the standard Homebrew
  binary directories are also searched. The release workflow now builds
  an Apple Silicon asset. In-app provisioning and pinned hashes are pending
  until compatible release artifacts are published and verified.
- **A2–A3:** Axon trains from bundled translations and can generate and inspect
  from the same checkpoint. Surprise accepts a single verse in the run's
  translation. Whole-corpus surprise and PyTorch/ONNX import/export stay in
  the legacy Lab. The Axon model view exports native checkpoint folders to
  `runs/axon/exports` under the app data directory and imports a dropped
  export after Axon validates its weights.
- **A4–A5:** open **Lab → Model** (its Portrait view) or the command palette's **Model portrait (Axon)**.
  The portrait, attention, predictions and validation history come from
  the selected model or the active run. Axon saves first, last and best
  checkpoints, with corpus and tokenizer fingerprints and split metadata.
  Checkpoint comparison uses the same phrase. The holdout lesson verifies
  the bundled corpus fingerprint and skips normalized duplicate lines.
  **Book-grouped split (as built):** Axon still cuts a contiguous tail
  (`floor(n * (1 - val_split))` characters in `text.rs`), so the Lab writes
  the corpus with 19 low-parallel books moved to the end (Ruth, Job,
  Ecclesiastes, the Song, Lamentations, eight minor prophets, Galatians,
  Philippians, Titus, Philemon, James, 1 John, Jude; `src/lib/holdout.ts`)
  and passes the `val_split` that makes the cut fall exactly between them.
  On by default for new Axon runs (Training, *Hold out whole books*); no
  engine change. In the KJV that holds out 5.9% of the characters, 2,577
  lines. The lesson recognises either split by fingerprint and audits
  leakage: 2 held-out lines repeat a training line word for word and 24
  share most of their five-word runs with one (the WEB: 2 and 20). It
  reports these rather than claiming memorization. A run trained before
  this keeps its contiguous split and says so.
- **A6:** the verse panel lists shared wording, similar meaning and sourced
  cross references. The [offline retrieval benchmark](evals/retrieval-offline.md)
  records recall and ranking results across the historical and held-out sets.
- **Future work, first pass:** *Search by example and counterexample* is
  Topics, Walk, **Like one, unlike the other** (palette: *Search like one
  verse, unlike another*): the query is the first verse's embedding minus
  0.35 of the second's, renormalised, over the enabled shelves
  (`contrast` in `src/lib/semantic.ts`). 0.6 overcorrected in spot checks
  (Isaiah 53:5 against Leviticus 16:21 drifted to Genesis 41:13); 0.3 to 0.35
  kept 1 Peter 2:24 and Isaiah 53:4. *Parallel passage discovery* is a
  **Side by side** view on each passage connection, with the meaningful
  words the two verses share marked by rule (`src/lib/parallels.ts`) and
  labelled a possible parallel.
- **Future work, second pass:** *Motif trails* are Topics, **Trails**
  (palette: *Follow a motif through Scripture*): the word itself (one-word
  motifs, ranked by how much of the verse it is, 60 kept), meaning search
  and the topic index's votes, fused, the 40 strongest set in canonical
  order; the reader ticks what belongs and saves it to a *Trail: motif*
  notebook, one note per verse tagged `trail` and the motif, skipping verses
  already there (`src/lib/trails.ts`). *Notebook rediscovery* is the verse
  panel's **From your notebooks**: on request only, your notes on the
  verse's neighbours (top 80 by meaning across every shelf, 30 cross
  references out, and links in from the verses your notes sit on), notes
  on the verse itself left out (`src/lib/rediscover.ts`). It reads notes and
  never writes them.
- **Future work, third pass:** the *Interactive retrieval workshop* is the
  last of the Lab's **Lessons** (palette: *Lab: Retrieval workshop*). It runs
  the study app's own finders in the browser: exact search, meaning
  search (with the app's context smoothing, so its lists can differ a
  little from the offline bench, which scores raw similarity), topic votes
  and their fusion, each to depth 20, on a benchmark case in its own
  translation and shelves, or on the reader's question with no labels.
  Passages are set in one table with each finder's rank, labelled verses
  marked, and labelled verses no finder reached listed (`src/lib/workshop.ts`).
  The questions and held-out cases moved to `src/lib/benchmark.ts`, shared
  with `scripts/bench`; six where the report shows the finders disagreeing
  are offered first. Still open: tokenizer comparison, whole-corpus
  surprise and GPT ONNX export, which need a text-capable Axon release
  (the latest published is v0.9.0).
- **The Lab in four rooms (as built):** the eight rooms were folded into
  Corpus, Training, Model and Lessons. Model is the selected run: the run and
  checkpoint pickers head it, with Portrait (the Axon showcase, or the legacy
  model card for a Python run), Generate and Inside as views under them, so
  one selection serves all three. Lessons holds Zipf, the Bible codes and the
  retrieval workshop, none of which needs a run. Palette commands and the
  `biblelm:lab-tab` event still accept the old room names (`placeOf` in
  `LabView.tsx`).
- **The front page and the About pages (as built):** the first room is now
  only the Lab's front page: the plate filling the window, the rose and
  title over it, and the rooms. The translations picker heads Training
  (`lab-corpus`; the old `corpus` place lands there), and the facts that
  were in the Corpus room (the alphabet, the reading figures, the text as the
  model reads it, BibleLM beside GPT-3) are Settings, About, **The KJV
  model** (`KjvModel.tsx`, from the study app's own KJV, so it works in a
  browser). Settings, About, **Axon** (`AxonShowcase.tsx`) presents the
  engine: its figures (from Axon's README, Cargo.toml and source), what it
  does, the path a run takes, and a link to the whitepaper, which is not
  written yet (`AXON_WHITEPAPER`; the page says it is forthcoming).
- **A7:** deferred. The two evaluation sets favor different methods and the
  held-out set is too small to support training and independently validating
  a learned ranker.

## Baseline and integration contract

Before this work, the Lab selected Python by default; it detected Axon 0.11 or newer by
version, could train and generate through it, and selected generation's engine
from the latest-run timestamps. Inspection always invoked Python, while the
model/export interface is oriented around Python checkpoints and ONNX. Axon
documents a character GPT, a best checkpoint, and protocol-driven training
and serving; its ONNX exporter currently covers tabular MLPs, not GPTs. The
study app's existing embeddings run separately in a browser worker.

Use a versioned, machine-readable Axon capability report and explicit run
references, rather than inferring every capability from a version number.
A run reference identifies engine, project, run ID, checkpoint, corpus and
tokenizer identity where available. Every Lab action must target the selected
run or clearly report why it cannot. Missing capabilities, older Axon versions,
failed downloads and legacy Python runs get actionable states; never silently
inspect or generate from a different run. Keep protocol parsing bounded and
versioned, and route Tauri calls through `src/lib/backend.ts`.

## A1. Reliable Axon-first Lab

**Axon:** publish the text-capable engine through the normal release process;
expose protocol and text capabilities in `axon env`, including supported
checkpoint formats and operations. Preserve compatibility with existing
clients and saved runs.

**BibleLM:** resolve a pinned, checksum-verified platform release, support an
explicit local override, and report availability and capability separately.
Make Axon the default when its text capabilities are present. Add a run picker
and persist an explicit selected run; training, generation, inspection and
model details use that identity. Preserve existing Python runs as selectable
legacy runs and keep Python as a fallback until the parity gate in A3. Show
unsupported operations honestly, including GPT ONNX export, rather than
claiming the Python export applies to Axon. No automatic conversion between
incompatible checkpoints.

**Done when:** clean desktop setups on supported platforms can install or
locate the verified engine, train and generate from the selected Axon run,
and restart without changing the selection. Tests cover missing, older and
incompatible engines, verification failure, mixed-engine runs and legacy
selection. Browser study features and the browser Lab fallback still work.

## A2. Inspect the model actually selected

**Depends on A1.** Add a versioned Axon inspection operation for bounded text:
attention by layer and head, per-position loss and logit-lens top candidates;
also score supplied passages for per-character surprise. Return model,
checkpoint and tokenizer identity, context truncation and defined error states.
Stream or batch corpus scoring with progress and cancellation, and bound
request size and memory. Attention is a visualization of model behavior, not
a proven explanation of its reasoning.

Wire the existing Inside views to the selected engine and its capabilities.
Keep the present Python implementation for legacy Python checkpoints. Use
the selected corpus and real references for passage scoring rather than
silently assuming KJV; identify unsupported corpus formats. Do not put model
scores or timings in study-facing views.

**Done when:** a small fixed model has matching Axon forward logits, attention,
layer predictions and loss against a trusted reference within documented
numeric tolerances. Tests cover truncation, unknown characters, cancellation,
malformed requests and model identity. An Axon-trained run supports both
Inside views without Python; a legacy Python run still opens correctly.

## A3. Model lifecycle and Python parity

**Depends on A1–A2.** Inventory every Lab operation, including corpus setup,
device reporting, training control, generation, model details, import/export,
and inspection. For each, implement an Axon route or label it as a legacy
Python-only operation with a clear explanation. Provide run metadata and
native checkpoint import/export with format validation and provenance; never
imply that Axon GPT checkpoints are PyTorch or ONNX files. Investigate GPT
ONNX export as a separately scoped Axon milestone only if there is a tested
consumer; until then keep the existing Python export explicitly legacy.

**Done when:** an Axon-only desktop can complete the documented Lab journey
from corpus selection through training, generation, inspection and native
checkpoint handoff without Python. Test restart, cancellation, missing data,
corrupt checkpoints and unsupported capabilities. Document all remaining
legacy-only functions. Only after this gate may the UI stop offering Python
as a normal new-run engine; existing Python data remains accessible or has a
documented, tested migration path.

## A4. Axon showcase in the Lab

**Depends on A1–A2.** Create a dedicated, prominently accessible Lab experience
that showcases Axon by name and makes its actual text-model work visible. The
name is appropriate here because the user explicitly wants an engine showcase;
study-facing screens keep the existing rule against naming the machine. Use
the selected run and its reported architecture, capabilities and inspection
data, never a fabricated model diagram presented as a live reading.

The experience should feel like an instrument for exploring a model:

- **A model portrait:** an explorable diagram of the selected run's tokenizer,
  context, transformer layers and prediction head. Selecting a layer opens
  the corresponding inspection view; unsupported details have a clear state.
- **Follow a passage:** enter a short phrase and step through its characters,
  attention patterns and layer-by-layer predictions, using A2's bounded real
  inspection results. Keep the source text legible and generated predictions
  distinct and labelled.
- **A living training view:** connect the existing training events and loss
  history to a restrained visual of progress through a run. Show a truthful
  idle, paused, completed or disconnected state, and never animate simulated
  training when no events are arriving.
- **Compare checkpoints:** once A5 lands, let a reader scrub between saved
  checkpoints and see how predictions change on the same passage. Before
  then, hide or clearly mark this as unavailable.

Design the visuals in BibleLM's existing Nexis themes and art language, with
tokens, one accent and the command palette action. The showcase is a Lab
surface, not a layer over Scripture. Favor readable diagrams and meaningful,
interruptible transitions over decorative motion; support keyboard operation,
reduced motion, narrow windows and a static fallback. Respect the UI rules on
scores, timings and user-facing text; provide accessible descriptions for
visual relationships. Avoid implying attention proves why a model responded.

**Done when:** a user can open the showcase, select an Axon run, explore its
actual architecture and a real inspection result, and follow a training run
through all reported states. Test absent and unsupported engines, old and
legacy runs, cancellation, small screens, keyboard and reduced motion; verify
that visual state follows recorded events and that browser fallback is clear.

## A5. Reproducible experiments and checkpoint comparisons

**Depends on A3.** Axon records the configuration, seed, engine and protocol
versions, device/backend, corpus and tokenizer hashes, split definition and
checkpoint identity. Save a small configurable, bounded set of checkpoints
in addition to the best, with retention limits; do not change the meaning of
existing best-checkpoint consumers. A seed does not guarantee identical GPU
results. Support evaluating selected checkpoints on the same held-out text.

BibleLM compares two runs or checkpoints with their settings, curves and
predictions on the same real passage. Clearly label generated samples and show
the source passage separately. Offer a memorization lesson comparing training
and held-out passages, with a disclosure that repeated and parallel passages
can leak across splits; use book- or passage-grouped splits and audit duplicate
overlap before drawing conclusions. Never upload notebooks or private text.

**Done when:** two checkpoints can be selected after restart, their metadata
and predictions are correctly attributed, storage limits are honored, and a
fixed evaluation fixture reproduces within stated tolerances. Record split
and leakage checks with the lesson; make no claim of proof of memorization.

## A6. Passage connections and a retrieval workshop

**Can start independently of A1; uses the existing local embedding worker.**
Add a passage-neighborhood view to the verse panel, with distinct evidence
for shared wording, semantic neighbors and sourced cross-references. Each
result links to a real passage, honors enabled shelves and translation
availability, and indicates when several methods found it. Similarity is a
candidate connection, not proof of an allusion or interpretation. Add the
action to the command palette and make the view usable without Jev or Axon.

Extend the existing shadow benchmark into a repeatable offline comparison of
exact, semantic, topic and fused retrieval. Report candidate recall as well
as ranking metrics and per-query failures. Preserve the existing 30 questions
as a historical baseline, and add a separately held-out, hand-labelled set
covering multiple genres, paraphrases, references, translation differences and
enabled shelves. Evaluate optional Jev separately, with its network/key
requirement and model version recorded. Nine of the historical questions had
no labelled passage in the semantic top 20, making candidate recall a useful
first target.

**Done when:** evidence links and shelf filtering have deterministic tests,
the view works offline, and a recorded evaluation reports results and failure
cases on both the historical and held-out sets. Do not assert an improvement
until measured against the same candidates and labels.

## A7. Optional Axon ranking experiment

**Depends on A5–A6 and sufficient independent labels.** Test an Axon tabular
model on query/passage features such as lexical overlap, semantic similarity
and sourced graph signals. Split by question, reserve a final test set, avoid
label and feature leakage, and compare against the existing fusion baseline.
Measure ranking quality, candidate recall, latency and model size. Axon's
current tabular models may be used as an initial pointwise experiment; a
dedicated ranking objective is a separate engine decision, not a prerequisite.

**Done when:** the reproducible experiment and error analysis are recorded.
Ship a local ranker only if the held-out results justify its complexity and
it respects the offline, shelf and citation rules. Otherwise retain the
baseline and document what was learned.

## Future work

The release priority is a verified Axon distribution that BibleLM can pin and
install. The evaluation priority is a larger independently labelled question
set, including paraphrases, translation differences and less commonly used
shelves. Use it to decide whether the ranker experiment in A7 is justified.

| Idea | First useful version |
|---|---|
| Motif trails | Pick a motif such as wilderness or covenant. Review candidate passages in canonical order, then save the passages you choose to a notebook. |
| Parallel passage discovery | Propose parallels by meaning and show passages side by side with matched words highlighted. Preserve the source references and label the relationship as a candidate. |
| Search by example and counterexample | Choose a passage to search around and optionally one to move away from. Return referenced verses from the enabled shelves. |
| Notebook rediscovery | With opt-in, surface relevant saved verses and notes beside the current passage. Process notes locally and preserve their backup and migration rules. |
| Interactive retrieval workshop (built) | Show the actual passages returned by exact search, meaning, and topic votes for a benchmark question. Use the offline report to choose examples where the methods disagree. |
| Tokenizer comparison | Compare Axon's character model with a subword model on the same corpus and splits, with matched training budgets and held-out measurements. |
| Stronger holdout design | Split Scripture by book or related passage groups and audit duplicate and parallel text across splits. Evaluate saved checkpoints against the same fixed examples. |
| Whole-corpus surprise | Score passages in batches using the selected model and translation, with progress and cancellation. Link examples back to the source text. |
| GPT ONNX export | Scope it once a consumer needs it. Confirm that its logits match Axon's native output on a fixed fixture. |
