/** Search over category names and the public card lists. Secrets are never involved. */
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/**
 * Returns [{ category, card }]. Categories whose name matches come first (card is null);
 * the rest are there because `card` matched. Order within each part is kept.
 */
export function findCategories(categories, query) {
  const q = plain(query);
  if (!q) return categories.map((category) => ({ category, card: null }));
  const byName = [];
  const byCard = [];
  for (const category of categories) {
    if (plain(category.name).includes(q)) {
      byName.push({ category, card: null });
      continue;
    }
    const card = category.items.find((i) => plain(i.name).includes(q));
    if (card) byCard.push({ category, card: card.name });
  }
  return [...byName, ...byCard];
}
