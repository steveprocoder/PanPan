/* InventoryTransaction «M» · diagram V4 · feature: inventory · status: built */
import { Model } from '../../../../core/base/Model.js';
import { InventoryTransactionSchema } from '../schema/inventory-transaction.schema.js';

/** What each kind of change is called in the history */
const DESCRIPTION = { bin: 'Binned', plate: 'Ate', used: 'Used up', add: 'Added', edit: 'Changed' };

/**
 * Diagram: (changed in V4)
 * Note on diagram: before keeps the batch as it was (amount, best-before date, opened, place), so undo can put it back.
 * Fields: InventoryTransactionSchema in ../schema/inventory-transaction.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodBatch [0..* to 1] (association) changes
 *
 * One change to the kitchen, kept so it can be undone: transactionType is 'bin', 'plate' (eaten), 'used', 'add' or 'edit'.
 * amount is how much changed, in the item's own measure. before also keeps the itemId, so the history can show the food.
 * InventoryController.undo() puts the batch back, then calls reverse().
 */
export class InventoryTransaction extends Model {
  static schema = InventoryTransactionSchema;
  static collection = 'inventoryTransactions';

  /** +reverse() bool · marks it undone; false if it already was */
  reverse() {
    if (this.reversed) return false;
    this.reversed = true;
    return true;
  }

  /** +getDescription() String · what happened, in a word or two: 'Binned', 'Ate', 'Used up', 'Added' or 'Changed' */
  getDescription() {
    return DESCRIPTION[this.transactionType] ?? 'Changed';
  }
}
