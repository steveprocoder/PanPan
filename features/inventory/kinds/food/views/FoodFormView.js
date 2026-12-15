/* FoodFormView «V» · diagram V4 · feature: inventory/food · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Diagram: (V4: renamed from InventoryView)
 * Links on the diagram:
 *   ───> InventoryController (association) edits stock
 */
export class FoodFormView extends View {
  /** +showItems(List<FoodBatch> batches) void */
  showItems(batches) {
    throw new Error('Not built yet: FoodFormView.showItems');
  }

  /** +showAddItemForm() void */
  showAddItemForm() {
    throw new Error('Not built yet: FoodFormView.showAddItemForm');
  }

  /** +showEditForm(FoodBatch batch) void */
  showEditForm(batch) {
    throw new Error('Not built yet: FoodFormView.showEditForm');
  }

  /** +showValidationErrors(List<String> errors) void */
  showValidationErrors(errors) {
    throw new Error('Not built yet: FoodFormView.showValidationErrors');
  }

  /** +confirmRemoval(FoodBatch batch) void */
  confirmRemoval(batch) {
    throw new Error('Not built yet: FoodFormView.confirmRemoval');
  }
}
