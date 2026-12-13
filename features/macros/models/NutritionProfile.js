/* NutritionProfile «M» · diagram V2 · feature: macros · status: stub */
import { Model } from '../../../core/base/Model.js';
import { NutritionProfileSchema } from '../schema/nutrition-profile.schema.js';

/**
 * Fields: NutritionProfileSchema in ../schema/nutrition-profile.schema.js (a new field is one line there).
 * Links on the diagram:
 *   - - > MacroValues (dependency) scales per 100 g
 */
export class NutritionProfile extends Model {
  static schema = NutritionProfileSchema;
  static collection = 'nutritionProfiles';

  /** +forGrams(float grams) MacroValues */
  forGrams(grams) {
    throw new Error('Not built yet: NutritionProfile.forGrams');
  }
}
