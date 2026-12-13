/* FoodFamily «M» · diagram V2 · feature: shared/catalogue · status: stub */
import { Model } from '../../../core/base/Model.js';
import { FoodFamilySchema } from '../schema/food-family.schema.js';

/**
 * Fields: FoodFamilySchema in ../schema/food-family.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── FoodItem [1 to 1..*] (composition) groups
 */
export class FoodFamily extends Model {
  static schema = FoodFamilySchema;
  static collection = 'foodFamilies';

  /** +getItems() List<FoodItem> */
  getItems() {
    throw new Error('Not built yet: FoodFamily.getItems');
  }

  /** +addItem(FoodItem item) void */
  addItem(item) {
    throw new Error('Not built yet: FoodFamily.addItem');
  }

  /** +isRunningLow(float availableGrams) bool */
  isRunningLow(availableGrams) {
    throw new Error('Not built yet: FoodFamily.isRunningLow');
  }
}
