// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Library: the churches' own books, read beside the Bible and never as
// it. Catechisms, confessions and theology, each a public-domain edition,
// grouped by tradition, installed from Settings and read on the Library
// page (docs/STUDY.md, "The Library").
//
//   node scripts/data/works.mjs
//
// Sources, all parsed as text: Project Gutenberg plain text (the Summa, the
// Baltimore Catechism, Calvin's Institutes, the Triglot's Book of Concord),
// CCEL's plain text (the Heidelberg Catechism, the Westminster catechisms,
// Philaret's Longer Catechism from Schaff's Creeds of Christendom) and
// Wikisource's rendered pages (the Westminster Confession as first printed,
// the Belgic Confession and the Canons of Dort, the Thirty-nine Articles).
// Nothing downloaded is run.
//
// Output: public/data/works.json (the catalogue: each work, its parts, their
// sections and sizes) and public/data/works/<work>/<part>.json (one part's
// text). A big work is cut into parts so opening it loads only the part read:
// the Summa by its treatises, Calvin by his four books.
//
// A paragraph starting "## " is a heading inside a section; "Q. " and "A. "
// start a catechism's questions and answers.

import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { cached, htmlParas, wikisource, writeJson } from "./lib.mjs";
import { cut, gutenberg, prose, titleCase } from "./library.mjs";

const PD = "Public domain";
const gut = (id) => ({ label: `Project Gutenberg #${id}`, url: `https://www.gutenberg.org/ebooks/${id}` });

// ── shared ────────────────────────────────────────────────────────────────

/** Lines from the first matching `from` to the first matching `to` after it (or the end). */
function span(lines, from, to, what) {
  const a = lines.findIndex((l) => from.test(l));
  if (a < 0) throw new Error(`${what}: the text's layout has changed (no ${from})`);
  const z = to ? lines.findIndex((l, i) => i > a && to.test(l)) : -1;
  return lines.slice(a, z < 0 ? lines.length : z);
}

/** Lines whose `head` matches become "## " headings, set apart so prose keeps them whole. */
function headed(lines, head) {
  return lines.flatMap((l) => {
    const h = head(l.trim());
    return h ? ["", `## ${h}`, ""] : [l];
  });
}

/** Sections cut where `head` names one, each section's lines made prose. */
function sections(lines, head, inner) {
  return cut(lines, head).map((s) => {
    let body = lines.slice(s.from, s.to);
    if (inner) body = headed(body, inner);
    return { title: s.title, ...(s.sub && { sub: s.sub }), paras: prose(body) };
  });
}

/** Separators, transcribers' rules, and lone page marks. */
const rules = (lines) => lines.filter((l) => !/^\s*(_{4,}|-{6,}|\*\s+\*\s+\*.*)\s*$/.test(l));

/** CCEL's plain text: between its title block and its closing notice. */
function ccel(buf) {
  const lines = buf.toString("utf8").replace(/\r\n?/g, "\n").split("\n");
  const bars = lines.reduce((a, l, i) => (/^\s*_{20,}\s*$/.test(l) ? [...a, i] : a), []);
  const z = lines.findIndex((l) => /This document is from the Christian Classics Ethereal/.test(l));
  return lines.slice((bars[1] ?? 0) + 1, z < 0 ? lines.length : z).filter((l) => !/^\s*_{20,}\s*$/.test(l));
}

const ORDINAL = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth"];
export const ordinal = (w) => {
  const s = w.toLowerCase().split(/[\s-]+/);
  const tens = { twenty: 20, thirty: 30 };
  if (s.length === 2 && tens[s[0]]) return tens[s[0]] + ORDINAL.indexOf(s[1]) + 1;
  if (tens[s[0]] && s.length === 1) return tens[s[0]];
  return ORDINAL.indexOf(s[0]) + 1;
};
const ROMAN = { I: 1, V: 5, X: 10, L: 50, C: 100 };
export const fromRoman = (r) => [...r.toUpperCase()].reduce((n, c, i, a) => (ROMAN[c] < (ROMAN[a[i + 1]] ?? 0) ? n - ROMAN[c] : n + ROMAN[c]), 0);

/** Catechism lines: a question and its answer each their own paragraph. */
export function qa(lines, isQ, isA) {
  return lines.flatMap((l) => (isQ(l.trim()) || isA(l.trim()) ? ["", l] : [l]));
}

/** Questions in runs of `n`: [{ title: "Questions 1 to 10", paras }]. */
export function runs(paras, n, isQ) {
  const out = [];
  let q = 0;
  for (const p of paras) {
    const m = isQ(p);
    if (m) q = m;
    if (!out.length || (m && (m - 1) % n === 0 && out.at(-1).paras.some(isQ))) out.push({ from: Math.max(1, q), paras: [] });
    out.at(-1).paras.push(p);
  }
  return out.map((r, i) => {
    const last = i + 1 < out.length ? out[i + 1].from - 1 : q;
    return { title: `Questions ${r.from} to ${last}`, paras: r.paras };
  });
}

// ── Catholic ──────────────────────────────────────────────────────────────

const SUMMA_PARTS = [
  [17611, "i", "First Part", "Prima Pars"],
  [17897, "i-ii", "First Part of the Second Part", "Prima Secundae"],
  [18755, "ii-ii", "Second Part of the Second Part", "Secunda Secundae"],
  [19950, "iii", "Third Part", "Tertia Pars"],
];

async function summa() {
  const parts = [];
  for (const [gid, pid, name, latin] of SUMMA_PARTS) {
    const lines = rules(await gutenberg(gid));
    const treatise = (l) => /^TREATISE ON .+\(QQ?\. ?\d+(-\d+)?\):?$/.test(l.trim());
    const q1 = lines.findIndex((l) => /^QUESTION \d+$/.test(l.trim()));
    const t1 = lines.findIndex(treatise);
    const body = lines.slice(t1 >= 0 && t1 < q1 ? t1 : q1);
    const articles = (l) => /^\(In \w+ Articles?\)$/i.test(l?.trim() ?? "");
    const chunks = [];
    const chunk = (title) => chunks.push({ title, questions: [] });
    if (!treatise(body[0])) chunk("Treatise on Sacred Doctrine and the One God");
    for (let i = 0; i < body.length; i++) {
      const l = body[i].trim();
      if (treatise(l)) {
        // Fortitude and Temperance (QQ. 123-170) is a treatise of its own inside the Cardinal Virtues (QQ. 47-170).
        const t = titleCase(l.replace(/\s*\(QQ?\..*$/, ""));
        chunk(t === "Treatise on the Cardinal Virtues" ? "Treatise on Prudence and Justice" : t);
        continue;
      }
      // A question can go unheaded (I, Q. 116; I-II, Q. 1 after its treatise's prologue; II-II, Q. 183):
      // only its title and "(In Four Articles)". A headed question's title is read with its heading below.
      if (/^[A-Z][A-Z ,']+$/.test(l) && articles(body[i + 1])) {
        const prev = chunks.flatMap((c) => c.questions).at(-1)?.n ?? 0;
        const pre = (chunks.at(-1).pre ?? []).filter((x) => x.trim() !== "PROLOGUE");
        chunks.at(-1).questions.push({ n: prev + 1, title: l, lines: pre.some((x) => x.trim()) ? ["", "## Prologue", "", ...pre, ""] : [] });
        i++;
        continue;
      }
      const q = /^QUESTION (\d+)$/.exec(l);
      // A misprint (I-II, Q. 23) heads the first article "QUESTION 23" again.
      if (q && +q[1] === chunks.at(-1).questions.at(-1)?.n) {
        chunks.at(-1).questions.at(-1).lines.push("", "FIRST ARTICLE [misprinted]", "");
        continue;
      }
      if (q) {
        // The question's title: the next lines up to a blank one ("(in Ten Articles)" included).
        let j = i + 1;
        while (j < body.length && !body[j].trim()) j++;
        const t = [];
        while (j < body.length && body[j].trim()) t.push(body[j++].trim());
        chunks.at(-1).questions.push({ n: +q[1], title: t.join(" "), lines: [] });
        i = j;
        continue;
      }
      const c = chunks.at(-1);
      if (c.questions.length) c.questions.at(-1).lines.push(body[i]);
      else (c.pre ??= []).push(body[i]);
    }
    for (const [k, c] of chunks.entries()) {
      if (!c.questions.length) continue;
      const a = c.questions[0].n;
      const z = c.questions.at(-1).n;
      parts.push({
        id: `${pid}-${k + 1}`,
        title: c.title,
        sub: `${name}, ${a === z ? `question ${a}` : `questions ${a} to ${z}`}`,
        sections: c.questions.map((q) => {
          const art = (s) => {
            const m = /^([A-Z]+(?:-[A-Z]+)?) ARTICLE \[.*\]$/.exec(s);
            return m && `Article ${ordinal(m[1])}`;
          };
          const paras = prose(headed(q.lines, art));
          // An article's heading takes its question: "## Article 1. Whether ...?"
          for (let i = 0; i < paras.length - 1; i++)
            if (/^## Article \d+$/.test(paras[i]) && /^Whether|\?$/.test(paras[i + 1]) && paras[i + 1].length < 300) paras.splice(i, 2, `${paras[i]}. ${paras[i + 1]}`);
          const t = q.title.replace(/\s*\((in|In) [^)]*\)$/, "");
          return { title: `Question ${q.n}`, sub: titleCase(t), paras };
        }),
      });
    }
    void latin;
  }
  const qs = parts.reduce((n, p) => n + p.sections.length, 0);
  const dupes = parts.flatMap((p) => p.sections.map((s) => `${p.id.split("-").slice(0, -1).join("-")} ${s.title}`)).filter((k, i, a) => a.indexOf(k) !== i);
  if (qs !== 512) throw new Error(`Summa: ${qs} questions (expected 119, 114, 189 and 90)${dupes.length ? `; twice: ${dupes.join(", ")}` : ""}`);
  parts.push(...(await supplement()));
  return {
    id: "summa",
    preview: { part: "i-1", from: /^I answer that/ },
    tradition: "catholic",
    title: "Summa Theologica",
    author: "Thomas Aquinas",
    translator: "the Fathers of the English Dominican Province",
    year: "1920",
    written: "1265 to 1274",
    sources: [...SUMMA_PARTS.map(([g]) => gut(g)), ccelSource("Summa Theologica, for the Supplement", "aquinas/summa")],
    licence: PD,
    gist: "The whole of theology as questions, each answered by objections, a reply from authority, Thomas's answer, and replies to the objections. God, creation and man; the moral life; Christ and the sacraments.",
    excerpt: "The Third Part ends at question 90, where Thomas stopped writing. The Supplement after it was compiled from his commentary on the Sentences, probably by Reginald of Piperno, and is given here from CCEL's text of the same translation.",
    parts,
  };
}

async function baltimore() {
  const lines = rules(span(await gutenberg(14552), /^LESSON FIRST$/));
  const secs = sections(
    qa(lines, (l) => /^\d+\. Q\. /.test(l), (l) => /^A\. /.test(l)),
    (l, i, all) => {
      const m = /^LESSON ([A-Z-]+(?: [A-Z]+)?)$/.exec(l.trim());
      return m && { title: `Lesson ${ordinal(m[1])}`, sub: titleCase(all[i + 1]?.trim() ?? "") };
    },
  ).map((s) => ({ ...s, paras: s.paras.filter((p) => p.toUpperCase() !== p || /\d/.test(p)).map((p) => p.replace(/^(\d+)\. Q\. /, "Q. $1. ")) }));
  if (secs.length < 37) throw new Error(`Baltimore: ${secs.length} lessons (expected 37)`);
  return {
    id: "baltimore",
    tradition: "catholic",
    title: "The Baltimore Catechism",
    sub: "A Catechism of Christian Doctrine, No. 2",
    author: "Third Plenary Council of Baltimore",
    year: "1891",
    written: "1885",
    sources: [gut(14552)],
    licence: PD,
    gist: "The catechism American Catholics learned for confirmation for most of a century: 37 lessons of short questions and answers, from who made us to the last things.",
    parts: [{ id: "lessons", title: "The Catechism", sections: secs }],
  };
}

// ── Lutheran ──────────────────────────────────────────────────────────────

async function concord() {
  // The Augsburg Confession (Gutenberg #275 is the Triglot translation, by way of Project Wittenberg).
  const aug = rules(span(await gutenberg(275), /^PREFACE TO THE EMPEROR/));
  const augsburg = sections(aug, (l) => {
    if (/^PREFACE TO THE EMPEROR/.test(l)) return { title: "Preface", sub: "To the Emperor Charles V" };
    if (/^ARTICLES IN WHICH ARE REVIEWED THE ABUSES/.test(l)) return { title: "The Abuses Corrected", sub: "Articles in which are reviewed the abuses which have been corrected" };
    const m = /^Article ([IVXL]+): (.+?)\.?$/.exec(l.trim());
    return m && { title: `Article ${fromRoman(m[1])}`, sub: m[2] };
  });

  const ap = rules(await gutenberg(6744));
  const toc = ap.map((l) => /^Part ([\w-]+): ?(.+)$/.exec(l.trim())).filter(Boolean).map((m) => m[2].trim());
  const apBody = span(ap, /^INTRODUCTION$/);
  const apology = sections(
    apBody,
    (l) => {
      if (l.trim() === "INTRODUCTION") return { title: "Introduction", sub: "Melanchthon to the reader" };
      const m = /^Part (\d+)$/.exec(l.trim());
      return m && { title: `Part ${m[1]}`, sub: (toc[+m[1] - 1] ?? "").replace(/\.\.\.$/, "") };
    },
    (l) => {
      const m = /^Articles? ([IVXL]+(?: \([IVXL]+\))?(?: and [IVXL]+)?): _?(.+?)\.?_?\.?$/.exec(l);
      return m && `Article ${m[1]}: ${m[2].replace(/_/g, "")}`;
    },
  );

  const sm = rules(span(await gutenberg(273), /^Preface of Dr\. Martin Luther\.$/));
  const smalcald = sections(
    sm,
    (l) => {
      if (/^Preface of Dr\. Martin Luther\.$/.test(l.trim())) return { title: "Preface", sub: "Of Dr. Martin Luther" };
      const m = /^THE (FIRST|SECOND|THIRD) PART/.exec(l.trim());
      return m && { title: `The ${titleCase(m[1])} Part`, sub: ["The sublime articles of the divine majesty", "The office and work of Jesus Christ", "Matters to be treated with learned and sensible men"][["FIRST", "SECOND", "THIRD"].indexOf(m[1])] };
    },
    (l) => {
      const m = /^(?:Article )?([IVX]+)[.:] ?(Of .+|How .+)?$/.exec(l);
      return m && (m[2] ? `${m[1]}. ${m[2].replace(/\.$/, "")}` : m[1]);
    },
  );

  const lc = rules(span(await gutenberg(1722), /^Preface$/));
  const lcFirst = lc.findIndex((l) => /^The First Commandment\.$/.test(l.trim()));
  const large = sections(
    lc,
    (l, i) => {
      const t = l.trim();
      if (i === 0) return { title: "Preface", sub: "Luther's longer preface, to pastors and preachers" };
      if (/^Short Preface|^This sermon is designed/.test(t) && i < lcFirst) return { title: "Short Preface", sub: "What the catechism is and holds" };
      if (i === lcFirst) return { title: "Part First", sub: "The Ten Commandments" };
      const m = /^Part (Second|Third|Fourth)\.?/.exec(t);
      if (m) return { title: `Part ${m[1]}`, sub: { Second: "The Creed", Third: "Prayer", Fourth: "Baptism" }[m[1]] };
      if (/^OF THE SACRAMENT OF THE ALTAR\.$/.test(t) && i > lcFirst) return { title: "Part Fifth", sub: "The Sacrament of the Altar" };
      return null;
    },
    (l) => {
      const m = /^(The \w+ Commandment|Article [IVX]+|The \w+ Petition|OF INFANT BAPTISM|Of Infant Baptism)\.?$/.exec(l);
      return m && (m[1] === m[1].toUpperCase() ? titleCase(m[1]) : m[1]);
    },
  );
  // The first commandment's lines sit before the "Part First" cut; give them back.
  for (const s of large) s.paras = s.paras.filter((p) => !/^(OF THE CREED|OF PRAYER|OF BAPTISM)\.?$/.test(p));
  // Part First is cut at its first commandment's heading; put the heading back.
  large.find((s) => s.title === "Part First")?.paras.unshift("## The First Commandment");

  const parts = [
    { id: "augsburg", title: "The Augsburg Confession", sub: "Philip Melanchthon, 1530", sections: augsburg },
    { id: "apology", title: "The Apology of the Augsburg Confession", sub: "Philip Melanchthon, 1531", sections: apology },
    { id: "smalcald", title: "The Smalcald Articles", sub: "Martin Luther, 1537", sections: smalcald },
    { id: "large-catechism", title: "The Large Catechism", sub: "Martin Luther, 1529", sections: large },
    { id: "small-catechism", title: "The Small Catechism", sub: "Martin Luther, 1529", sections: await smallCatechism() },
    { id: "treatise", title: "The Treatise on the Power and Primacy of the Pope", sub: "Philip Melanchthon, 1537", sections: await treatise() },
  ];
  for (const p of parts) if (p.sections.length < (p.id === "treatise" ? 2 : 4)) throw new Error(`${p.title}: ${p.sections.length} sections`);
  return {
    id: "concord",
    preview: { part: "augsburg", section: 1 },
    tradition: "lutheran",
    title: "The Book of Concord",
    sub: "From the Triglot Concordia",
    author: "Martin Luther, Philip Melanchthon and others",
    translator: "F. Bente and W. H. T. Dau; the Small Catechism by Robert E. Smith",
    year: "1921",
    written: "1529 to 1580",
    sources: [gut(275), gut(6744), gut(273), gut(1722), gut(1670), ws("Treatise on the Power and Primacy of the Pope")],
    licence: PD,
    gist: "The Lutheran confessions, gathered in 1580. The Augsburg Confession read before the Emperor, Melanchthon's defence of it, Luther's articles for a council that never met, his two catechisms, and Melanchthon's treatise on the papacy.",
    excerpt: "Six of the book's documents. The Formula of Concord is not here: no public-domain English text of it is to be had as clean text yet.",
    note: "The Small Catechism is Robert E. Smith's translation for Project Wittenberg (1994), which he placed in the public domain, made from the Triglot's German. Wikisource does not name the printing of its Treatise; its paragraph numbers are the Triglot's.",
    parts,
  };
}

// ── Reformed ──────────────────────────────────────────────────────────────

/** A Wikisource page's paragraphs, a drop initial's letter put back from its picture's alt text. */
async function wsParas(page, name) {
  const html = (await wikisource(page, name)).replace(/<img\b[^>]*\balt="([A-Za-z])"[^>]*>/g, "$1");
  return htmlParas(html);
}

async function westminster() {
  // The Confession as the Scottish Parliament ratified it in 1690, whole (Wikisource has only nine
  // chapters of the Assembly's 1647 printing). The Act's record is unpunctuated; its paragraph
  // numbers stand alone ("2") and each paragraph opens in capitals ("UNDER the name").
  const act = await wsParas("Confession of Faith Ratification Act 1690", "confession-1690");
  const confession = [];
  let n = 0;
  for (const p of act.slice(act.findIndex((p) => /^Chap\. i\. /.test(p)))) {
    if (/^This work is in the public domain/.test(p)) break;
    const m = /^Chap\. ([ivxl]+)\. (.+)$/.exec(p);
    if (m) {
      confession.push({ title: `Chapter ${fromRoman(m[1])}`, sub: m[2], paras: [] });
      n = 1;
      continue;
    }
    if (/^\d+$/.test(p)) {
      n = +p;
      continue;
    }
    confession.at(-1).paras.push(`${n}. ${p.replace(/^([A-Z])([A-Z]+)\b/, (_, a, b) => a + b.toLowerCase())}`);
  }
  if (confession.length !== 33) throw new Error(`Westminster Confession: ${confession.length} chapters (expected 33)`);

  const cat = (buf, q, a) => prose(qa(ccel(buf), (l) => q.test(l), (l) => a.test(l))).filter((p) => !/^\[\d+\]/.test(p));
  const qNum = (re) => (p) => +(re.exec(p)?.[1] ?? 0);
  const larger = cat(await cached("https://ccel.org/ccel/a/anonymous/westminster2/cache/westminster2.txt", "ccel/westminster2.txt"), /^Question \d+:/, /^Answer:/)
    .filter((p) => /^(Question|Answer)/.test(p) || p.length > 40)
    .map((p) => p.replace(/^Question (\d+): /, "Q. $1. ").replace(/^Answer: /, "A. "));
  const shorter = cat(await cached("https://ccel.org/ccel/a/anonymous/westminster1/cache/westminster1.txt", "ccel/westminster1.txt"), /^Q\d+[:.]/, /^A\d+[:.]/)
    .filter((p) => /^[QA]\d+[:.]/.test(p))
    .map((p) => p.replace(/^Q(\d+)[:.] /, "Q. $1. ").replace(/^A\d+[:.] /, "A. "));
  const isQ = qNum(/^Q\. (\d+)\./);
  const parts = [
    { id: "confession", title: "The Westminster Confession of Faith", sub: "As ratified by the Scottish Parliament, 1690", sections: confession },
    { id: "larger", title: "The Larger Catechism", sub: "1648", sections: runs(larger, 20, isQ) },
    { id: "shorter", title: "The Shorter Catechism", sub: "1647", sections: runs(shorter, 20, isQ) },
  ];
  const nq = (p) => p.sections.flatMap((s) => s.paras).filter(isQ).length;
  if (nq(parts[1]) !== 196 || nq(parts[2]) !== 107) throw new Error(`Westminster: ${nq(parts[1])} and ${nq(parts[2])} questions (expected 196 and 107)`);
  return {
    id: "westminster",
    preview: { part: "shorter" },
    tradition: "reformed",
    title: "The Westminster Standards",
    sub: "The Confession and the Larger and Shorter Catechisms",
    author: "The Westminster Assembly",
    year: "1647",
    written: "1646 to 1648",
    sources: [
      { label: "Wikisource, Confession of Faith Ratification Act 1690", url: "https://en.wikisource.org/wiki/Confession_of_Faith_Ratification_Act_1690" },
      { label: "CCEL, The Westminster Larger Catechism", url: "https://ccel.org/ccel/anonymous/westminster2" },
      { label: "CCEL, The Westminster Shorter Catechism", url: "https://ccel.org/ccel/anonymous/westminster1" },
    ],
    licence: PD,
    gist: "The confession of the English and Scottish divines called by Parliament, with its two catechisms. The Shorter begins: what is the chief end of man?",
    note: "The Confession as the Scottish Parliament's Act of 1690 records it, in the Act's spelling and with its sparse punctuation, without the Scripture proofs.",
    parts,
  };
}

async function unity() {
  const strip = (paras, from) => {
    const a = paras.findIndex((p) => from.test(p));
    const body = paras.slice(a).filter((p) => !/^(←|→)$/.test(p) && !p.startsWith("↑"));
    const z = body.findIndex((p) => /^(Retrieved from|This work is in the public domain|Public domain)/.test(p));
    return z < 0 ? body : body.slice(0, z);
  };
  // The Belgic Confession and the Canons of Dort, as the Reformed Dutch Church printed them in America (1840).
  const bel = strip(await wsParas("The Constitution of the Reformed Dutch Church of North America/The Confession of Faith", "belgic"), /^Article I\.$/);
  const belgic = [];
  for (let i = 0; i < bel.length; i++) {
    const m = /^(?:Article )?([IVXL]+)\.\s*(.*)$/.exec(bel[i]);
    if (m && bel[i].length < 160 && fromRoman(m[1]) === belgic.length + 1) {
      const sub = m[2] || bel[++i];
      belgic.push({ title: `Article ${belgic.length + 1}`, sub: sub.replace(/\.$/, ""), paras: [] });
      continue;
    }
    belgic.at(-1).paras.push(bel[i]);
  }
  if (belgic.length !== 37) throw new Error(`Belgic Confession: ${belgic.length} articles (expected 37)`);

  const dor = strip(await wsParas("The Constitution of the Reformed Dutch Church of North America/Canons of the Synod of Dordrecht", "dort"), /^FIRST HEAD OF DOCTRINE\.$/);
  const dort = [];
  for (let i = 0; i < dor.length; i++) {
    const m = /^([A-Z ]+) HEAD(?:S)? OF DOCTRINE\.$/.exec(dor[i]);
    if (m) {
      dort.push({ title: `The ${titleCase(m[1])} Head of Doctrine`, sub: dor[++i].replace(/\.$/, ""), paras: [] });
      continue;
    }
    if (/^CONCLUSION\.?$/i.test(dor[i])) {
      dort.push({ title: "Conclusion", paras: [] });
      continue;
    }
    if (/^REJECTION OF ERRORS|^The true doctrine having been explained, the Synod rejects/i.test(dor[i])) dort.at(-1).paras.push(`## ${titleCase(dor[i].replace(/\.$/, ""))}`);
    else dort.at(-1).paras.push(dor[i]);
  }
  if (dort.length < 4) throw new Error(`Canons of Dort: ${dort.length} heads (expected 4 and the conclusion)`);

  // The Heidelberg Catechism, as CCEL gives it with its proofs written out; here the proofs are kept as references.
  const hl = ccel(await cached("https://ccel.org/ccel/a/anonymous/heidelberg/cache/heidelberg.txt", "ccel/heidelberg.txt"));
  const heid = [];
  let mode = null;
  let refs = [];
  const flush = () => {
    if (refs.length) heid.at(-1).paras.push(`Proofs: ${refs.join("; ")}`);
    refs = [];
  };
  const text = [];
  const push = () => {
    const t = text.join(" ").replace(/\s*\([a-z]\)/g, "").replace(/\s+/g, " ").trim();
    if (t) heid.at(-1).paras.push(mode === "q" ? `Q. ${qn}. ${t}` : `A. ${t}`);
    text.length = 0;
  };
  let qn = 0;
  for (const raw of hl) {
    const l = raw.trim();
    let m;
    // Numbered by count: the source misprints some ("28 Lord's Day", "2. Lord's Day" for the 29th).
    if (/^\d+\.? Lord's [Dd]ay$/.test(l)) {
      if (mode === "q" || mode === "a") push();
      flush();
      heid.push({ title: `Lord's Day ${heid.length + 1}`, paras: [] });
      mode = null;
      continue;
    }
    if (!heid.length) continue;
    if ((m = /^Question (\d+)\.(?: (.+))?$/.exec(l))) {
      if (mode === "q" || mode === "a") push();
      flush();
      qn = +m[1];
      mode = "q";
      if (m[2]) text.push(m[2]);
      continue;
    }
    if (l === "Answer.") {
      push();
      mode = "a";
      continue;
    }
    if (/^\([a-z]\)$/.test(l)) {
      if (mode === "a") push();
      mode = "proof";
      continue;
    }
    if (mode === "proof") {
      const r = /^((?:[1-3] )?[A-Z][a-z]+\.?(?: of [A-Z][a-z]+)? \d+:\d+)/.exec(l);
      if (r && !refs.includes(r[1])) refs.push(r[1]);
      continue;
    }
    if ((mode === "q" || mode === "a") && l) text.push(l);
    if (/^(Index of Scripture|Indexes)/.test(l)) break;
  }
  if (mode === "q" || mode === "a") push();
  flush();
  if (heid.length !== 52 || qn !== 129) throw new Error(`Heidelberg Catechism: ${heid.length} Lord's Days, ${qn} questions (expected 52 and 129)`);
  // Each Lord's Day's questions: "Question 1", "Questions 3 to 5".
  for (const s of heid) {
    const ns = s.paras.filter((p) => p.startsWith("Q. ")).map((p) => +/^Q\. (\d+)/.exec(p)[1]);
    if (ns.length) s.sub = ns.length === 1 ? `Question ${ns[0]}` : `Questions ${ns[0]} ${ns.length === 2 ? "and" : "to"} ${ns.at(-1)}`;
  }

  return {
    id: "unity",
    preview: { part: "heidelberg" },
    tradition: "reformed",
    title: "The Three Forms of Unity",
    sub: "The Belgic Confession, the Heidelberg Catechism and the Canons of Dort",
    author: "Guido de Brès, Zacharias Ursinus, the Synod of Dort",
    year: "1840",
    written: "1561 to 1619",
    sources: [
      { label: "Wikisource, The Constitution of the Reformed Dutch Church of North America", url: "https://en.wikisource.org/wiki/The_Constitution_of_the_Reformed_Dutch_Church_of_North_America" },
      { label: "CCEL, The Heidelberg Catechism", url: "https://ccel.org/ccel/anonymous/heidelberg" },
    ],
    licence: PD,
    gist: "The three standards of the Dutch Reformed churches. The Heidelberg Catechism begins: what is thy only comfort in life and death?",
    note: "The Belgic Confession and the Canons as the Reformed Dutch Church printed them in America. The Heidelberg Catechism as CCEL gives it; its proofs are kept as references, without their text.",
    parts: [
      { id: "belgic", title: "The Belgic Confession", sub: "Guido de Brès, 1561, revised at Dort, 1619", sections: belgic },
      { id: "heidelberg", title: "The Heidelberg Catechism", sub: "1563, in 52 Lord's Days", sections: heid },
      { id: "dort", title: "The Canons of Dort", sub: "The Synod of Dordrecht, 1618 and 1619", sections: dort },
    ],
  };
}

async function institutes() {
  const v1 = rules(await gutenberg(45001));
  const v2 = rules(await gutenberg(64392));
  // Volume one: "BOOK I. ON ..." and "Chapter I. The ..." flush left, notes gathered at the end.
  const one = v1.slice(v1.findIndex((l) => /^BOOK I\. /.test(l)), v1.findIndex((l) => /^FOOTNOTES$/.test(l)));
  // Volume two: centred "BOOK III." and "CHAPTER XIV." with the title on the next line, notes after each chapter.
  const two = v2.slice(v2.findIndex((l) => /^\s+BOOK III\.$/.test(l)));
  const books = [];
  const book = (n, title) => books.push({ n, title, chapters: [] });
  const wrapped = (lines, i) => {
    const t = [lines[i].trim()];
    while (lines[i + 1]?.trim() && !/^\s*$/.test(lines[i + 1]) && t.join(" ").length < 200 && !/[.:]$/.test(t.at(-1))) t.push(lines[++i].trim());
    return [t.join(" "), i];
  };
  for (const [lines, centred] of [[one, false], [two, true]]) {
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      let m;
      if ((m = /^\s*BOOK ([IV]+)\.\s*(.*)$/.exec(l))) {
        const n = fromRoman(m[1]);
        if (books.at(-1)?.n !== n) {
          let title = m[2];
          if (!centred) [title, i] = wrapped(lines, i);
          book(n, titleCase(title.replace(/^BOOK [IV]+\.\s*/, "").replace(/\.$/, "")));
        }
        continue;
      }
      if ((m = centred ? /^\s+CHAPTER ([IVXL]+)\.$/.exec(l) : /^Chapter ([IVXL]+)\. /.exec(l))) {
        let title;
        if (centred) {
          let j = i + 1;
          const t = [];
          while (lines[j]?.trim()) t.push(lines[j++].trim());
          title = titleCase(t.join(" "));
          i = j;
        } else {
          [title, i] = wrapped(lines, i);
          title = title.replace(/^Chapter [IVXL]+\.\s*/, "");
        }
        books.at(-1).chapters.push({ title: `Chapter ${fromRoman(m[1])}`, sub: title.replace(/\.$/, ""), lines: [] });
        continue;
      }
      const b = books.at(-1);
      if (!b) continue;
      if (!b.chapters.length) (b.argument ??= []).push(l);
      else b.chapters.at(-1).lines.push(l);
    }
  }
  const parts = books.map((b) => ({
    id: `book-${b.n}`,
    title: `Book ${["", "One", "Two", "Three", "Four"][b.n]}`,
    sub: b.title,
    sections: [
      ...(b.argument ? [{ title: "The Argument", sub: "What this book treats", paras: prose(b.argument).filter((p) => !/^argument\.?$/i.test(p) && p.toUpperCase() !== p) }] : []),
      ...b.chapters.map((c) => ({ title: c.title, sub: c.sub, paras: prose(c.lines) })),
    ].filter((s) => s.paras.length),
  }));
  const counts = parts.map((p) => p.sections.filter((s) => s.title.startsWith("Chapter")).length).join(", ");
  if (parts.length !== 4 || counts !== "18, 17, 25, 20") throw new Error(`Institutes: books of ${counts} chapters (expected 18, 17, 25, 20)`);
  return {
    id: "institutes",
    preview: { part: "book-1", section: 1 },
    tradition: "reformed",
    title: "Institutes of the Christian Religion",
    author: "John Calvin",
    translator: "Henry Beveridge",
    year: "1845",
    written: "1559",
    sources: [gut(45001), gut(64392)],
    licence: PD,
    gist: "Calvin's summa, written first as a short primer for the French Protestants and grown over twenty years into four books: God the Creator, God the Redeemer, the grace of Christ, and the Church.",
    parts,
  };
}

// ── Anglican ──────────────────────────────────────────────────────────────

async function articles() {
  const paras = await wsParas("Book of Common Prayer (1863)/Articles of Religion", "articles");
  const a = paras.findIndex((p) => p === "His Majesty's Declaration.");
  const secs = [];
  for (const p of paras.slice(a)) {
    if (/^(←|→)$/.test(p) || p.startsWith("↑")) continue;
    if (p === "His Majesty's Declaration.") {
      secs.push({ title: "The King's Declaration", sub: "Charles I, 1628, prefixed to the Articles", paras: [] });
      continue;
    }
    if (p === "Articles of Religion.") continue;
    const m = /^([IVXL]+)\. (.+)$/.exec(p);
    if (m && p.length < 140 && fromRoman(m[1]) === secs.length) {
      secs.push({ title: `Article ${fromRoman(m[1])}`, sub: m[2].replace(/\.$/, ""), paras: [] });
      continue;
    }
    if (/^(Retrieved from|This work)/.test(p)) break;
    secs.at(-1).paras.push(/^[A-Z ,.]+$/.test(p) && p.length < 80 ? `## ${titleCase(p.replace(/\.$/, ""))}` : p);
  }
  if (secs.length !== 40) throw new Error(`Thirty-nine Articles: ${secs.length - 1} articles (expected 39)`);
  return {
    id: "articles",
    preview: { section: 1 },
    tradition: "anglican",
    title: "The Thirty-nine Articles",
    sub: "Articles of Religion",
    author: "The Church of England",
    year: "1863",
    written: "1563, settled 1571",
    sources: [{ label: "Wikisource, Book of Common Prayer (1863), Articles of Religion", url: "https://en.wikisource.org/wiki/Book_of_Common_Prayer_(1863)/Articles_of_Religion" }],
    licence: PD,
    gist: "The Church of England's doctrine in thirty-nine short articles, settled under Elizabeth I and printed in every Book of Common Prayer since, with the King's declaration before them.",
    note: "From an 1863 Book of Common Prayer. In the United Kingdom the Prayer Book's text is still under the Crown's perpetual rights; it is public domain elsewhere.",
    parts: [{ id: "articles", title: "The Articles", sections: secs }],
  };
}

// ── Orthodox ──────────────────────────────────────────────────────────────

async function philaret() {
  const all = ccel(await cached("https://ccel.org/ccel/s/schaff/creeds2/cache/creeds2.txt", "ccel/creeds2.txt"));
  const lines = span(all, /^\s+INTRODUCTION TO THE ORTHODOX CATECHISM\.$/, /^\s+THE FOURTEEN THESES OF THE OLD CATHOLIC/, "Longer Catechism");
  const heads = { INTRODUCTION: ["Introduction", "Preliminary instruction; on divine revelation"], FIRST: ["The First Part", "On faith: the Creed"], SECOND: ["The Second Part", "On hope: the Lord's Prayer and the Beatitudes"], THIRD: ["The Third Part", "On love: the Commandments"] };
  const secs = sections(
    qa(lines, (l) => /^\d+\. \S/.test(l), () => false),
    (l) => {
      const m = /^\s*(?:THE )?(INTRODUCTION|FIRST|SECOND|THIRD)(?: PART)? (?:TO|OF) THE ORTHODOX CATECHISM\.$/.exec(l);
      return m && { title: heads[m[1]][0], sub: heads[m[1]][1] };
    },
  ).map((s) => ({
    ...s,
    // A short line of its own, set apart in the book ("On Divine Revelation."), is a heading.
    // A short line of its own, set apart in the book ("On Divine Revelation.", "ON FAITH."), is a
    // heading; a short answer ("Of two parts.") follows its question and is not.
    paras: s.paras
      .map((p, i, all) => {
        const head = p.length < 80 && /^(On|Of|The) \S/i.test(p) && /\.$/.test(p) && !/\?/.test(p) && !/\?$/.test(all[i - 1] ?? "");
        return head ? `## ${p === p.toUpperCase() ? titleCase(p.replace(/\.$/, "")) : p.replace(/\.$/, "")}` : p;
      })
      .filter((p) => !/^\[\d+\]$/.test(p)),
  }));
  const nq = secs.flatMap((s) => s.paras).filter((p) => /^\d+\. .*\?$/.test(p)).length;
  if (secs.length !== 4 || nq < 500) throw new Error(`Longer Catechism: ${secs.length} parts, ${nq} questions (expected 4 and about 600)`);
  for (const s of secs) s.paras = s.paras.map((p) => (/^\d+\. .*\?$/.test(p) ? `Q. ${p}` : p));
  return {
    id: "philaret",
    preview: { from: /^Q\. 1\./ },
    tradition: "orthodox",
    title: "The Longer Catechism of the Orthodox, Catholic, Eastern Church",
    sub: "The Catechism of Philaret",
    author: "Philaret Drozdov, Metropolitan of Moscow",
    translator: "R. W. Blackmore",
    year: "1845",
    written: "1823, approved by the Holy Synod, 1839",
    sources: [{ label: "CCEL, Schaff, The Creeds of Christendom, vol. II (1877)", url: "https://ccel.org/ccel/schaff/creeds2" }],
    licence: PD,
    gist: "The Russian Church's standard catechism through the nineteenth century: faith as the Creed, hope as the Lord's Prayer and the Beatitudes, love as the Commandments. Its answers lean on the Fathers.",
    note: "Blackmore's translation from The Doctrine of the Russian Church (Aberdeen, 1845), as Philip Schaff printed it with the questions numbered.",
    parts: [{ id: "catechism", title: "The Catechism", sections: secs }],
  };
}

// ── more of the shelves ───────────────────────────────────────────────────

const ws = (page) => ({ label: `Wikisource, ${page.split("/").at(-1)}`, url: `https://en.wikisource.org/wiki/${encodeURI(page.replace(/ /g, "_"))}` });
const ccelSource = (label, path) => ({ label: `CCEL, ${label}`, url: `https://ccel.org/ccel/${path}` });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** A Wikisource page's paragraphs, fetched gently: a pause after each page not yet cached. */
async function wsPage(page, name) {
  const fresh = !existsSync(new URL(`../../data-src/wikisource/${name}.html`, import.meta.url));
  const paras = await wsParas(page, name);
  if (fresh) await pause(1500);
  return paras;
}

/** Wikisource's page furniture (arrows, portals, licence boxes, notes on the source), none of it the text. */
const WS_CHROME = /^(←|→|related portals|sister projects|Public domain|\[edit\]|Original:|Translation:|The source document|This work may need|If you'd like|"Source" means|This work is incomplete|\(sources:|Contents\.?$|Chapters \(not listed|↑ |\d+ Chapter \d+|Ideally this|Wikipedia article)/;
const wsText = (paras) => paras.filter((p) => !WS_CHROME.test(p) && !/^\d{3,}/.test(p));

/** CCEL's link numbers ("[4820]") and footnote markers ("[5]"), dropped from a line of text. */
const unlink = (s) => s.replace(/\s*\[\d+\]/g, "");

/** A heading set in capitals, in title case with its small words low ("Of the Holy Scripture"). */
const capsTitle = (s) => titleCase(s.toLowerCase()).replace(/\b(Of|The|And|In|To|On|A|An|For|By|With|Or|Its|His|Their)\b/g, (w, _m, i) => (i === 0 ? w : w.toLowerCase()));

// Lutheran: the Small Catechism and the Treatise, two more of the Book of Concord's documents.

async function smallCatechism() {
  const lines = rules(span(await gutenberg(1670), /^I\. The Ten Commandments$/, /^\*\*\* END OF THE PROJECT GUTENBERG/));
  const secs = sections(
    qa(lines, (l) => /^[A-Z][^.]{3,80}\?$/.test(l), () => false),
    (l) => {
      const m = /^([IVX]+)\. (.+)$/.exec(l.trim());
      if (m) return { title: `Part ${fromRoman(m[1])}`, sub: m[2] };
      const a = /^Appendix (I+)$/.exec(l.trim());
      return a && { title: `Appendix ${a[1].length}`, sub: "" };
    },
    (l) => /^(The (First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth) (Commandment|Article|Petition)|The Introduction|The Conclusion|The Conclusion to the Commandments|First|Second|Third|Fourth)$/.test(l) && l,
  );
  // An appendix is named by its first line.
  for (const s of secs) {
    if (s.title.startsWith("Appendix") && !s.sub) s.sub = s.paras.shift()?.replace(/^## /, "") ?? "";
    s.paras = s.paras.filter((p) => !/^The Simple Way a Father Should Present/i.test(p)).map((p) => (/^[A-Z][^.]{3,80}\?$/.test(p) ? `Q. ${p}` : p));
  }
  if (secs.length < 8) throw new Error(`Small Catechism: ${secs.length} sections (expected 6 parts and the appendices)`);
  return secs;
}

async function treatise() {
  const paras = wsText(await wsPage("Treatise on the Power and Primacy of the Pope", "treatise-primacy"));
  const start = paras.findIndex((p) => /^1\] The Roman Pontiff/.test(p));
  if (start < 0) throw new Error("Treatise: the text's layout has changed");
  // Its paragraph numbers ("1]") are the Triglot's; the text reads without them.
  const body = paras.slice(start).map((p) => p.replace(/(^|\s)\d+\]\s*/g, "$1").trim());
  const bishops = body.findIndex((p) => /^Of the Power and Jurisdiction of Bishops/.test(p));
  const out = [{ title: "Of the Power of the Pope", paras: bishops < 0 ? body : body.slice(0, bishops) }];
  if (bishops >= 0) out.push({ title: "Of the Power and Jurisdiction of Bishops", paras: body.slice(bishops + 1) });
  return out;
}

// Catholic: the Roman Catechism, and the Summa's Supplement.

async function trent() {
  const index = await wikisource("The Catechism of the Council of Trent", "trent/index");
  const pages = [...new Set([...index.matchAll(/href="\/wiki\/The_Catechism_of_the_Council_of_Trent\/([^"#]+)"/g)].map((m) => decodeURIComponent(m[1])))].filter(
    (p) => !/^(General_Index|Praxis_Catechismi)$/.test(p),
  );
  if (pages.length < 40) throw new Error(`Roman Catechism: ${pages.length} pages (expected 42)`);
  const PARTS = [
    { id: "prefaces", title: "Prefaces", sub: "The translator's, and the catechism's own" },
    { id: "creed", title: "Part I: The Creed", sub: "The twelve articles" },
    { id: "sacraments", title: "Part II: The Sacraments", sub: "The seven sacraments" },
    { id: "decalogue", title: "Part III: The Decalogue", sub: "The ten commandments" },
    { id: "prayer", title: "Part IV: Prayer", sub: "The Lord's Prayer" },
  ];
  const parts = PARTS.map((p) => ({ ...p, sections: [] }));
  for (const page of pages) {
    const name = page.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
    const paras = wsText(await wsPage(`The Catechism of the Council of Trent/${page.replace(/_/g, " ")}`, `trent/${name}`));
    const m = /^Part_(\d)(?::_(.+))?$/.exec(page);
    const part = m ? parts[+m[1]] : parts[0];
    const title = m ? (m[2] ? m[2].replace(/_/g, " ").replace("temption", "temptation") : "Introduction") : page.replace(/_/g, " ").replace(/’/g, "'");
    // The page's own running title and the printed page numbers are not the text.
    // Above the text: the neighbouring pages' links and a line of page data ending in the translator's name,
    // then the printed title in capitals. The article's own heading (in capitals, often quoted) becomes the sub.
    const meta = paras.findIndex((p) => /^the Council of Trent\d+.*1829Jeremiah Donovan/s.test(p));
    if (meta < 0) throw new Error(`Roman Catechism: ${page} has no page-data line`);
    let text = paras.slice(meta + 1).filter((p) => !/^\d+$/.test(p) && p.length > 1);
    const caps = (p) => p.length < 200 && p === p.toUpperCase();
    const head = [];
    while (text.length && caps(text[0])) head.push(text.shift());
    const quoted = head.filter((h) => /^["“]/.test(h)).map((h) => h.replace(/^["“]\s*|\s*["”]$/g, "").replace(/\.$/, ""));
    // A margin note runs into its paragraph ("Division of the Creed.Amongst the many..."): set it as a heading.
    text = text.flatMap((p) => {
      const m = /^([A-Z][^.]{3,80}\.)([A-Z][a-z])/.exec(p);
      return m ? [`## ${m[1].slice(0, -1)}`, p.slice(m[1].length)] : [p];
    });
    if (text.length < 3) throw new Error(`Roman Catechism: ${page} has ${text.length} paragraphs`);
    part.sections.push({ title, ...(quoted.length && { sub: capsTitle(quoted.join(" ")) }), paras: text });
  }
  for (const p of parts) if (!p.sections.length) throw new Error(`Roman Catechism: ${p.title} is empty`);
  return {
    id: "trent",
    preview: { part: "creed", section: 0 },
    tradition: "catholic",
    title: "The Catechism of the Council of Trent",
    sub: "The Roman Catechism",
    author: "The Council of Trent",
    translator: "J. Donovan",
    year: "1829",
    written: "1566",
    sources: [ws("The Catechism of the Council of Trent"), { label: "Wikimedia Commons, the 1829 printing", url: "https://commons.wikimedia.org/wiki/File:Catechismoftrent.djvu" }],
    licence: PD,
    gist: "The catechism the Council of Trent ordered for parish priests, issued by Pius V in 1566: the Creed, the sacraments, the commandments and the Lord's Prayer, explained at length for preaching.",
    note: "Wikisource marks its transcription incomplete: some pages of the printing are still to be proofread.",
    parts,
  };
}

/** The Supplement to the Third Part, from CCEL's whole Summa: 99 questions and two appendices, none numbered in the text. */
async function supplement() {
  const lines = (await cached("https://ccel.org/ccel/a/aquinas/summa/cache/summa.txt", "ccel/summa.txt")).toString("utf8").replace(/\r\n?/g, "\n").split("\n");
  const a = lines.findIndex((l) => /^SUPPLEMENT \(XP\)/.test(l));
  const z = lines.findIndex((l, i) => i > a && /^ *Index of Scripture References/.test(l));
  if (a < 0 || z < 0) throw new Error("Supplement: the text's layout has changed");
  const bar = (l) => /^\s*_{20,}\s*$/.test(l ?? "");
  const afterBar = (i) => {
    let k = i - 1;
    while (k > a && !lines[k].trim()) k--;
    return bar(lines[k]);
  };
  // A run of lines at one indent, joined: a question's heading (two spaces) or an article's (four).
  const joined = (i, indent) => {
    const out = [];
    for (let j = i; j < z && lines[j].trim() && /^ +/.exec(lines[j])[0].length === indent; j++) out.push(lines[j].trim());
    return out.join(" ");
  };
  const questions = [];
  let appendix = 0;
  let treatise = false;
  let n = 0;
  let paras = null;
  let buf = [];
  const flush = () => {
    if (paras && buf.length) paras.push(...prose(buf).map(unlink));
    buf = [];
  };
  for (let i = a + 1; i < z; i++) {
    const l = lines[i];
    if (bar(l)) {
      flush();
      continue;
    }
    if (/^Appendix (\d)$/.test(l.trim())) {
      flush();
      appendix = +l.trim().slice(-1);
      n = 0;
      continue;
    }
    const indent = /^ */.exec(l)[0].length;
    // A treatise's heading ("MATRIMONY (QQ[41]-67)") stands over its first question, whose
    // heading then comes next at three spaces.
    if (indent === 2 && /\(QQ\[\d+\]/i.test(l) && afterBar(i)) {
      flush();
      treatise = true;
      continue;
    }
    const isHead = (indent === 2 && /^ {2}[A-Z(]/.test(l) && afterBar(i)) || (treatise && indent === 3 && l.trim() && l.trim() === l.trim().toUpperCase());
    if (l.trim()) treatise = false;
    if (isHead) {
      flush();
      const head = joined(i, indent);
      while (i + 1 < z && lines[i + 1].trim()) i++;
      n++;
      const name = head.replace(/\s*\[\*[^\]]*\]\]?/g, "").replace(/\*/g, "").replace(/\s*\((\w+(?:-\w+)?) ARTICLES?\)$/i, "").replace(/^TWO ARTICLES ON PURGATORY$/, "OF PURGATORY");
      paras = [];
      questions.push({ title: appendix ? `Appendix ${appendix}${appendix === 1 ? `, Question ${n}` : ""}` : `Question ${n}`, sub: capsTitle(name), paras, appendix });
      continue;
    }
    if (indent === 4 && paras && afterBar(i)) {
      flush();
      const head = joined(i, 4);
      while (i + 1 < z && lines[i + 1].trim()) i++;
      const k = paras.filter((p) => p.startsWith("## Article")).length + 1;
      paras.push(`## Article ${k}. ${unlink(head)}`);
      continue;
    }
    if (paras) buf.push(l);
  }
  flush();
  const main = questions.filter((q) => !q.appendix);
  if (main.length !== 99 || questions.length !== 102) throw new Error(`Supplement: ${main.length} questions and ${questions.length - main.length} in appendices (expected 99 and 3)`);
  const part = (id, title, sub, from, to) => ({ id, title, sub, sections: questions.slice(from, to).map(({ appendix: _a, ...q }) => q) });
  return [
    part("supp-1", "Supplement: Penance, Extreme Unction and Orders", "Questions 1 to 40", 0, 40),
    part("supp-2", "Supplement: Matrimony", "Questions 41 to 68", 40, 68),
    part("supp-3", "Supplement: The Resurrection and the Last Things", "Questions 69 to 99, and two appendices", 68, 102),
  ];
}

async function imitation() {
  const lines = rules(span(await gutenberg(1653), /^THE FIRST BOOK$/, /^\*\*\* END OF THE PROJECT GUTENBERG/));
  const BOOKS = ["FIRST", "SECOND", "THIRD", "FOURTH"];
  const starts = lines.reduce((acc, l, i) => (/^THE (FIRST|SECOND|THIRD|FOURTH) BOOK$/.test(l.trim()) ? [...acc, i] : acc), []);
  if (starts.length !== 4) throw new Error(`Imitation: ${starts.length} books (expected 4)`);
  const parts = starts.map((from, b) => {
    const book = lines.slice(from + 1, starts[b + 1] ?? lines.length);
    const name = book.find((l) => l.trim())?.trim() ?? "";
    const secs = sections(
      book,
      (l, i) => {
        const m = /^CHAPTER ([IVXL]+)$/.exec(l.trim());
        if (!m) return null;
        // The chapter's title, in capitals, can run over two lines.
        const from = book.findIndex((x, j) => j > i && x.trim());
        const to = book.findIndex((x, j) => j > from && !x.trim());
        const sub = book.slice(from, to < 0 ? undefined : to).map((x) => x.trim()).join(" ");
        return { title: `Chapter ${fromRoman(m[1])}`, sub: capsTitle(sub) };
      },
    );
    // Each chapter's own title line opens its text; it is the section's sub already.
    for (const s of secs) if (s.paras[0] && s.paras[0].toLowerCase().replace(/\W/g, "") === s.sub.toLowerCase().replace(/\W/g, "")) s.paras.shift();
    return { id: `book-${b + 1}`, title: `The ${titleCase(BOOKS[b].toLowerCase())} Book`, sub: capsTitle(name), sections: secs };
  });
  const counts = parts.map((p) => p.sections.length).join(", ");
  if (counts !== "25, 12, 59, 18") throw new Error(`Imitation: chapters ${counts} (expected 25, 12, 59, 18)`);
  return {
    id: "imitation",
    preview: { part: "book-1", section: 0 },
    tradition: "catholic",
    title: "The Imitation of Christ",
    author: "Thomas à Kempis",
    translator: "William Benham",
    year: "1886",
    written: "about 1418 to 1427",
    sources: [gut(1653)],
    licence: PD,
    gist: "Four short books of counsel for the inner life, from the Brethren of the Common Life: contempt of the world, the inward life, the soul's talk with Christ, and the Sacrament.",
    parts,
  };
}

// The early Church.

const FATHERS = [
  [/^THE FIRST EPISTLE OF CLEMENT/, "1-clement", "The First Epistle of Clement", "To the Corinthians", /^1 Clem\. (Prologue|\d+)$/],
  [/^AN ANCIENT HOMILY/, "2-clement", "An Ancient Homily", "Known as the Second Epistle of Clement", /^2 Clem\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF IGNATIUS TO THE EPHESIANS/, "ign-eph", "Ignatius to the Ephesians", "", /^IgnEph\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF IGNATIUS TO THE MAGNESIANS/, "ign-magn", "Ignatius to the Magnesians", "", /^IgnMagn\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF IGNATIUS TO THE TRALLIANS/, "ign-trall", "Ignatius to the Trallians", "", /^IgnTrall\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF IGNATIUS TO THE ROMANS/, "ign-rom", "Ignatius to the Romans", "", /^IgnRom\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF IGNATIUS TO THE PHILADELPHIANS/, "ign-phld", "Ignatius to the Philadelphians", "", /^IgnPhld\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF IGNATIUS TO THE SMYRNAEANS/, "ign-smyrn", "Ignatius to the Smyrnaeans", "", /^IgnSmyrn\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF IGNATIUS TO POLYCARP/, "ign-pol", "Ignatius to Polycarp", "", /^IgnPol\. (Prologue|\d+)$/],
  [/^THE EPISTLE OF POLYCARP/, "polycarp", "The Epistle of Polycarp", "To the Philippians", /^PolPhil\. (Prologue|\d+)$/],
  [/^THE LETTER OF THE SMYRNAEANS/, "martyrdom", "The Martyrdom of Polycarp", "The letter of the Smyrnaeans", /^MartPol\. (Prologue|\d+)$/],
  [/^THE TEACHING OF THE LORD TO THE GENTILES/, "didache", "The Didache", "The Teaching of the Lord to the Gentiles by the Twelve Apostles", /^Did\. (\d+)$/],
  [/^THE EPISTLE OF BARNABAS/, "barnabas", "The Epistle of Barnabas", "", /^Barn\. (\d+)$/],
  [/^THE SHEPHERD OF HERMAS/, "hermas", "The Shepherd of Hermas", "Visions, Mandates and Parables", /^(Vision \d+|Revelation \d+|Mandate \d+|Parables Which He Spake With Me|Another Parable|Parable \d+)$/],
  [/^THE EPISTLE TO DIOGNETUS/, "diognetus", "The Epistle to Diognetus", "", /^Diogn\. (\d+)$/],
];

async function fathers() {
  const lines = ccel(await cached("https://ccel.org/ccel/l/lightfoot/fathers/cache/fathers.txt", "ccel/fathers.txt"));
  const starts = FATHERS.map(([head]) => lines.findIndex((l) => head.test(l)));
  if (starts.some((s) => s < 0)) throw new Error(`Apostolic Fathers: missing ${FATHERS[starts.findIndex((s) => s < 0)][2]}`);
  let parable = 0;
  const parts = FATHERS.map(([, id, title, sub, chapter], k) => {
    const body = lines.slice(starts[k] + 1, starts[k + 1] ?? lines.length).filter((l) => !/^\s*\[\d+\] /.test(l));
    const secs = sections(body, (l) => {
      const m = chapter.exec(l.trim());
      if (!m) return null;
      const t = m[1] ?? m[0];
      if (/^(Parables Which|Another Parable|Parable \d+)/.test(m[0])) return { title: `Parable ${++parable}` };
      if (/^(Vision|Revelation|Mandate) \d+$/.test(m[0])) return { title: m[0] };
      return { title: t === "Prologue" ? "Prologue" : `Chapter ${t}` };
    });
    for (const s of secs) s.paras = s.paras.filter((p) => !/^(DIDACHE\)|\(also known as)/.test(p)).map(unlink);
    return { id, title, ...(sub && { sub }), sections: secs };
  });
  const hermas = parts.find((p) => p.id === "hermas").sections.length;
  if (hermas !== 27 || parts.find((p) => p.id === "didache").sections.length !== 16) throw new Error(`Apostolic Fathers: Hermas ${hermas} (expected 27), Didache ${parts.find((p) => p.id === "didache").sections.length} (expected 16)`);
  return {
    id: "fathers",
    preview: { part: "didache", section: 0 },
    tradition: "early",
    title: "The Apostolic Fathers",
    sub: "Clement, Ignatius, Polycarp, the Didache, Barnabas, Hermas and Diognetus",
    author: "The generation after the apostles",
    translator: "J. B. Lightfoot and J. R. Harmer",
    year: "1891",
    written: "about 70 to 150",
    sources: [ccelSource("Lightfoot, The Apostolic Fathers", "lightfoot/fathers")],
    licence: PD,
    gist: "The earliest Christian writings outside the New Testament: letters of bishops on their way to martyrdom, a church order with the oldest eucharistic prayers, and Hermas's visions of repentance.",
    parts,
  };
}

async function confessions() {
  const lines = rules(span(await gutenberg(3296), /^BOOK I$/, /^\*\*\* END OF THE PROJECT GUTENBERG/));
  const secs = sections(lines, (l) => {
    const m = /^BOOK ([IVX]+)$/.exec(l.trim());
    return m && { title: `Book ${fromRoman(m[1])}` };
  });
  if (secs.length !== 13) throw new Error(`Confessions: ${secs.length} books (expected 13)`);
  const SUBS = ["Infancy and boyhood", "The theft of the pears", "Carthage, and Manichaeism", "Friends, and a friend's death", "Faustus, Rome and Milan", "Ambrose, and Monica in Milan", "The search for God's nature", "The garden in Milan", "Baptism, and Monica's death", "Memory", "Time and eternity", "Heaven and earth", "The days of creation"];
  secs.forEach((s, i) => (s.sub = SUBS[i]));
  return {
    id: "confessions",
    preview: { part: "confessions", section: 0 },
    tradition: "early",
    title: "The Confessions of Saint Augustine",
    author: "Augustine of Hippo",
    translator: "E. B. Pusey",
    year: "1838",
    written: "397 to 400",
    sources: [gut(3296)],
    licence: PD,
    gist: "Augustine's life told to God as a prayer, from infancy to his conversion in a Milan garden and his mother's death, then memory, time and the opening of Genesis.",
    parts: [{ id: "confessions", title: "The Confessions", sections: secs }],
  };
}

async function benedict() {
  const lines = ccel(await cached("https://ccel.org/ccel/b/benedict/rule/cache/rule.txt", "ccel/rule.txt"));
  const body = span(lines, /^\s*PROLOGUE\s*$/);
  const secs = sections(body, (l, i) => {
    if (/^PROLOGUE$/.test(l.trim())) return { title: "Prologue" };
    const m = /^CHAPTER ([IVXL]+)$/.exec(l.trim());
    if (!m) return null;
    const sub = body.slice(i + 1).find((x) => x.trim())?.trim() ?? "";
    return { title: `Chapter ${fromRoman(m[1])}`, sub: sub.length < 120 ? sub.replace(/\.$/, "") : "" };
  });
  for (const s of secs) if (s.sub && s.paras[0]?.replace(/\.$/, "") === s.sub) s.paras.shift();
  if (secs.length !== 74) throw new Error(`Rule of Benedict: ${secs.length} sections (expected the prologue and 73 chapters)`);
  return {
    id: "benedict",
    preview: { part: "rule", section: 0 },
    tradition: "early",
    title: "The Holy Rule of Saint Benedict",
    author: "Benedict of Nursia",
    translator: "Boniface Verheyen",
    year: "1949",
    written: "about 530",
    sources: [ccelSource("The Holy Rule of St. Benedict", "benedict/rule")],
    licence: PD,
    gist: "The rule for monks that shaped Western monasticism: the abbot, obedience, silence and humility, the hours of the Divine Office, work, reading and the welcome of guests.",
    note: "Verheyen's translation was printed at St. Benedict's Abbey, Atchison, in 1906 and revised in 1949; CCEL and Project Gutenberg publish it as public domain, its copyright not renewed. Check before reuse outside the United States.",
    parts: [{ id: "rule", title: "The Rule", sections: secs }],
  };
}

// Reformed and Baptist confessions, from Wikisource.

async function helvetic() {
  const page = "The Creeds of Christendom: with a History and Critical Notes/Volume III/Appendix: The Second Helvetic Confession";
  const paras = wsText(await wsPage(page, "second-helvetic"));
  const start = paras.findIndex((p) => /^CHAPTER I\.\s*[—-]/.test(p));
  if (start < 0) throw new Error("Second Helvetic: the text's layout has changed");
  // One heading on the page keeps a stray template opening ("{{c|CHAPTER XIII..."); strip it.
  const body = paras.slice(start).filter((p) => !/^(↑|Public domain)/.test(p)).map((p) => p.replace(/^\{\{c\|/, ""));
  const secs = [];
  for (const p of body) {
    const m = /^CHAPTER ([IVXL]+)\.\s*[—-]+\s*(.+?)\.?$/.exec(p);
    if (m) secs.push({ title: `Chapter ${fromRoman(m[1])}`, sub: capsTitle(m[2]), paras: [] });
    else secs.at(-1)?.paras.push(p.replace(/\s*—\s*/g, ", "));
  }
  if (secs.length !== 30) throw new Error(`Second Helvetic: ${secs.length} chapters (expected 30)`);
  return {
    id: "helvetic",
    preview: { part: "confession", section: 0 },
    tradition: "reformed",
    title: "The Second Helvetic Confession",
    author: "Heinrich Bullinger",
    translator: "the 1676 English translation, as Philip Schaff printed it",
    year: "1882",
    written: "1561, published 1566",
    sources: [ws(page)],
    licence: PD,
    gist: "Bullinger's personal confession, adopted by the Swiss churches and then by Reformed churches from Scotland to Hungary: the most widely received of the Reformed confessions after Heidelberg.",
    parts: [{ id: "confession", title: "The Confession", sections: secs }],
  };
}

async function baptist() {
  const paras = wsText(await wsPage("1689 Baptist Confession of Faith", "baptist-1689"));
  // The page's contents list ("1 Chapter 1: ...") is dropped as furniture, so the first heading left is the text's.
  const start = paras.findIndex((p) => /^Chapter 1: Of the Holy Scriptures$/.test(p));
  if (start < 0) throw new Error("1689: the text's layout has changed");
  const secs = [];
  for (const p of paras.slice(start)) {
    const m = /^Chapter (\d+): (.+)$/.exec(p);
    if (m) secs.push({ title: `Chapter ${m[1]}`, sub: m[2], paras: [] });
    else if (/^Closing Statement/.test(p)) secs.push({ title: "Conclusion", sub: "The closing statement, and those who signed it", paras: [] });
    else secs.at(-1)?.paras.push(p);
  }
  if (secs.filter((s) => s.title.startsWith("Chapter")).length !== 32) throw new Error(`1689: ${secs.length} sections (expected 32 chapters)`);
  return {
    id: "baptist-1689",
    preview: { part: "confession", section: 0 },
    tradition: "baptist",
    title: "The Second London Baptist Confession of Faith",
    sub: "The 1689 Baptist Confession",
    author: "The Particular Baptist churches of England and Wales",
    year: "1689",
    written: "1677, adopted 1689",
    sources: [ws("1689 Baptist Confession of Faith")],
    licence: PD,
    gist: "The Westminster Confession recast by the Particular Baptists: the same Calvinist doctrine, with the church as a gathered congregation and baptism for believers only.",
    note: "Wikisource does not name the printing its text was taken from; the wording follows the 1677 and 1689 editions.",
    parts: [{ id: "confession", title: "The Confession", sections: secs }],
  };
}

// Methodist.

async function wesley() {
  const lines = ccel(await cached("https://ccel.org/ccel/w/wesley/sermons/cache/sermons.txt", "ccel/sermons.txt"));
  const SERIES = ["First", "Second", "Third", "Fourth", "Fifth"];
  const starts = SERIES.map((s) => lines.findIndex((l) => new RegExp(`^\\s{10,}${s} Series\\s*$`).test(l)));
  if (starts.some((s) => s < 0)) throw new Error("Wesley: the series' headings have moved");
  const parts = SERIES.map((s, k) => {
    const body = lines.slice(starts[k] + 1, starts[k + 1] ?? lines.length).filter((l) => !/^\s*\[\d+\] /.test(l));
    const secs = sections(body, (l, i) => {
      const m = /^Sermon (\d+)/.exec(l.trim());
      if (!m || /^\s/.test(l)) return null;
      const title = unlink(body.slice(i + 1).find((x) => x.trim())?.trim() ?? "");
      return { title: `Sermon ${m[1]}`, sub: title };
    });
    for (const s of secs) {
      s.paras = s.paras.map(unlink).filter((p) => p && p !== s.sub);
    }
    const nums = secs.map((x) => +x.title.slice(7));
    return { id: `series-${k + 1}`, title: `The ${s} Series`, sub: `Sermons ${nums[0]} to ${nums.at(-1)}`, sections: secs };
  });
  const n = parts.reduce((a, p) => a + p.sections.length, 0);
  if (n !== 141) throw new Error(`Wesley: ${n} sermons (expected 141)`);
  return {
    id: "wesley",
    preview: { part: "series-1", section: 0 },
    tradition: "methodist",
    title: "Sermons on Several Occasions",
    author: "John Wesley",
    year: "1872",
    written: "1746 to 1790",
    sources: [ccelSource("Wesley, Sermons on Several Occasions", "wesley/sermons")],
    licence: PD,
    gist: "Wesley's sermons as Thomas Jackson collected them: the first fifty-three are the standard doctrine of Methodism, on faith, the new birth, assurance and Christian perfection.",
    parts,
  };
}

// ── building ──────────────────────────────────────────────────────────────

export const TRADITIONS = ["early", "catholic", "lutheran", "reformed", "anglican", "orthodox", "baptist", "methodist"];
/**
 * A taste of the text for its card, shipped in the catalogue so a work can be
 * read a little before it is installed. `at` names where to start (a part id,
 * a section index, and a paragraph to start from, else the first); the taste
 * is the paragraphs from there, proofs left out, up to about `max`
 * characters, the last cut at a word with an ellipsis. The heading over them
 * is kept as `head`. Questions and answers keep their marks so the card sets
 * them as the reader does.
 */
export function preview(parts, at = {}, max = 360) {
  const part = parts.find((p) => p.id === at.part) ?? parts[0];
  const sec = part.sections[at.section ?? 0];
  let i = at.from ? sec.paras.findIndex((p) => at.from.test(p)) : 0;
  if (i < 0) throw new Error(`preview: ${at.from} not in ${sec.title}`);
  let head = sec.paras.slice(0, i + 1).findLast((p) => p.startsWith("## "))?.slice(3);
  const paras = [];
  let n = 0;
  for (const p0 of sec.paras.slice(i)) {
    if (p0.startsWith("## ")) {
      if (paras.length) break;
      head = p0.slice(3);
      continue;
    }
    if (p0.startsWith("Proofs: ")) continue;
    if (n >= max * 0.6 && paras.length) break;
    // The catalogue is read on a card: no em dashes there (AGENTS.md), even the book's own.
    const p = p0.replace(/\s*\u2014\s*/g, ", ");
    const room = max - n;
    if (p.length <= room) paras.push(p);
    else {
      const cut = p.slice(0, room).replace(/\s+\S*$/, "").replace(/[,;:.]$/, "");
      if (cut.length > 40 || !paras.length) paras.push(`${cut}…`);
      break;
    }
    n += p.length;
  }
  return { from: parts.length > 1 ? `${part.title}, ${sec.title}` : sec.title, ...(head && { head }), paras };
}
const words = (secs) => secs.reduce((n, s) => n + s.paras.join(" ").split(/\s+/).length, 0);

async function main() {
  const only = process.argv.slice(2);
  const builders = { fathers, confessions, benedict, summa, trent, baltimore, imitation, concord, westminster, unity, institutes, helvetic, articles, philaret, "baptist-1689": baptist, wesley };
  const catalogue = [];
  let old = [];
  try {
    old = JSON.parse(readFileSync(new URL("../../public/data/works.json", import.meta.url), "utf8"));
  } catch {
    /* first build */
  }
  for (const [id, build] of Object.entries(builders)) {
    if (only.length && !only.includes(id)) {
      const kept = old.find((w) => w.id === id);
      if (kept) catalogue.push(kept);
      continue;
    }
    const w = await build();
    if (!TRADITIONS.includes(w.tradition)) throw new Error(`${w.title}: no tradition "${w.tradition}"`);
    const parts = [];
    for (const p of w.parts) {
      for (const s of p.sections) if (!s.paras.length) throw new Error(`${w.title}, ${p.title}: "${s.title}" is empty`);
      const path = writeJson(`works/${w.id}/${p.id}.json`, { sections: p.sections });
      const bytes = readFileSync(path).length;
      parts.push({ id: p.id, title: p.title, ...(p.sub && { sub: p.sub }), words: words(p.sections), bytes, sections: p.sections.map((s) => ({ title: s.title, ...(s.sub && { sub: s.sub }) })) });
    }
    const { parts: _p, ...meta } = w;
    const entry = { ...meta, preview: preview(w.parts, w.preview), words: parts.reduce((n, p) => n + p.words, 0), bytes: parts.reduce((n, p) => n + p.bytes, 0), parts };
    catalogue.push(entry);
    console.log(`  ${w.id.padEnd(12)} ${String(parts.length).padStart(3)} parts ${String(parts.reduce((n, p) => n + p.sections.length, 0)).padStart(4)} sections ${String(entry.words).padStart(8)} words ${Math.round(entry.bytes / 1024)} KB`);
  }
  writeJson("works.json", catalogue);
}

// Built when run, not when a test imports the parsers.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
