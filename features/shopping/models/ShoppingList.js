/* ShoppingList «M» · diagram V2 · feature: shopping · status: built */
import { Model } from '../../../core/base/Model.js';
import { ShoppingListSchema } from '../schema/shopping-list.schema.js';

/**
 * Fields: ShoppingListSchema in ../schema/shopping-list.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── ShoppingListEntry [1 to 0..*] (composition) contains
 *
 * status: 'draft' is Shopping Day's picks, 'active' is My List, 'done' is a finished or deleted list.
 * The entries are held in memory, in the order they were added; each record stores its listId.
 */
export class ShoppingList extends Model {
  static schema = ShoppingListSchema;
  static collection = 'shoppingLists';

  entries = [];

  /**
   * +addOrMerge(ShoppingListEntry entry) void
   * One entry per food family, or per name for typed food. A food that is already on the list keeps its entry, with the larger
   * packCount of the two (the prototype ignores the second one).
   */
  addOrMerge(entry) {
    const same = this.entries.find((other) => foodKey(other) === foodKey(entry));
    if (!same) {
      entry.listId = this.listId;
      this.entries.push(entry);
    } else if (entry.packCount > same.packCount) same.updatePackCount(entry.packCount);
    this.#touch();
  }

  /** +removeEntry(String entryId) bool · false if it isn't on the list */
  removeEntry(entryId) {
    const at = this.entries.findIndex((entry) => entry.entryId === entryId);
    if (at < 0) return false;
    this.entries.splice(at, 1);
    this.#touch();
    return true;
  }

  /** +getGroupedEntries() Map · { category: entries }, the groups in the order they first appear */
  getGroupedEntries() {
    const groups = new Map();
    for (const entry of this.entries) {
      const category = entry.category || 'Other';
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(entry);
    }
    return groups;
  }

  /** +getBoughtEntries() List<ShoppingListEntry> · the ones in the basket */
  getBoughtEntries() {
    return this.entries.filter((entry) => entry.inBasket);
  }

  /** +complete() void · the shop is done, or the list was deleted */
  complete() {
    this.status = 'done';
    this.#touch();
  }

  #touch() {
    this.lastUpdated = new Date().toISOString();
  }
}

/** What makes two entries the same food: the family, or the typed name in lower case */
function foodKey(entry) {
  if (entry.itemId) return `food:${entry.item?.familyId ?? entry.itemId}`;
  return `typed:${String(entry.displayName ?? '').trim().toLowerCase()}`;
}
