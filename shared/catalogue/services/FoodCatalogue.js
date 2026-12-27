/* FoodCatalogue «M» · diagram V2 · feature: shared/catalogue · status: built */

/** The food type of the tubs made by cooking */
const MEAL_PREP = 'Meal prep';

/**
 * Links on the diagram:
 *   ◇── FoodFamily [1 to 0..*] (aggregation) indexes
 *
 * Every food family with its items, loaded by LocalRepository.loadCatalogue().
 * new FoodCatalogue(families)   families: FoodFamily models, each holding its FoodItems
 *
 * search(text) is the prototype's suggestFoods(): it forgives typos (Levenshtein distance) and plurals.
 * What it searches, as the prototype's searchIndex(): every family's name, its icon name when that differs
 * (beef is found as "steak"), and the name of each item in a family with more than one ("penne", "breast").
 * and the other names (aliases) of every item ("double cream", not in the prototype).
 * A one-item family is found by its family name only. A family hit gives the family's first item.
 * Meal prep tubs are never found: they come from cooking, not from a shop.
 */
export class FoodCatalogue {
  /** -String catalogueVersion */
  catalogueVersion = null;

  #families = new Map();
  #items = new Map();

  constructor(families = [], catalogueVersion = 'sample') {
    this.catalogueVersion = catalogueVersion;
    for (const family of families) {
      this.#families.set(family.familyId, family);
      for (const item of family.getItems()) this.#items.set(item.itemId, item);
    }
  }

  /** +findFamily(String familyId) FoodFamily · or null */
  findFamily(familyId) {
    return this.#families.get(familyId) ?? null;
  }

  /** +findItem(String itemId) FoodItem · or null */
  findItem(itemId) {
    return this.#items.get(itemId) ?? null;
  }

  /** +search(String text) List<FoodItem> · best first: exact, then starts with, then contains, then near misses */
  search(text) {
    const q = String(text ?? '').trim().toLowerCase();
    if (!q) return [];
    const qs = q.length > 3 ? q.replace(/(es|s)$/, '') : q;
    const tol = q.length >= 6 ? 2 : q.length >= 4 ? 1 : 0;
    const best = new Map();
    for (const { item, text: n } of this.#index()) {
      let score = null;
      if (n === q || n === qs) score = 0;
      else if (n.startsWith(q)) score = 1;
      else if (q.length >= 2 && n.includes(q)) score = 2;
      else if (tol) {
        const d = Math.min(lev(q, n), lev(qs, n), lev(q, n.slice(0, q.length)));
        if (d <= tol) score = 2 + d;
      }
      const seen = best.get(item.itemId);
      if (score !== null && (!seen || score < seen.score)) best.set(item.itemId, { item, score, len: n.length });
    }
    return [...best.values()].sort((a, b) => a.score - b.score || a.len - b.len).map((hit) => hit.item);
  }

  /** +findByAlias(String printedName) List<FoodItem> · items whose name or alias is exactly this (ignoring case) */
  findByAlias(printedName) {
    return [...this.#items.values()].filter((item) => item.matchesAlias(printedName));
  }

  /** The search entries: { item, text }, as the prototype's searchIndex() */
  #index() {
    const out = [];
    for (const family of this.#families.values()) {
      const items = family.getItems();
      if (!items.length || family.foodType === MEAL_PREP) continue;
      out.push({ item: items[0], text: String(family.familyName).toLowerCase() });
      const key = String(family.familyId).replace(/^fam-/, '').replace(/-/g, ' ');
      if (family.iconName && family.iconName !== key) out.push({ item: items[0], text: family.iconName });
      if (items.length > 1) for (const item of items) out.push({ item, text: String(item.itemName).toLowerCase() });
      for (const item of items) for (const alias of item.aliases ?? []) out.push({ item, text: alias.toLowerCase() });
    }
    return out;
  }
}

/** Levenshtein distance between two strings (the prototype's lev). */
function lev(a, b) {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
