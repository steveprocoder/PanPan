/* ShoppingListController «C» · diagram V2 · feature: shopping · status: stub */
import { Controller } from '../../../core/base/Controller.js';

/**
 * Links on the diagram:
 *   ───> ShoppingList (association) manages
 *   - - > InventoryStore (dependency) checks stock
 *   - - > ReplenishmentSuggestion (dependency) creates
 *   - - > LocalRepository (dependency) loads and saves
 *   - - > InventoryController (dependency) adds bought items
 */
export class ShoppingListController extends Controller {
  /** +loadList() ShoppingList */
  loadList() {
    throw new Error('Not built yet: ShoppingListController.loadList');
  }

  /** +addMissingIngredients(RecipeMatch match) int */
  addMissingIngredients(match) {
    throw new Error('Not built yet: ShoppingListController.addMissingIngredients');
  }

  /** +addManualEntry(ShoppingListEntry entry) void */
  addManualEntry(entry) {
    throw new Error('Not built yet: ShoppingListController.addManualEntry');
  }

  /** +editEntry(ShoppingListEntry entry) void */
  editEntry(entry) {
    throw new Error('Not built yet: ShoppingListController.editEntry');
  }

  /** +generateSuggestions() List<ReplenishmentSuggestion> */
  generateSuggestions() {
    throw new Error('Not built yet: ShoppingListController.generateSuggestions');
  }

  /** +respondToSuggestion(String id, bool accepted) void */
  respondToSuggestion(id, accepted) {
    throw new Error('Not built yet: ShoppingListController.respondToSuggestion');
  }

  /** +markBought(String entryId, bool bought) void */
  markBought(entryId, bought) {
    throw new Error('Not built yet: ShoppingListController.markBought');
  }

  /** +offerInventoryUpdate() void */
  offerInventoryUpdate() {
    throw new Error('Not built yet: ShoppingListController.offerInventoryUpdate');
  }
}
