/* KitchenView «V» · diagram V2 · feature: inventory/food · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> InventoryController (association) manages kitchen stock
 *   ───> MacroController (association) logs food eaten
 */
export class KitchenView extends View {
  /** -String selectedLocationId */
  selectedLocationId = null;

  /** -List<String> pickedFamilyIds */
  pickedFamilyIds = [];

  /** +showKitchen(List<FoodBatch> batches) void */
  showKitchen(batches) {
    throw new Error('Not built yet: KitchenView.showKitchen');
  }

  /** +showFoodCard(FoodFamily family) void */
  showFoodCard(family) {
    throw new Error('Not built yet: KitchenView.showFoodCard');
  }

  /** +showCookBar(List<FoodFamily> picks) void */
  showCookBar(picks) {
    throw new Error('Not built yet: KitchenView.showCookBar');
  }

  /** +showHistory(List<InventoryTransaction> items) void */
  showHistory(items) {
    throw new Error('Not built yet: KitchenView.showHistory');
  }
}
