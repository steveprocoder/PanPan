/* FoodBatch «M» · diagram V2 · feature: inventory/food · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { FoodBatchSchema } from '../schema/food-batch.schema.js';

/**
 * Note on diagram: Repeat purchases stay as separate batches with their own dates.
 * Fields: FoodBatchSchema in ../schema/food-batch.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> StorageLocation [0..* to 1] (association) stored in
 */
export class FoodBatch extends Model {
  static schema = FoodBatchSchema;
  static collection = 'foodBatches';

  /** +updateAmount(float amount) bool */
  updateAmount(amount) {
    throw new Error('Not built yet: FoodBatch.updateAmount');
  }

  /** +consume(float amount) bool */
  consume(amount) {
    throw new Error('Not built yet: FoodBatch.consume');
  }

  /** +markOpened(Date openedDate) void */
  markOpened(openedDate) {
    throw new Error('Not built yet: FoodBatch.markOpened');
  }

  /** +setBestBefore(Date date) void */
  setBestBefore(date) {
    throw new Error('Not built yet: FoodBatch.setBestBefore');
  }

  /** +daysUntilExpiry(Date today) int */
  daysUntilExpiry(today) {
    throw new Error('Not built yet: FoodBatch.daysUntilExpiry');
  }

  /** +isExpired(Date today) bool */
  isExpired(today) {
    throw new Error('Not built yet: FoodBatch.isExpired');
  }

  /** +isUsedUp() bool */
  isUsedUp() {
    throw new Error('Not built yet: FoodBatch.isUsedUp');
  }
}
