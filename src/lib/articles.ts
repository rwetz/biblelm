// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The confessions side by side: which article of each speaks to a topic of
// faith. Found by rule from the articles' own headings ("Of Baptism", "On the
// Church"): the shortest heading that answers the topic's pattern, so "Of
// Baptism" is chosen over "Of Sin after Baptism". The Heidelberg Catechism is
// headed by Lord's Day, not topic, so its days are named here by hand, from
// its questions.

import type { Work } from "./works";

export interface Topic {
  id: string;
  label: string;
  /** Matched against an article's heading (its `sub`). */
  pattern: RegExp;
  /** The Heidelberg's Lord's Day on it, where it has one. */
  heidelberg?: number;
}

export const FAITH_TOPICS: Topic[] = [
  { id: "scripture", label: "Holy Scripture", pattern: /scripture|written word/i },
  { id: "god", label: "God and the Trinity", pattern: /trinity|one only god|^(of|on) god(?!'s)\b/i, heidelberg: 8 },
  { id: "creation", label: "Creation", pattern: /creation/i, heidelberg: 9 },
  { id: "providence", label: "Providence", pattern: /providence/i, heidelberg: 10 },
  { id: "sin", label: "The fall and sin", pattern: /\bfall\b|original|birth-sin/i, heidelberg: 3 },
  { id: "freewill", label: "Free will", pattern: /free.?will/i },
  { id: "election", label: "Predestination and election", pattern: /decree|predestination|election/i },
  { id: "christ", label: "Christ the mediator", pattern: /mediator|son of god|incarnation|true god and man/i, heidelberg: 6 },
  { id: "spirit", label: "The Holy Spirit", pattern: /^(of|on|that) the holy (ghost|spirit)/i, heidelberg: 20 },
  { id: "justification", label: "Justification", pattern: /justification/i, heidelberg: 23 },
  { id: "repentance", label: "Repentance", pattern: /repentance|penance/i, heidelberg: 33 },
  { id: "works", label: "Good works", pattern: /good works/i, heidelberg: 32 },
  { id: "law", label: "The law of God", pattern: /law of god|commandments of god/i, heidelberg: 34 },
  { id: "worship", label: "Worship and the Sabbath", pattern: /worship(?! of the saints)|sabbath/i, heidelberg: 38 },
  { id: "church", label: "The Church", pattern: /^(of|on) the (catholic (christian |and holy )?)?church\b/i, heidelberg: 21 },
  { id: "sacraments", label: "The sacraments", pattern: /sacraments/i, heidelberg: 25 },
  { id: "baptism", label: "Baptism", pattern: /^(of|on) (holy )?baptism$/i, heidelberg: 26 },
  { id: "supper", label: "The Lord's Supper", pattern: /lord'?s supper|holy supper|eucharist/i, heidelberg: 28 },
  { id: "marriage", label: "Marriage", pattern: /marriage(?! of priests)|matrimony|wedlock/i },
  { id: "magistrate", label: "The civil magistrate", pattern: /magistra|civil affairs/i },
  { id: "judgment", label: "The last judgment", pattern: /judg(e)?ment/i, heidelberg: 19 },
];

/** The confessions and catechisms compared, as [work, part]. */
export const CONFESSIONS: { work: string; part: string; label: string }[] = [
  { work: "concord", part: "augsburg", label: "Augsburg Confession" },
  { work: "unity", part: "belgic", label: "Belgic Confession" },
  { work: "unity", part: "heidelberg", label: "Heidelberg Catechism" },
  { work: "articles", part: "articles", label: "Thirty-nine Articles" },
  { work: "helvetic", part: "confession", label: "Second Helvetic" },
  { work: "westminster", part: "confession", label: "Westminster Confession" },
  { work: "baptist-1689", part: "confession", label: "1689 Baptist Confession" },
  { work: "baltimore", part: "lessons", label: "Baltimore Catechism" },
];

export interface Article {
  work: string;
  part: number;
  partId: string;
  section: number;
  label: string;
  title: string;
  sub?: string;
}

/** Where each confession in `works` speaks to `topic`, in the order above. */
export function articlesOn(topic: Topic, works: Work[]): Article[] {
  const out: Article[] = [];
  for (const c of CONFESSIONS) {
    const w = works.find((x) => x.id === c.work);
    const part = w?.parts.findIndex((p) => p.id === c.part) ?? -1;
    if (!w || part < 0) continue;
    const sections = w.parts[part]!.sections;
    let section = -1;
    if (c.part === "heidelberg") section = topic.heidelberg ? topic.heidelberg - 1 : -1;
    else {
      let best = Infinity;
      sections.forEach((s, i) => {
        const head = s.sub ?? "";
        if (topic.pattern.test(head) && head.length < best) {
          best = head.length;
          section = i;
        }
      });
    }
    const s = sections[section];
    if (s) out.push({ work: w.id, part, partId: c.part, section, label: c.label, title: s.title, sub: s.sub });
  }
  return out;
}
