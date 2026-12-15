/* FoodItem «M» · diagram V2 · feature: shared/catalogue · status: built */
import { Model } from '../../../core/base/Model.js';
import { FoodItemSchema } from '../schema/food-item.schema.js';

/**
 * Fields: FoodItemSchema in ../schema/food-item.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ──── FoodBatch [1 to 0..*] (link) defines
 *   ───> NutritionProfile [0..* to 0..1] (association) uses
 *
 * As in the prototype: measure is 'g', 'ml' (stored like grams) or 'unit' (whole things with a rough weight,
 * gramsPerUnit, so recipes in grams still work). usualPackSize is a shop pack in the item's own measure.
 */
export class FoodItem extends Model {
  static schema = FoodItemSchema;
  static collection = 'foodItems';

  /** +toGrams(float amount) float · an amount in the item's own measure, in grams */
  toGrams(amount) {
    return amount * this.#gramsPerUnit();
  }

  /** +fromGrams(float grams) float · grams in the item's own measure (units are not rounded here) */
  fromGrams(grams) {
    return grams / this.#gramsPerUnit();
  }

  /** +matchesAlias(String printedName) bool · the item's name or one of its aliases, ignoring case and spaces at the ends */
  matchesAlias(printedName) {
    const name = String(printedName ?? '').trim().toLowerCase();
    if (!name) return false;
    return [this.itemName, ...(this.aliases ?? [])].some((alias) => String(alias ?? '').trim().toLowerCase() === name);
  }

  /** +packsNeeded(float amount) int · shop packs that hold at least this amount (in the item's own measure), at least 1 */
  packsNeeded(amount) {
    const pack = this.usualPackSize > 0 ? this.usualPackSize : 1;
    return Math.max(1, Math.ceil(amount / pack - 1e-9));
  }

  /** g and ml weigh 1 g each; a unit weighs gramsPerUnit */
  #gramsPerUnit() {
    return this.measure === 'unit' ? (this.gramsPerUnit || 0) : 1;
  }
}
