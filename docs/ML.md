# ML strategy

> **As built (2.4): the GPT is gone.** An audit in December 2026 found the
> Lab's model wrote convincing King James pastiche that ignored its prompt
> and looped, could not run in a browser, and needed Python or an unpublished
> Axon on the desktop. Training, generation, inspection, the Python package,
> the Axon integration, the Rust workers and Jev's `judge` task were removed.
> The Lab keeps its lessons (Zipf, the Bible codes, the retrieval workshop).
> What stays of the machine: the local embedding model and Jev's bounded
> judgments (`route`, `rerank`, `verse`, `xref`, `answer`). Sections 4 and
> the Lab notes below are history.

**Principle: the machine finds, Scripture speaks.** Every ML feature returns
real verses with references. Nothing generated is ever shown as, or mixed into,
the text of the Bible. Generated text is always labelled.

> **As built (2.0):** embeddings use bge-small-en-v1.5 through transformers.js,
> both offline (scripts/data/embed.mjs) and in the app, where a Web Worker
> embeds queries and scans 36,822 int8 vectors; no `ort` in Rust and no Python.
> Jev handles query routing and reranking only; a book's genre is a lookup table
> in code. **No large hosted model is used, by choice** (see section 3). The
> Lab's inspection tools (attention, logit lens, surprise) are in
> `python/biblelm/inspect_model.py`. Axon now has the transformer (branch
> `text-gpt`, v0.11.0: `axon new text`, same shape as `model.py`, `serve`
> streams characters).
>
> **As built (offline):** the ONNX runtime is served with the app
> (`semantic.worker.ts` sets `wasmPaths`). Left alone, transformers.js fetches
> it from a CDN and search by meaning fails with no internet.
>
> **As built (1 Enoch):** the index now ends with 1 Enoch's 1,063 verses
> (37,885 vectors), embedded from Charles's text; they are searched only with
> the Pseudepigrapha shelf on.
>
> **As built (topic votes):** search by meaning fuses in the verses
> OpenBible readers vote for under the topics a query names (`votedVerses` in
> `src/lib/topics.ts`): a topic counts when every word of its name shares a
> stem with a query word, its passage scores are capped at 20 (a few
> one-passage topics score 100), and the two lists meet by reciprocal rank
> fusion, as exact and semantic search already do. Code chooses which
> topics count; nothing is generated.
>
> **Historical (M11):** the Lab drives Axon when it finds an `axon` binary
> (`BIBLELM_AXON`, else PATH) that is 0.11 or newer (`lab_engines` in
> `src-tauri/src/lib.rs`). Training: the Lab writes `runs/axon/train.toml` from
> its own settings (one Axon epoch is one eval interval of steps), runs
> `axon --nexis-protocol train`, and folds Axon's per-metric protocol events
> into the Lab's `train:metric` rows at each epoch. Generate uses whichever
> engine trained last, streaming characters from `axon serve`. PyTorch stays
> the default and the only engine for the inspection tools.
>
> **As built (M9):** the shadow evaluation (`scripts/bench/shadow.ts`,
> [evals/shadow.md](evals/shadow.md)) scores search's semantic top 20 against
> hand-labelled passages for 30 study questions, with and without Jev's
> rerank: MRR@10 0.32 to 0.55, nDCG@10 0.33 to 0.55, better on 16 questions
> and worse on 1. The rerank's request and decision live in
> `jev-contracts.ts`, so the benchmark runs exactly what the app does.

## Which model for which job

| Job | Best tool | Why not the others |
|---|---|---|
| Exact lookup, counts, phrase search | Code (SQLite FTS5) | Rules and arithmetic stay in code. No model. |
| "Verses about X", "verses like this one", topic discovery | **Local sentence-embedding model** | The real win. Small, offline, deterministic, cites everything. |
| Rank or tag candidates, yes/no "is this passage about X" | **Jev (TypeSafe)** | A bounded judgment over a short list: exactly what Jev is for. |
| Passage questions | Hand-written context, explicit speaker cues, and local semantic search | Answers cite the selected edition. Unclear speaker boundaries are shown as uncertain. |
| Learning how transformers work | **BibleLM's own GPT** (the Lab) | It is the best teacher and the worst oracle. Keep it in the Lab. |

### 1. Embeddings (do this first)

- Model: a small open sentence-embedding model exported to ONNX
  (`bge-small-en-v1.5` or `all-MiniLM-L6-v2`, 384 dims, about 30 to 130 MB).
- Precompute all verses once per translation (31,102 x 384, int8 quantised is
  about 12 MB). Embed passages too (sliding 3-verse windows), because single
  verses lose context.
- Query time: embed the query, cosine top-k, show results. Run in Rust with the
  `ort` crate (onnxruntime) so no Python is needed at runtime.
- Hybrid ranking: BM25 (FTS5) + embedding similarity fused with reciprocal rank
  fusion. Exact words still win when you type exact words.
- What it unlocks: topic search, "more like this", the Scripture map, chiasm and
  allusion finders ([IDEAS.md](IDEAS.md)).

### 2. Jev (bounded judgments)

Per the workspace rules: Jev ranks, routes and flags; it never writes text, and
the key stays out of the page: Rust reads it from the system keychain (saved in
Settings, Keys) or `TYPESAFE_API_KEY`. If neither is set, the feature hides
and the app says so once.

As built (2.2): Settings has a Keys section. A key typed there goes once to
`jev_key_save`, which stores it with the `keyring` crate (Windows Credential
Manager, macOS Keychain, Linux kernel keyring); `jev_key_source` tells the page
only where a key was found, never the key. The keychain wins over the
environment.

- **Route a query**: reference lookup, exact phrase, or topic? (Saves a wrong
  search mode.)
- **Rerank** the top 30 embedding hits for a study question, returning a
  relevance level per verse.
- **Tag** Nave's-style topics onto passages that the topical index misses, to
  build a richer topic graph offline. Store the tags with their source.
- **Flag** whether a found passage is narrative, law, poetry, prophecy, epistle
  or apocalyptic, so results can be grouped by genre.

> **As built (live readings):** routing runs as you type (120 ms after the last
> keystroke, once per query, cached) on Search and the Home box; it changes no
> results. On screen it is never named and shows no numbers: each reading is a
> dithered sigil that forms as far as it is sure (docs/DESIGN.md). The verse panel asks
> one per-verse choice (narrative, law, praise, lament, prophecy, teaching,
> prayer, list): a book's genre stays a lookup, this is the verse's own kind.
> Measured against the live API (jev-1.13.0): about 265 ms a call on a fresh
> connection, 130 to 165 ms on a kept-alive one, of which about 16 ms is the
> network. Rust keeps one shared client and opens the connection when it first
> checks for the key. It allows five tasks: `route`, `rerank`, `verse`, `xref`
> (cross references scored for closeness to the open verse, 12 in one call) and
> `judge` (the Lab's generated text scored for KJV style and sense; it is the
> machine judging the machine, never a judgment of Scripture). On Search the
> reading also orders the live result lanes and sets how far the lens plate
> resolves (`level` on `<Dither>`). The questions live in
> `src/lib/jev-contracts.ts`, shared with `scripts/bench/jev.ts`; results in
> [evals/benchmarks.md](evals/benchmarks.md).
>
> **As built (questions):** a sixth task, `answer`, answers a question by
> selection rather than generation. The eight passages nearest in meaning are
> cut into clauses in code; one call scores how well each answers (0 to 3),
> picks the clause that does, and picks one of ten hand-written notes on the
> text or `none`. Code keeps a note at probability 0.5 or more and passages
> at level 1.8 or more, best three. About 0.5 s; 5 of 5 right on the bench.
> Topic kinds are tagged the same way, offline (`scripts/data/topic-kinds.mjs`).

### 3. Passage questions in the reader

**As built:** the verse panel accepts a question about one verse or a
selection. Context uses short editorial notes where available and nearby
verses elsewhere. Speaker questions use cited dialogue introductions,
edition-specific words-of-Christ markup and a small set of notes for
known attributions and ambiguous boundaries. Other questions use the
existing local embedding model with the selected text as context, plus
matching words in the chapter. Sources open in the reader. These questions
run offline and do not store a chat or send the question to Jev.

#### No hosted large model

Decided 2026-10-20: BibleLM does not call Claude Opus 5.5 or any larger hosted
model. Commentary-style help would be the one feature that needs one, and it
is left out; the app's machine help stays small (a local embedding model, Jev's
bounded judgments, its own GPT in the Lab). Do not add a hosted generative call
without asking.

### 4. The Lab (BibleLM's own GPT) and Axon

The Lab keeps training, inference and export. Two upgrades:

- **Move training to Axon.** Axon (`nexis-suite/nexis-ml-rs`, burn 0.21, wgpu)
  trains MLPs, CNNs and GBDTs today; its PLAN lists "a small transformer in
  burn" as the next text milestone. Porting `model.py` to burn is exactly that
  milestone and removes PyTorch from BibleLM. Ship the release of the unmerged
  `gbdt-trees` branch first so BibleLM pins a published Axon. Axon is driven
  over NDJSON already, which matches how BibleLM talks to Python today.
- **Make it educational instead of oracular:** attention-head viewer, logit lens
  per layer, per-verse perplexity ("which verses surprise the model most"),
  sampling temperature playground, side-by-side "model completion vs real
  verse" with the real verse always shown.

### As built: the space of meaning (2026-12)

The embeddings search uses are also drawn, everywhere a reader might want to
see what lies near what (CHANGELOG, Unreleased). `src/lib/space.ts` loads the
int8 vectors on the main thread and projects every verse of the 66 books onto
the three directions in which the seven parts of the Bible (Law to
Apocalyptic) differ most: between-class PCA of the parts' means, by power
iteration. Plain PCA of all verses was tried first and gave one featureless
ball. Each verse's distance from the middle is then set by rank (cube root),
keeping its direction, so the points fill the ball evenly; a query is moved the
same way. It is a straight projection of the real vectors, not a learned
layout. `src/art/DitherGL.tsx` draws a three.js scene a few hundred dots wide
and blue-noise dithers every frame in the page's ink, as the turning seal is;
marks for what is picked go on a crisp canvas over it, in the accent. three.js
is imported only when one is shown; drawing stops off screen and holds still
under reduced motion. `embedText` (semantic.ts) returns a query's vector for
the Lab's stations and for placing a query in the space. The subject turns in
Read are one minus the cosine of neighbouring verses (`src/lib/turns.ts`), the
sharpest about one in twelve, none side by side. Notebook themes are k-means on
the noted verses, named by topic votes with misspelt twins (sheperd) passed over.

## Current division of work

The study surfaces use local embeddings, deterministic retrieval and optional
bounded Jev judgments. The desktop Lab uses Axon for new runs when available.
Saved legacy Python models retain their own generation, inspection and export
tools. Axon and Python checkpoints are separate formats.
