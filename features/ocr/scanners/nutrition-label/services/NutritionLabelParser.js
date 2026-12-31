/* NutritionLabelParser «M» · diagram V3 · feature: ocr/nutrition-label · status: built */
import { NutritionProfile } from '../../../../macros/index.js';
import { newId } from '../../../../../core/util/ids.js';

/** The values a label must give, as NutritionProfile fields: what findMissingValues checks */
const VALUES = ['kcalPer100g', 'proteinPer100g', 'carbohydratePer100g', 'fatPer100g'];

const NUMBER = '(\\d+(?:[.,]\\d+)?)';
/** The ways UK labels give a serving: 'per serving (30g)', 'per bar (60g)', 'serving size: 30g', '30g serving' */
const SERVING = [
  new RegExp(`per\\s+serving\\s*\\(?\\s*${NUMBER}\\s*(?:g|ml)\\b`, 'i'),
  new RegExp(`per\\s+[a-z]+\\s*\\(\\s*${NUMBER}\\s*(?:g|ml)\\b`, 'i'),
  new RegExp(`serving\\s*size\\s*:?\\s*${NUMBER}\\s*(?:g|ml)\\b`, 'i'),
  new RegExp(`${NUMBER}\\s*(?:g|ml)\\s+(?:per\\s+)?serving`, 'i'),
];
const PER_100 = /per\s*100\s*(?:g|ml)\b/i;
const KJ_PER_KCAL = 4.184;

const num = (text) => Number.parseFloat(String(text).replace(',', '.'));
const first = (text, pattern) => {
  const found = pattern.exec(text);
  return found ? num(found[1]) : null;
};
const round1 = (n) => Math.round(n * 10) / 10;

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   - - > NutritionProfile (dependency) creates
 *
 * Reads the usual UK label wording: "Energy 1033kJ / 247kcal", "Protein", "Carbohydrate", "Fat", under "per 100g" or
 * "per serving (30g)". Per-serving values are scaled to 100 g with the serving size. A value the label doesn't give is null
 * (findMissingValues names them), never 0.
 */
export class NutritionLabelParser {
  /** +parse(String rawText) NutritionProfile · per 100 g; nothing is saved */
  parse(rawText) {
    const text = String(rawText ?? '');
    const serving = this.extractServingGrams(text);
    const scale = !PER_100.test(text) && serving > 0 ? 100 / serving : 1;
    const kcal = first(text, new RegExp(`${NUMBER}\\s*kcal`, 'i')) ?? (first(text, new RegExp(`${NUMBER}\\s*kj`, 'i')) ?? NaN) / KJ_PER_KCAL;
    const grams = (word) => first(text, new RegExp(`^\\s*${word}\\b[^\\d\\n]*${NUMBER}\\s*g`, 'im'));
    const scaled = (value, digits) => (value == null || !Number.isFinite(value) ? null : digits ? round1(value * scale) : Math.round(value * scale));
    return new NutritionProfile({
      profileId: newId('np-label'),
      dataSource: 'label scan',
      preparationState: null,
      kcalPer100g: scaled(kcal, 0),
      proteinPer100g: scaled(grams('protein'), 1),
      carbohydratePer100g: scaled(grams('carbohydrates?'), 1),
      fatPer100g: scaled(grams('(?:total\\s+)?fat'), 1),
    });
  }

  /** +extractServingGrams(String rawText) float · the serving's weight in grams (or ml), or null when the label gives none */
  extractServingGrams(rawText) {
    const text = String(rawText ?? '');
    for (const pattern of SERVING) {
      const grams = first(text, pattern);
      if (grams > 0) return grams;
    }
    return null;
  }

  /** +findMissingValues(NutritionProfile profile) List<String> · the profile's fields (kcalPer100g, proteinPer100g, ...) the label didn't give */
  findMissingValues(profile) {
    return VALUES.filter((field) => profile[field] == null || !Number.isFinite(profile[field]));
  }
}
