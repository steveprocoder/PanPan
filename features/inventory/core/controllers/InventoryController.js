/* InventoryController «C» · diagram V3 · feature: inventory · status: stub */
import { Controller } from '../../../../core/base/Controller.js';

/**
 * Diagram: (changed in V3)
 * Links on the diagram:
 *   ───> InventoryStore (association) manages
 *   - - > LocalRepository (dependency) loads and saves
 *   - - > UnitConversionService (dependency) validates amounts
 *   - - > FoodCatalogue (dependency) finds items
 */
export class InventoryController extends Controller {
  /** +loadInventory() InventoryStore */
  loadInventory() {
    throw new Error('Not built yet: InventoryController.loadInventory');
  }

  /** +addItem(String itemId, float amount, Date bestBefore) bool */
  addItem(itemId, amount, bestBefore) {
    throw new Error('Not built yet: InventoryController.addItem');
  }

  /** +editBatch(FoodBatch batch) bool */
  editBatch(batch) {
    throw new Error('Not built yet: InventoryController.editBatch');
  }

  /** +removeBatch(String batchId) bool */
  removeBatch(batchId) {
    throw new Error('Not built yet: InventoryController.removeBatch');
  }

  /** +markUsedUp(String batchId) bool */
  markUsedUp(batchId) {
    throw new Error('Not built yet: InventoryController.markUsedUp');
  }

  /** +consumeForRecipe(CookingSession session) bool */
  consumeForRecipe(session) {
    throw new Error('Not built yet: InventoryController.consumeForRecipe');
  }

  /** +undo(String transactionId) bool */
  undo(transactionId) {
    throw new Error('Not built yet: InventoryController.undo');
  }

  /** +setCookwareOwned(String cookwareId, bool owned) void */
  setCookwareOwned(cookwareId, owned) {
    throw new Error('Not built yet: InventoryController.setCookwareOwned');
  }

  /** +addCustomCookware(String name) CookwareItem */
  addCustomCookware(name) {
    throw new Error('Not built yet: InventoryController.addCustomCookware');
  }
}
