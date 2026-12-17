/* FoodBatch «M» · diagram V2 · feature: inventory/food · status: built */
import { Model } from '../../../../../core/base/Model.js';
import { FoodBatchSchema } from '../schema/food-batch.schema.js';
import { today as todayISO } from '../../../../../core/util/dates.js';

const DAY_MS = 864e5;

/**
 * Note on diagram: Repeat purchases stay as separate batches with their own dates.
 * Fields: FoodBatchSchema in ../schema/food-batch.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> StorageLocation [0..* to 1] (association) stored in
 *
 * amount is in the item's own measure (grams, millilitres or units). A batch that is used up stays at amount 0
 * (rather than being deleted) so undo can bring it back; InventoryStore.getActiveBatches() skips it.
 * Dates are 'YYYY-MM-DD' strings; today defaults to the real today.
 */
export class FoodBatch extends Model {
  static schema = FoodBatchSchema;
  static collection = 'foodBatches';

  /** +updateAmount(float amount) bool · false (and no change) for a negative or non-number amount */
  updateAmount(amount) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) return false;
    this.amount = round2(amount);
    return true;
  }

  /** +consume(float amount) bool · takes up to amount (what is left at most); false if nothing was taken */
  consume(amount) {
    if (!(amount > 0) || this.isUsedUp()) return false;
    this.amount = round2(Math.max(0, this.amount - amount));
    return true;
  }

  /** +markOpened(Date openedDate) void · the shorter use-by comes from ExpiryEstimationService.adjustForOpened */
  markOpened(openedDate) {
    this.opened = true;
  }

  /** +setBestBefore(Date date) void */
  setBestBefore(date) {
    this.bestBeforeDate = date;
  }

  /** +daysUntilExpiry(Date today) int · 0 is today, below 0 is expired; null when the batch has no date */
  daysUntilExpiry(today = todayISO()) {
    if (!this.bestBeforeDate) return null;
    return Math.round((dayStart(this.bestBeforeDate) - dayStart(today)) / DAY_MS);
  }

  /** +isExpired(Date today) bool */
  isExpired(today = todayISO()) {
    const days = this.daysUntilExpiry(today);
    return days !== null && days < 0;
  }

  /** +isUsedUp() bool */
  isUsedUp() {
    return !(this.amount > 0.001);
  }
}

/** Midnight, local time, of a 'YYYY-MM-DD' date */
function dayStart(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

/** Amounts keep two decimals, as the prototype's takeG rounds them */
function round2(n) {
  return Math.round(n * 100) / 100;
}
