// Shared helpers for the offline data builders. Downloads are cached in
// data-src/ (git-ignored) so a rebuild never refetches; outputs go to
// public/data/ (also git-ignored), which Vite serves in dev and bundles in a
// release. Nothing here executes downloaded content: it is parsed as text.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const SRC = join(ROOT, "data-src");
export const OUT = join(ROOT, "public", "data");

export const BOOKS = JSON.parse(readFileSync(join(ROOT, "src/lib/data/books.json"), "utf8"));
export const BY_CODE = new Map(BOOKS.map((b) => [b.code, b]));
export const BY_OSIS = new Map(BOOKS.map((b) => [b.osis, b]));

export function ensureDir(p) {
  mkdirSync(p, { recursive: true });
  return p;
}

/**
 * fetch(), patient with the servers the build leans on (Commons, Gutenberg,
 * GitHub): a dropped or stalled connection, a 429 or a 5xx is tried again
 * after a growing wait (as long as a Retry-After asks, up to a minute), six
 * times in all. Anything else, a 404 say, is returned at once for the caller
 * to judge.
 */
export async function fetchRetry(url, init = {}, tries = 6) {
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(120_000) });
    } catch (e) {
      if (attempt >= tries) throw new Error(`${url}: ${e.cause?.code ?? e.message}`);
      const wait = 5 * 2 ** (attempt - 1);
      process.stdout.write(`  connection lost (${e.cause?.code ?? e.name}), retrying in ${wait}s\n`);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    if (!(res.status === 429 || res.status >= 500) || attempt >= tries) return res;
    const wait = Math.min(60, +(res.headers.get("retry-after") ?? 0) || 5 * 2 ** (attempt - 1));
    process.stdout.write(`  busy (${res.status}), waiting ${wait}s\n`);
    await res.arrayBuffer().catch(() => {});
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

/** Fetch `url` into data-src/<name> unless it is already there. */
export async function cached(url, name) {
  const dest = join(SRC, name);
  if (existsSync(dest)) return readFileSync(dest);
  ensureDir(dirname(dest));
  process.stdout.write(`  fetch ${url}\n`);
  const res = await fetchRetry(url, { headers: { "User-Agent": "BibleLM data build (+https://github.com/rwetz/biblelm; rwetz00 at gmail)" } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(dest, buf);
  return buf;
}

/** Read a Gutenberg plain-text edition from a mirror, with the project server as fallback. */
export async function gutenbergText(id, name = "gutenberg/" + id + ".txt") {
  const book = String(id);
  const path = [...book.slice(0, -1), book, book + "-0.txt"].join("/");
  const mirror = "https://mirror.csclub.uwaterloo.ca/gutenberg/" + path;
  const fallback = "https://gutenberg.pglaf.org/cache/epub/" + book + "/pg" + book + ".txt";
  try {
    return await cached(mirror, name);
  } catch (error) {
    console.warn("  Gutenberg mirror failed for " + book + ": " + error.message);
    return cached(fallback, name);
  }
}

/**
 * A Wikisource page as rendered (its proofread pages put together), from the
 * parse API, cached in data-src/wikisource/<name>.html. HTML, read as text.
 */
export async function wikisource(page, name) {
  const dest = join(SRC, "wikisource", `${name}.html`);
  if (existsSync(dest)) return readFileSync(dest, "utf8");
  const url = `https://en.wikisource.org/w/api.php?action=parse&format=json&formatversion=2&prop=text&page=${encodeURIComponent(page)}`;
  const json = JSON.parse((await cached(url, `wikisource/${name}.json`)).toString("utf8"));
  if (!json.parse?.text) throw new Error(`Wikisource: no page "${page}"`);
  writeFileSync(dest, json.parse.text);
  return json.parse.text;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/**
 * Rendered HTML to paragraphs of plain text: footnote markers and page
 * numbers dropped, line breaks inside a paragraph kept as "\n" (verse), and
 * zero-width page joins removed. Tags are stripped, never interpreted.
 */
export function htmlParas(html) {
  const text = html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/<sup\b[^>]*class="reference"[^>]*>[\s\S]*?<\/sup>/g, "")
    .replace(/<span\b[^>]*class="pagenum[^"]*"[^>]*>(?:[^<]|<(?!\/?span)[^>]*>)*<\/span>/g, "")
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/(p|div|h\d|li|tr|dd|dt|center)>|<(p|div|h\d|li|tr|center)\b[^>]*>/g, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) =>
      e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENTITIES[e.toLowerCase()] ?? m),
    )
    .replace(/[​­]/g, "");
  return text
    .split(/\n[ \t]*\n/)
    .map((p) => p.split("\n").map((l) => l.replace(/[ \t ]+/g, " ").trim()).filter(Boolean).join("\n"))
    .filter(Boolean);
}

export function writeJson(rel, value) {
  const p = join(OUT, rel);
  ensureDir(dirname(p));
  writeFileSync(p, JSON.stringify(value));
  return p;
}

export function writeBin(rel, typed) {
  const p = join(OUT, rel);
  ensureDir(dirname(p));
  writeFileSync(p, Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength));
  return p;
}

export function kb(p) {
  return `${Math.round(readFileSync(p).length / 1024)} KB`;
}

/** STEPBible's three-letter book codes ("Gen", "Ezk", "Jhn", "1Jn") to OSIS. */
const STEP_CODES =
  "Gen Gen Exo Exod Lev Lev Num Num Deu Deut Jos Josh Jdg Judg Rut Ruth 1Sa 1Sam 2Sa 2Sam 1Ki 1Kgs 2Ki 2Kgs 1Ch 1Chr 2Ch 2Chr " +
  "Ezr Ezra Neh Neh Est Esth Job Job Psa Ps Pro Prov Ecc Eccl Sng Song Isa Isa Jer Jer Lam Lam Ezk Ezek Dan Dan Hos Hos " +
  "Jol Joel Amo Amos Oba Obad Jon Jonah Mic Mic Nam Nah Hab Hab Zep Zeph Hag Hag Zec Zech Mal Mal Mat Matt Mrk Mark " +
  "Luk Luke Jhn John Act Acts Rom Rom 1Co 1Cor 2Co 2Cor Gal Gal Eph Eph Php Phil Col Col 1Th 1Thess 2Th 2Thess 1Ti 1Tim " +
  "2Ti 2Tim Tit Titus Phm Phlm Heb Heb Jas Jas 1Pe 1Pet 2Pe 2Pet 1Jn 1John 2Jn 2John 3Jn 3John Jud Jude Rev Rev";
const STEP = new Map();
{
  const t = STEP_CODES.split(" ");

  for (let i = 0; i + 1 < t.length; i += 2) STEP.set(t[i], t[i + 1]);
}
export const stepBook = (code) => STEP.get(code);
