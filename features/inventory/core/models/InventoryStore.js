/* InventoryStore «M» · diagram V2 · feature: inventory · status: built */
import { Model } from '../../../../core/base/Model.js';
import { InventoryStoreSchema } from '../schema/inventory-store.schema.js';
import { today as todayISO } from '../../../../core/util/dates.js';

/** The food type of meal prep tubs: never "running low" or "run out" */
const MEAL_PREP = 'Meal prep';

/**
 * Fields: InventoryStoreSchema in ../schema/inventory-store.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── FoodBatch [1 to 0..*] (composition) contains
 *   ◆── InventoryTransaction [1 to 0..*] (composition) logs
 *   ◇── CookwareItem [1 to 0..*] (aggregation) records
 *
 * The kitchen. LocalRepository.loadInventory() fills these in memory (they are not fields of the store's own record):
 *   batches        every FoodBatch, including used-up ones at amount 0 (kept for undo)
 *   transactions   every InventoryTransaction, newest first
 *   cookware       the CookwareItems listed in cookwareIds
 *   catalogue      the FoodCatalogue, to know each batch's item and family (not on diagram V4, a change for the team to agree: the dependency
 *                  InventoryStore - - > FoodCatalogue; getBatchesByFamily, consume, getAvailableGrams and getRunningLow need it)
 * Ported rules: soonest to expire first, units taken in halves (takeG), usable = not expired.
 */
export class InventoryStore extends Model {
  static schema = InventoryStoreSchema;
  static collection = 'inventoryStores';

  batches = [];
  transactions = [];
  cookware = [];
  catalogue = null;

  /** +getActiveBatches() List<FoodBatch> · everything not used up, in the order it was added */
  getActiveBatches() {
    return this.batches.filter((batch) => !batch.isUsedUp());
  }

  /** +getBatchesByFamily(String familyId) List<FoodBatch> · active batches of the family, soonest to expire first */
  getBatchesByFamily(familyId) {
    return soonestFirst(this.getActiveBatches().filter((batch) => this.#familyIdOf(batch) === familyId));
  }

  /** +getBatchesByLocation(String locationId) List<FoodBatch> · active batches kept there, soonest to expire first */
  getBatchesByLocation(locationId) {
    return soonestFirst(this.getActiveBatches().filter((batch) => batch.locationId === locationId));
  }

  /** +addBatch(FoodBatch batch) void · a batch with the same id replaces the old one in its place */
  addBatch(batch) {
    const at = this.batches.findIndex((b) => b.batchId === batch.batchId);
    if (at >= 0) this.batches[at] = batch;
    else this.batches.push(batch);
    this.#touch();
  }

  /** +removeBatch(String batchId) bool · takes the batch out of the store altogether; false if it isn't there */
  removeBatch(batchId) {
    const at = this.batches.findIndex((b) => b.batchId === batchId);
    if (at < 0) return false;
    this.batches.splice(at, 1);
    this.#touch();
    return true;
  }

  /**
   * +consume(String itemId, float amount) bool
   * Takes amount grams of the item from its batches, soonest to expire first. Units are taken in halves (the prototype's takeG):
   * the half-units that cover what is still wanted, never more than a batch holds. What there is gets taken; returns true
   * only if the whole amount was covered (within half a gram).
   */
  consume(itemId, amount) {
    const item = this.catalogue?.findItem(itemId);
    if (!item || !(amount > 0)) return false;
    let left = amount;
    for (const batch of soonestFirst(this.getActiveBatches().filter((b) => b.itemId === itemId))) {
      if (left <= 0.5) break;
      const want = item.measure === 'unit' ? Math.ceil(item.fromGrams(left) * 2 - 1e-9) / 2 : left;
      const take = Math.min(want, batch.amount);
      batch.consume(take);
      left -= item.toGrams(take);
    }
    this.#touch();
    return left <= 0.5;
  }

  /** +getAvailableGrams(String familyId) float · grams of the family you can still use (not expired), as the prototype's usableG */
  getAvailableGrams(familyId) {
    const today = todayISO();
    return this.getBatchesByFamily(familyId)
      .filter((batch) => !batch.isExpired(today))
      .reduce((total, batch) => total + (this.catalogue?.findItem(batch.itemId)?.toGrams(batch.amount) ?? 0), 0);
  }

  /** +getRunningLow() List<FoodFamily> · families with usable food left, but less than their runningLowGrams (meal prep never) */
  getRunningLow() {
    const out = [];
    for (const familyId of this.#familiesInStock()) {
      const family = this.catalogue?.findFamily(familyId);
      if (!family || family.foodType === MEAL_PREP) continue;
      const grams = this.getAvailableGrams(familyId);
      if (grams > 0 && family.isRunningLow(grams)) out.push(family);
    }
    return out;
  }

  /** +getExpiring(int days) List<FoodBatch> · active batches that expire within days (expired ones too), soonest first */
  getExpiring(days) {
    const today = todayISO();
    return soonestFirst(this.getActiveBatches().filter((batch) => {
      const left = batch.daysUntilExpiry(today);
      return left !== null && left <= days;
    }));
  }

  /** The families with active batches, in the order their first batch was added */
  #familiesInStock() {
    return [...new Set(this.getActiveBatches().map((batch) => this.#familyIdOf(batch)).filter(Boolean))];
  }

  #familyIdOf(batch) {
    return this.catalogue?.findItem(batch.itemId)?.familyId ?? null;
  }

  #touch() {
    this.lastUpdated = new Date().toISOString();
  }
}

/** Soonest to expire first (the prototype's byDays); batches with no date go last; ties keep their order */
function soonestFirst(batches) {
  const today = todayISO();
  const days = (batch) => batch.daysUntilExpiry(today) ?? Infinity;
  return [...batches].sort((a, b) => days(a) - days(b));
}
