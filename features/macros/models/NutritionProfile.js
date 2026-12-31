/* NutritionProfile «M» · diagram V2 · feature: macros · status: built */
import { Model } from '../../../core/base/Model.js';
import { MacroValues } from './MacroValues.js';
import { NutritionProfileSchema } from '../schema/nutrition-profile.schema.js';

/** Which of the profile's fields holds each macro, by its name in MacroValues */
export const NUTRITION_FIELDS = { energyKcal: 'kcalPer100g', proteinGrams: 'proteinPer100g', carbohydrateGrams: 'carbohydratePer100g', fatGrams: 'fatPer100g' };

/**
 * Fields: NutritionProfileSchema in ../schema/nutrition-profile.schema.js (a new field is one line there).
 * Links on the diagram:
 *   - - > MacroValues (dependency) scales per 100 g
 */
export class NutritionProfile extends Model {
  static schema = NutritionProfileSchema;
  static collection = 'nutritionProfiles';

  /** +forGrams(float grams) MacroValues · what that many grams (or ml) hold */
  forGrams(grams) {
    return new MacroValues({
      energyKcal: this.kcalPer100g ?? 0,
      proteinGrams: this.proteinPer100g ?? 0,
      carbohydrateGrams: this.carbohydratePer100g ?? 0,
      fatGrams: this.fatPer100g ?? 0,
    }).scale(grams / 100);
  }
}
