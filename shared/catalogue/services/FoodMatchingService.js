/* FoodMatchingService «M» · diagram V2 · feature: shared/catalogue · status: built */

/** Shop abbreviations on the mock receipts, written out (CHKN BREAST is chicken breast) */
export const ABBREVIATIONS = { chkn: 'chicken', ched: 'cheddar', yog: 'yoghurt' };

/** Words that say how a food is sold, not what it is: dropped before matching */
export const PACK_WORDS = new Set(['pk', 'pack', 'multipack', 'fresh', 'loose', 'organic', 'large', 'medium', 'small', 'each', 'fillet', 'fillets']);

/** What a line scores when it only matches by its consonants, the way garbled OCR text does (the prototype's unsure 0.55) */
const SKELETON_SCORE = 0.55;
/** What a line scores when the catalogue search finds it with a typo or a part of the name */
const SEARCH_SCORE = 0.8;
/** A family with several items where the line doesn't say which: the match is a little less sure (it also decides ties) */
const AMBIGUOUS_FACTOR = 0.9;
/** Below this average word score (before the factor above) a line is not matched at all */
const MIN_SCORE = 0.5;
/** A line that matched by a learned correction, or an exact name or alias */
const SURE = 1;
/** A line whose name is exactly the alias of more than one food (mince): the first, but unsure */
const SEVERAL_ALIASES = 0.6;
/** findIngredientCandidates gives this many foods, as the food form's suggestions do */
const MOST_CANDIDATES = 4;

/** Corrections learned this session, { normalised name: itemId }, shared by every FoodMatchingService (the prototype has no saving; see the README) */
const SESSION_CORRECTIONS = new Map();

/** Without accents: tills print CREME FRAICHE */
const plain = (text) => String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const skeleton = (word) => word.replace(/[aeiou]/g, '');
/** A word and what it is without a plural: tomatoes → tomatoes, tomatoe, tomato */
const forms = (word) => [word, word.replace(/s$/, ''), word.replace(/es$/, '')];

/**
 * Links on the diagram:
 *   - - > FoodCatalogue (dependency) searches
 *
 * Matches the lines of a receipt to foods. The confidence a line gets is the match score, from 0 to 1 (the engine gives only text):
 * 1 for a learned correction or an exact name, the average of its words otherwise (a word scores 1 when the food has it, 0.8 when
 * the catalogue search finds it, 0.55 when only its consonants match). A line under 0.75 is unsure (amber).
 *
 * new FoodMatchingService(catalogue)                      uses the corrections learned this session
 * new FoodMatchingService(catalogue, { learned: new Map() })   its own (tests)
 */
export class FoodMatchingService {
  #catalogue;
  #learned;
  #items = null;

  constructor(catalogue, { learned = SESSION_CORRECTIONS } = {}) {
    this.#catalogue = catalogue;
    this.#learned = learned;
  }

  /** +matchLine(ReceiptLine line) FoodItem · the best food, or null; sets line.confidence */
  matchLine(line) {
    const name = this.normaliseName(line.printedName);
    const found = this.#find(name);
    line.confidence = found ? found.confidence : 0;
    return found ? found.item : null;
  }

  /** +findIngredientCandidates(String ingredientText) List<FoodItem> · the best 4 for a typed name: the food form's search */
  findIngredientCandidates(ingredientText) {
    return this.#catalogue.search(ingredientText).slice(0, MOST_CANDIDATES);
  }

  /** +normaliseName(String printedName) String · plain lower-case words: no amounts, prices or pack words, shop abbreviations written out */
  normaliseName(printedName) {
    return plain(printedName)
      .replace(/£?\d+\.\d{2}\b/g, ' ')
      .replace(/\b\d+(?:\.\d+)?\s?(?:kg|g|ml|cl|l)\b/g, ' ')
      .replace(/(?:^|\s)[×x]\d+(?:\.\d+)?\b/g, ' ')
      .replace(/[^a-z\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ABBREVIATIONS[word] ?? word)
      .filter((word) => !PACK_WORDS.has(word))
      .join(' ');
  }

  /** +learnCorrection(String printedName, String itemId) void · from now on this name is that food (kept for the session) */
  learnCorrection(printedName, itemId) {
    const name = this.normaliseName(printedName);
    if (name && itemId) this.#learned.set(name, itemId);
  }

  /** { item, confidence } for a normalised name, or null */
  #find(name) {
    if (!name) return null;
    const learned = this.#catalogue.findItem(this.#learned.get(name));
    if (learned) return { item: learned, confidence: SURE };
    // "Chicken" is chicken, though chicken stock has the word in its own name
    const family = this.#everyItem().map((item) => this.#catalogue.findFamily(item.familyId)).find(({ familyName }) => plain(familyName) === name);
    if (family) return { item: family.getItems()[0], confidence: family.getItems().length > 1 ? AMBIGUOUS_FACTOR : SURE };
    const named = this.#catalogue.findByAlias(name);
    if (named.length) return { item: named[0], confidence: named.length === 1 ? SURE : SEVERAL_ALIASES };

    const words = name.split(' ');
    const searched = words.map((word) => new Set(this.#catalogue.search(word).map((item) => item.itemId)));
    let best = null;
    this.#everyItem().forEach((item) => {
      const { mean, score } = this.#score(words, searched, item);
      const itsFamily = this.#catalogue.findFamily(item.familyId);
      const first = itsFamily?.getItems()[0]?.itemId === item.itemId;
      const length = itsFamily?.familyName.length ?? 0;
      // As good as another: a family's first food, then the shorter name (MLK is milk before it is coconut milk)
      const nicer = best && Math.abs(score - best.score) <= 1e-9 && (first === best.first ? first && length < best.length : first);
      if (mean >= MIN_SCORE && (!best || score > best.score + 1e-9 || nicer)) best = { item, score, first, length };
    });
    return best ? { item: best.item, confidence: best.score } : null;
  }

  /** The average score of the words of a line for one food: { mean, score }, score being mean less the ambiguity */
  #score(words, searched, item) {
    const family = this.#catalogue.findFamily(item.familyId);
    const split = (text) => plain(text).split(/\s+/).filter(Boolean);
    const own = new Set([...split(item.itemName), ...(item.aliases ?? []).flatMap(split)]);
    const tokens = new Set([...split(family?.familyName), ...own]);
    // What tells it from the rest of its family: "tomato passata" says passata
    const says = new Set([...own].filter((word) => !split(family?.familyName).some((part) => forms(word).includes(part))));
    // Garbled words are guesses, so they are only held against the main names: with every alias they would fit almost anything
    const main = new Set([...split(family?.familyName), ...split(item.itemName)]);
    const hit = (word, set, garbled) => forms(word).some((w) => (garbled
      ? [...set].filter((t) => main.has(t)).some((t) => skeleton(t).length >= 2 && skeleton(t).startsWith(w))
      : set.has(w)));
    let named = false;
    const total = words.reduce((sum, word, i) => {
      // A word with no vowels is garbled OCR text: it is unsure even where the catalogue search finds it (GGS is inside eggs)
      const garbled = word.length >= 2 && skeleton(word) === word;
      const score = hit(word, tokens, garbled) ? (garbled ? SKELETON_SCORE : SURE)
        : searched[i].has(item.itemId) && !(garbled && ![...main].some((t) => t.includes(word)) && [...own].some((t) => t.includes(word))) ? (garbled ? SKELETON_SCORE : SEARCH_SCORE) : 0;
      if (score && hit(word, says, garbled)) named = true;
      return sum + score;
    }, 0);
    const mean = total / words.length;
    const several = (family?.getItems().length ?? 1) > 1;
    // Part of a longer name is less sure too: TMTS is tomatoes before it is tomato purée
    const partOnly = !split(family?.familyName).every((part) => words.some((word) => forms(word).some((w) => part === w || part.startsWith(w) || skeleton(part).startsWith(w))));
    return { mean, score: (several && !named) || (!several && partOnly) ? mean * AMBIGUOUS_FACTOR : mean };
  }

  /**
   * Every item a receipt could mean. FoodCatalogue has no list of them (not on diagram V4), so they are gathered with
   * one-letter searches, which reach every item by its family's or its own name. Meal prep is never found, as in the prototype.
   */
  #everyItem() {
    if (!this.#items) {
      const items = new Map();
      for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
        for (const item of this.#catalogue.search(letter)) items.set(item.itemId, item);
      }
      this.#items = [...items.values()];
    }
    return this.#items;
  }
}
