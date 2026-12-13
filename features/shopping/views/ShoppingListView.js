/* ShoppingListView «V» · diagram V2 · feature: shopping · status: stub */
import { View } from '../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> ShoppingListController (association) manages list
 */
export class ShoppingListView extends View {
  /** +showList(ShoppingList list) void */
  showList(list) {
    throw new Error('Not built yet: ShoppingListView.showList');
  }

  /** +showGroupedEntries(Map groups) void */
  showGroupedEntries(groups) {
    throw new Error('Not built yet: ShoppingListView.showGroupedEntries');
  }

  /** +showSuggestions(List<ReplenishmentSuggestion> items) void */
  showSuggestions(items) {
    throw new Error('Not built yet: ShoppingListView.showSuggestions');
  }

  /** +showBasketProgress(int bought, int total) void */
  showBasketProgress(bought, total) {
    throw new Error('Not built yet: ShoppingListView.showBasketProgress');
  }

  /** +showEmptyMessage() void */
  showEmptyMessage() {
    throw new Error('Not built yet: ShoppingListView.showEmptyMessage');
  }
}
