/* ShoppingList «M» · diagram V2 · feature: shopping · status: stub */
import { Model } from '../../../core/base/Model.js';
import { ShoppingListSchema } from '../schema/shopping-list.schema.js';

/**
 * Fields: ShoppingListSchema in ../schema/shopping-list.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── ShoppingListEntry [1 to 0..*] (composition) contains
 */
export class ShoppingList extends Model {
  static schema = ShoppingListSchema;
  static collection = 'shoppingLists';

  /** +addOrMerge(ShoppingListEntry entry) void */
  addOrMerge(entry) {
    throw new Error('Not built yet: ShoppingList.addOrMerge');
  }

  /** +removeEntry(String entryId) bool */
  removeEntry(entryId) {
    throw new Error('Not built yet: ShoppingList.removeEntry');
  }

  /** +getGroupedEntries() Map */
  getGroupedEntries() {
    throw new Error('Not built yet: ShoppingList.getGroupedEntries');
  }

  /** +getBoughtEntries() List<ShoppingListEntry> */
  getBoughtEntries() {
    throw new Error('Not built yet: ShoppingList.getBoughtEntries');
  }

  /** +complete() void */
  complete() {
    throw new Error('Not built yet: ShoppingList.complete');
  }
}
