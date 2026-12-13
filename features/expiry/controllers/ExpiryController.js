/* ExpiryController «C» · diagram V2 · feature: expiry · status: stub */
import { Controller } from '../../../core/base/Controller.js';

/**
 * Note on diagram: The default alert period is 3 days and can be changed.
 * Links on the diagram:
 *   - - > InventoryStore (dependency) checks dates
 *   - - > ExpiryAlert (dependency) creates
 *   - - > NotificationService (dependency) sends alerts
 *   - - > InventoryController (dependency) applies actions
 *   - - > ShoppingListController (dependency) replenishes discarded food
 *   - - > RecipeController (dependency) prioritises expiring food
 */
export class ExpiryController extends Controller {
  /** +checkInventory(Date today) List<ExpiryAlert> */
  checkInventory(today) {
    throw new Error('Not built yet: ExpiryController.checkInventory');
  }

  /** +openAlert(String alertId) List<FoodBatch> */
  openAlert(alertId) {
    throw new Error('Not built yet: ExpiryController.openAlert');
  }

  /** +keepItem(String batchId) void */
  keepItem(batchId) {
    throw new Error('Not built yet: ExpiryController.keepItem');
  }

  /** +markUsed(String batchId) void */
  markUsed(batchId) {
    throw new Error('Not built yet: ExpiryController.markUsed');
  }

  /** +discardAndReplenish(String batchId) void */
  discardAndReplenish(batchId) {
    throw new Error('Not built yet: ExpiryController.discardAndReplenish');
  }

  /** +findRecipe(List<String> batchIds) void */
  findRecipe(batchIds) {
    throw new Error('Not built yet: ExpiryController.findRecipe');
  }
}
