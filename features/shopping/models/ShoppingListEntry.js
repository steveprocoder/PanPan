/* ShoppingListEntry «M» · diagram V2 · feature: shopping · status: built */
import { Model } from '../../../core/base/Model.js';
import { ShoppingListEntrySchema } from '../schema/shopping-list-entry.schema.js';

/** The most packs one entry can have (the prototype's rowQty) */
export const MAX_PACKS = 99;

/**
 * Fields: ShoppingListEntrySchema in ../schema/shopping-list-entry.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodItem [0..* to 0..1] (association) requests
 *
 * item is that FoodItem, held in memory (LocalRepository.loadShoppingList() and the controller fill it in); the record keeps its itemId.
 * Typed food that isn't in the catalogue has no item: its amount counts packs.
 */
export class ShoppingListEntry extends Model {
  static schema = ShoppingListEntrySchema;
  static collection = 'shoppingListEntries';

  item = null;

  /** +updateAmount(float amount) void · an amount in the item's own measure; the packs become as many as hold it */
  updateAmount(amount) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) throw new Error('An amount must be more than 0');
    this.amount = amount;
    this.packCount = Math.min(MAX_PACKS, this.item ? this.item.packsNeeded(amount) : Math.ceil(amount));
  }

  /** +updatePackCount(int packs) void · 1 to 99; the amount becomes that many packs */
  updatePackCount(packs) {
    if (!Number.isInteger(packs) || packs < 1 || packs > MAX_PACKS) throw new Error(`An entry has 1 to ${MAX_PACKS} packs`);
    this.packCount = packs;
    this.amount = packs * (this.item?.usualPackSize ?? 1);
    this.unit = this.item?.measure ?? 'unit';
  }

  /** +markBought(bool bought) void · in the basket, or out of it again */
  markBought(bought) {
    this.inBasket = Boolean(bought);
  }
}
