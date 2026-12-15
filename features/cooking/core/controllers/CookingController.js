/* CookingController «C» · diagram V4 · feature: cooking · status: stub */
import { Controller } from '../../../../core/base/Controller.js';

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   ───> CookingSession (association) manages
 *   - - > InventoryController (dependency) deducts used ingredients
 *   - - > NotificationService (dependency) sends timer alerts
 */
export class CookingController extends Controller {
  /** +startPhoneCooking(Recipe recipe, int servings) CookingSession */
  startPhoneCooking(recipe, servings) {
    throw new Error('Not built yet: CookingController.startPhoneCooking');
  }

  /** +nextStep() bool */
  nextStep() {
    throw new Error('Not built yet: CookingController.nextStep');
  }

  /** +previousStep() bool */
  previousStep() {
    throw new Error('Not built yet: CookingController.previousStep');
  }

  /** +startStepTimer() CookingTimer */
  startStepTimer() {
    throw new Error('Not built yet: CookingController.startStepTimer');
  }

  /** +completeSession(bool updateInventory) void */
  completeSession(updateInventory) {
    throw new Error('Not built yet: CookingController.completeSession');
  }

  /** +listModes() List<String> */
  listModes() {
    throw new Error('Not built yet: CookingController.listModes');
  }
}
