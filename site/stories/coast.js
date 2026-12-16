import { A, C, S, flag, not, mod, item, roll, outcome, stat, theme, thinkingMarks } from "./helpers.js";

// Short forms shared by the two coastal tales. Scene coordinates are for the journal.
export const place = (x, y, title, kicker, text, actions, extra) => S(title, kicker, text, actions, { map: [x, y], ...extra });
export const person = (name, role, glyph, met, text) => ({ name, role, glyph, met, notes: [{ text }] });
export const object = (name, glyph, description) => ({ name, glyph, description });
export const link = (id, from, title, text) => ({ id, from, title, text, effects: { stats: { insight: 1 } } });
export const talk = (id, label, text, effects = {}) =>
  A(id, label, "TALK", { ...effects, flags: { [id]: true }, stats: { trust: 1 } }, text, { visible: not(flag(id)) });
export const finish = (id, label, text, extra) => A(id, label, "CHOOSE", { ending: id }, text, extra);
export const trial = (id, label, skill, to, gear, bonus, win, miss) =>
  C(
    id,
    label,
    "CHOOSE",
    roll(
      "nerve",
      8,
      outcome(win, { to, stats: { nerve: 1 }, flags: { [id]: true } }),
      outcome(miss, { to, stats: { nerve: -1 } }),
      { skill: { kind: skill }, mods: [mod(bonus, 2, item(gear)), mod("Survival", 1, theme("survival"))] },
    ),
  );
export const stats = {
  version: 2,
  revision: 1,
  voice: 3,
  region: "Africa",
  duration: "10–15 min",
  initialStats: { trust: 0, insight: 0, nerve: 1 },
  statLabels: { trust: "Trust", insight: "Insight", nerve: "Nerve" },
  marks: [
    ...thinkingMarks(3),
    { id: "steady", title: "Steady hands", text: "Finish with at least three nerve.", when: stat("nerve", 3) },
    { id: "friends", title: "In good company", text: "Earn three points of trust.", when: stat("trust", 3) },
  ],
};
