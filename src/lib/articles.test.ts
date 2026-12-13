import { describe, expect, it } from "vitest";
import { articlesOn, FAITH_TOPICS } from "./articles";
import type { Work } from "./works";

const work = (id: string, part: string, subs: string[]): Work =>
  ({ id, parts: [{ id: part, title: part, words: 0, bytes: 0, sections: subs.map((sub, i) => ({ title: `Article ${i + 1}`, sub })) }] }) as unknown as Work;
const topic = (id: string) => FAITH_TOPICS.find((t) => t.id === id)!;

describe("the confessions side by side", () => {
  const articles = work("articles", "articles", ["Of the Church", "Of Sin after Baptism", "Of Baptism", "Of the Lord's Supper"]);
  const heidelberg = work("unity", "heidelberg", Array.from({ length: 52 }, (_, i) => `Questions ${i}`));

  it("takes the shortest heading that answers, so a side mention is passed over", () => {
    const [a] = articlesOn(topic("baptism"), [articles]);
    expect(a!.sub).toBe("Of Baptism");
  });

  it("finds the Heidelberg's Lord's Day by its table", () => {
    const [a] = articlesOn(topic("supper"), [heidelberg]);
    expect(a!.section).toBe(27);
    expect(articlesOn(topic("freewill"), [heidelberg])).toEqual([]);
  });

  it("keeps the confessions in their order and skips what is not installed", () => {
    expect(articlesOn(topic("church"), [articles, heidelberg]).map((a) => a.label)).toEqual(["Heidelberg Catechism", "Thirty-nine Articles"]);
  });
});
