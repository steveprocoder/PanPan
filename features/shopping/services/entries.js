/* Helper, not on class diagram · fills in a shopping list entry from the food it asks for: its picture, name, group and amount */
import { newId } from '../../../core/util/ids.js';
import { foodName } from '../../inventory/index.js';
import { ShoppingListEntry } from '../models/ShoppingListEntry.js';

/** The group of typed food that isn't in the catalogue */
const OTHER = 'Other';
/** The longest name typed food can have */
export const MAX_NAME = 40;

/** An entry ready for the list: its id, its FoodItem, and its name, group and amount from the catalogue. Typed food keeps its name, with a capital. */
export function fillEntry(entry, catalogue) {
  const item = catalogue.findItem(entry.itemId);
  const family = item && catalogue.findFamily(item.familyId);
  const typed = String(entry.displayName ?? '').trim().slice(0, MAX_NAME).trim();
  entry.entryId ||= newId('entry');
  entry.item = item;
  entry.displayName = item ? foodName(item, family) : typed.charAt(0).toUpperCase() + typed.slice(1);
  entry.category = family?.foodType ?? OTHER;
  entry.updatePackCount(entry.packCount);
  return entry;
}

/** An entry for a whole family: its first item (the prototype's firstItem), one pack. Null for an unknown family */
export function entryForFamily(familyId, entrySource, catalogue) {
  const [item] = catalogue.findFamily(familyId)?.getItems() ?? [];
  return item ? fillEntry(new ShoppingListEntry({ itemId: item.itemId, entrySource }), catalogue) : null;
}

/** The entry for a family on the list, or undefined */
export const entryOfFamily = (list, familyId) => list.entries.find((entry) => entry.item?.familyId === familyId);
