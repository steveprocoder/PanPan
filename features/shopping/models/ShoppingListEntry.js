/* ShoppingListEntry «M» · diagram V2 · feature: shopping · status: stub */
import { Model } from '../../../core/base/Model.js';
import { ShoppingListEntrySchema } from '../schema/shopping-list-entry.schema.js';

/**
 * Fields: ShoppingListEntrySchema in ../schema/shopping-list-entry.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodItem [0..* to 0..1] (association) requests
 */
export class ShoppingListEntry extends Model {
  static schema = ShoppingListEntrySchema;
  static collection = 'shoppingListEntries';

  /** +updateAmount(float amount) void */
  updateAmount(amount) {
    throw new Error('Not built yet: ShoppingListEntry.updateAmount');
  }

  /** +updatePackCount(int packs) void */
  updatePackCount(packs) {
    throw new Error('Not built yet: ShoppingListEntry.updatePackCount');
  }

  /** +markBought(bool bought) void */
  markBought(bought) {
    throw new Error('Not built yet: ShoppingListEntry.markBought');
  }
}
