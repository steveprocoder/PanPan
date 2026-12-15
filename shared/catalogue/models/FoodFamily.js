/* FoodFamily «M» · diagram V2 · feature: shared/catalogue · status: built */
import { Model } from '../../../core/base/Model.js';
import { FoodFamilySchema } from '../schema/food-family.schema.js';

/**
 * Fields: FoodFamilySchema in ../schema/food-family.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── FoodItem [1 to 1..*] (composition) groups
 *
 * A family is one kind of food with one icon (Chicken). Its items are the things you buy (breast, diced).
 * The items are held in memory (items); each FoodItem record stores its familyId, so LocalRepository.loadCatalogue()
 * puts them back with addItem().
 */
export class FoodFamily extends Model {
  static schema = FoodFamilySchema;
  static collection = 'foodFamilies';

  /** The family's items, in the order they were added (not saved with the family: the composition) */
  items = [];

  /** +getItems() List<FoodItem> */
  getItems() {
    return [...this.items];
  }

  /** +addItem(FoodItem item) void · an item already in the family is not added twice */
  addItem(item) {
    if (this.items.some((it) => it.itemId === item.itemId)) return;
    item.familyId = this.familyId;
    this.items.push(item);
  }

  /** +isRunningLow(float availableGrams) bool · less left than runningLowGrams (the prototype's lowG, 150 g unless set) */
  isRunningLow(availableGrams) {
    return availableGrams < (this.runningLowGrams ?? 150);
  }
}
