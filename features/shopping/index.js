/* Helper, not on class diagram · public API of the shopping feature: the only file other features may import */
import { ShoppingList } from './models/ShoppingList.js';
import { ShoppingListEntry } from './models/ShoppingListEntry.js';

/** Screens: { name, view, controller }. Empty until Phase 4. */
export const routes = [];

/** Collections with their model and seed file. Suggestions are worked out each time, so replenishmentSuggestions is not one of them. */
export const collections = {
  shoppingLists: { model: ShoppingList, seed: () => import('./data/shoppingLists.seed.js') },
  shoppingListEntries: { model: ShoppingListEntry, seed: () => import('./data/shoppingListEntries.seed.js') },
};
