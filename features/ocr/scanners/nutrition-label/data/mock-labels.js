/* Helper, not on class diagram · MOCK label samples: the printed text MockEngine plays back for 'mock:label/<itemId>' and 'mock:food/<n>', as the prototype's readLabel() and LABEL_FOODS (Phase 3) */
import { repository } from '../../../../../core/data/LocalRepository.js';
import { NutritionDatabase, NutritionService } from '../../../../macros/index.js';

/**
 * Packaged food a Scan food finds, per serving, played in turn (the prototype's LABEL_FOODS). The prototype gives no weights, so
 * grams is an assumption for these samples: it is what lets the parser scale a per-serving label to 100 g. type is the food in the
 * catalogue it is most like, which gives its picture.
 */
export const LABEL_FOODS = [
  { name: 'Protein bar', type: 'Chocolate', unit: 'bar', grams: 60, kcal: 210, p: 20, c: 22, f: 7 },
  { name: 'Granola pot', type: 'Yoghurt', unit: 'pot', grams: 120, kcal: 290, p: 9, c: 38, f: 11 },
  { name: 'Meal deal sandwich', type: 'Bread', unit: 'pack', grams: 200, kcal: 410, p: 24, c: 44, f: 15 },
  { name: 'Crisps', type: 'Crisps', unit: 'bag', grams: 25, kcal: 130, p: 1.6, c: 13, f: 8 },
];

/** What a food with no sample values prints: the prototype's last-resort macros per 100 g */
const GENERIC = { kcal: 100, p: 3, c: 15, f: 3 };

const kj = (kcal) => Math.round(kcal * 4.184);
const one = (n) => String(Math.round(n * 10) / 10);

/** A label that gives values per serving only, as UK packs often do (Scan food) */
export function printServingLabel({ name, type, unit, grams, kcal, p, c, f }) {
  return [name, 'Nutrition information', `Per ${unit} (${grams}g)`, `Energy ${kj(kcal)}kJ / ${kcal}kcal`, `Protein ${one(p)}g`, `Carbohydrate ${one(c)}g`, `Fat ${one(f)}g`, `Food type: ${type}`].join('\n');
}

/** A label that gives values per 100 g, with the serving size under it (Scan label for a food in the kitchen) */
export function printPer100Label({ kcal, p, c, f, servingGrams }) {
  return ['NUTRITION INFORMATION', 'Typical values per 100g', `Energy ${kj(kcal)}kJ / ${Math.round(kcal)}kcal`, `Fat ${one(f)}g`, `Carbohydrate ${one(c)}g`, `Protein ${one(p)}g`,
    servingGrams ? `Serving size ${servingGrams}g` : null].filter(Boolean).join('\n');
}

/** Mock OCR comes back close to the rough numbers but not exact, as a real label would: 0.90 to 1.10 times, from a hash of the food's ids (the prototype's) */
export function labelFactor(key) {
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return 0.9 + (hash % 21) / 100;
}

/** The prototype's names for a food's family and item, one after the other: 'chickenbreast', 'bananabanana'. So its label reads as it does there */
function prototypeKey({ familyId, itemId }) {
  const family = familyId.replace(/^fam-/, '');
  return family + itemId.replace(/^item-/, '').replace(`${family}-`, '');
}

/** The rough values per 100 g of a food in the kitchen, from the nutrition source, and the weight of one serving; null if there is no such food */
async function roughValuesOf(itemId) {
  const item = (await repository.loadCatalogue()).findItem(itemId);
  if (!item) return null;
  const estimate = new NutritionService(new NutritionDatabase(null, { own: false })).forFood(item, 100);
  const known = estimate.isComplete() ? estimate.getKnownValues() : null;
  return {
    key: prototypeKey(item),
    kcal: known?.energyKcal ?? GENERIC.kcal, p: known?.proteinGrams ?? GENERIC.p, c: known?.carbohydrateGrams ?? GENERIC.c, f: known?.fatGrams ?? GENERIC.f,
    servingGrams: Math.round(item.measure === 'unit' ? item.toGrams(1) : 100),
  };
}

/**
 * What the label scanner's mockSamples() gives MockEngine: { kinds, text(rest, kind) }.
 *   'label' (rest is the food's id)   its rough values per 100 g × 0.90 to 1.10
 *   'food'  (rest is a number)        LABEL_FOODS in turn, per serving
 * roughValues(itemId) is how the food's values are found; tests give their own.
 */
export function labelSamples({ roughValues = roughValuesOf } = {}) {
  return {
    kinds: ['label', 'food'],
    async text(rest, kind) {
      if (kind === 'food') {
        const n = Number.parseInt(rest, 10);
        return printServingLabel(LABEL_FOODS[(Number.isFinite(n) ? n : 0) % LABEL_FOODS.length]);
      }
      const rough = await roughValues(rest);
      const { key, kcal, p, c, f, servingGrams } = rough ?? { key: String(rest), ...GENERIC, servingGrams: 100 };
      const w = labelFactor(key);
      return printPer100Label({ kcal: Math.round(kcal * w), p: p * w, c: c * w, f: f * w, servingGrams });
    },
  };
}
