/* InventoryView «V» · diagram V2 · feature: inventory/food · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> InventoryController (association) edits stock
 */
export class InventoryView extends View {
  /** +showItems(List<FoodBatch> batches) void */
  showItems(batches) {
    throw new Error('Not built yet: InventoryView.showItems');
  }

  /** +showAddItemForm() void */
  showAddItemForm() {
    throw new Error('Not built yet: InventoryView.showAddItemForm');
  }

  /** +showEditForm(FoodBatch batch) void */
  showEditForm(batch) {
    throw new Error('Not built yet: InventoryView.showEditForm');
  }

  /** +showValidationErrors(List<String> errors) void */
  showValidationErrors(errors) {
    throw new Error('Not built yet: InventoryView.showValidationErrors');
  }

  /** +confirmRemoval(FoodBatch batch) void */
  confirmRemoval(batch) {
    throw new Error('Not built yet: InventoryView.confirmRemoval');
  }
}
