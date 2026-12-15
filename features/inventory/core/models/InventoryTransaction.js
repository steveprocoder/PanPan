/* InventoryTransaction «M» · diagram V2 · feature: inventory · status: built */
import { Model } from '../../../../core/base/Model.js';
import { InventoryTransactionSchema } from '../schema/inventory-transaction.schema.js';

/** What each kind of change is called in the history */
const DESCRIPTION = { bin: 'Binned', plate: 'Ate', used: 'Used up', add: 'Added', edit: 'Changed' };

/**
 * Fields: InventoryTransactionSchema in ../schema/inventory-transaction.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodBatch [0..* to 1] (association) changes
 *
 * One change to the kitchen, kept so it can be undone: transactionType is 'bin', 'plate' (eaten), 'used', 'add' or 'edit'.
 * amount is how much changed, in the item's own measure. before (not on diagram V3, V4 candidate) keeps the batch as it was.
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
