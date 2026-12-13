/* ExpiryAlertView «V» · diagram V2 · feature: expiry · status: stub */
import { View } from '../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> ExpiryController (association) applies item action
 */
export class ExpiryAlertView extends View {
  /** +showAffectedItems(List<FoodBatch> batches) void */
  showAffectedItems(batches) {
    throw new Error('Not built yet: ExpiryAlertView.showAffectedItems');
  }

  /** +showItemActions(FoodBatch batch) void */
  showItemActions(batch) {
    throw new Error('Not built yet: ExpiryAlertView.showItemActions');
  }

  /** +showFindRecipeAction() void */
  showFindRecipeAction() {
    throw new Error('Not built yet: ExpiryAlertView.showFindRecipeAction');
  }
}
