/** What a category must satisfy to work in the game. Used by the unit test and check-categories. */
import { CATEGORIES, GROUPS } from '../src/data/categories.js';
import { CATEGORY_ICONS } from '../src/data/categoryIcons.js';

export const CARDS = 20; // every board today; the layout is tuned to it
export const MAX_NAME = 22; // longest that ships now: "Martin Luther King Jr."
export const MAX_WORD = 13; // "Massachusetts"

export function problemsWith(cat, { icons = CATEGORY_ICONS } = {}) {
  const out = [];
  const names = cat.items.map((i) => i.name);
  if (!/^[a-z][a-z0-9-]*$/.test(cat.id)) out.push(`id "${cat.id}" must be lowercase letters, digits or dashes`);
  if (!cat.name?.trim()) out.push('no name');
  if (!cat.blurb?.trim()) out.push('no blurb');
  if (names.length !== CARDS) out.push(`${names.length} cards, needs ${CARDS}`);
  if (new Set(cat.items.map((i) => i.id)).size !== names.length) out.push('two cards share the same id');
  if (!icons[cat.id]) out.push('no icon in src/data/categoryIcons.js');
  for (const { id, name } of cat.items) {
    if (name !== name.trim() || /\s{2,}/.test(name)) out.push(`"${name}" has stray spaces`);
    if (id === `${cat.id}-`) out.push(`"${name}" has no Latin letters or digits, so it gets no id`);
    if (name.length > MAX_NAME) out.push(`"${name}" is ${name.length} characters, the limit is ${MAX_NAME}`);
    const long = name.split(/[\s-]+/).find((w) => w.length > MAX_WORD);
    if (long) out.push(`"${long}" is a ${long.length}-letter word, the limit is ${MAX_WORD}`);
  }
  return out;
}

export function checkAll() {
  const seen = new Map();
  const report = CATEGORIES.map((c) => {
    const problems = problemsWith(c);
    if (seen.has(c.id)) problems.push(`id already used by "${seen.get(c.id)}"`);
    seen.set(c.id, c.name);
    return { id: c.id, name: c.name, problems };
  });
  return { report, groups: GROUPS.length };
}
