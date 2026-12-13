/* InventoryTransaction «M» · diagram V2 · feature: inventory · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { InventoryTransactionSchema } from '../schema/inventory-transaction.schema.js';

/**
 * Fields: InventoryTransactionSchema in ../schema/inventory-transaction.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodBatch [0..* to 1] (association) changes
 */
export class InventoryTransaction extends Model {
  static schema = InventoryTransactionSchema;
  static collection = 'inventoryTransactions';

  /** +reverse() bool */
  reverse() {
    throw new Error('Not built yet: InventoryTransaction.reverse');
  }

  /** +getDescription() String */
  getDescription() {
    throw new Error('Not built yet: InventoryTransaction.getDescription');
  }
}
