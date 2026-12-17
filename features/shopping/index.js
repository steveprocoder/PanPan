/* Helper, not on class diagram · public API of the shopping feature: the only file other features may import */
import { ShoppingListController } from './controllers/ShoppingListController.js';
import { ShoppingList } from './models/ShoppingList.js';
import { ShoppingListEntry } from './models/ShoppingListEntry.js';
import { ShoppingListView } from './views/ShoppingListView.js';

/** For Home (loadList) and Use soon (addManualEntry, when food is binned) */
export { ShoppingListController, ShoppingListEntry };

/** listUndo.remember(transactionId, entryId): undoing that change in the kitchen takes the entry off the list again (Use soon's bin) */
export { listUndo } from './services/list-undo.js';

/** core/app.js calls it once the data is loaded: the list follows the kitchen and Confirm shop from then on */
export { start } from './services/list-listener.js';

/** Screens: Shopping Day and My List share one view and controller; the params say which (names: the prototype's keys, SCREEN-MAP.md) */
export const routes = [
  { name: 'shopping', view: ShoppingListView, controller: ShoppingListController, params: { screen: 'day' } },
  { name: 'list', view: ShoppingListView, controller: ShoppingListController, params: { screen: 'list' } },
];

/** Collections with their model and seed file. Suggestions are worked out each time, so replenishmentSuggestions is not one of them. */
export const collections = {
  shoppingLists: { model: ShoppingList, seed: () => import('./data/shoppingLists.seed.js') },
  shoppingListEntries: { model: ShoppingListEntry, seed: () => import('./data/shoppingListEntries.seed.js') },
};
