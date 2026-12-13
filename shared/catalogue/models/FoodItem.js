/* FoodItem «M» · diagram V2 · feature: shared/catalogue · status: stub */
import { Model } from '../../../core/base/Model.js';
import { FoodItemSchema } from '../schema/food-item.schema.js';

/**
 * Fields: FoodItemSchema in ../schema/food-item.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ──── FoodBatch [1 to 0..*] (link) defines
 *   ───> NutritionProfile [0..* to 0..1] (association) uses
 */
export class FoodItem extends Model {
  static schema = FoodItemSchema;
  static collection = 'foodItems';

  /** +toGrams(float amount) float */
  toGrams(amount) {
    throw new Error('Not built yet: FoodItem.toGrams');
  }

  /** +fromGrams(float grams) float */
  fromGrams(grams) {
    throw new Error('Not built yet: FoodItem.fromGrams');
  }

  /** +matchesAlias(String printedName) bool */
  matchesAlias(printedName) {
    throw new Error('Not built yet: FoodItem.matchesAlias');
  }

  /** +packsNeeded(float amount) int */
  packsNeeded(amount) {
    throw new Error('Not built yet: FoodItem.packsNeeded');
  }
}
