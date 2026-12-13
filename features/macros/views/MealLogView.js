/* MealLogView «V» · diagram V2 · feature: macros · status: stub */
import { View } from '../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> MacroController (association) logs edits and deletes
 */
export class MealLogView extends View {
  /** +showFoodSearch(List<FoodItem> results) void */
  showFoodSearch(results) {
    throw new Error('Not built yet: MealLogView.showFoodSearch');
  }

  /** +showPortionPicker(String unit) void */
  showPortionPicker(unit) {
    throw new Error('Not built yet: MealLogView.showPortionPicker');
  }

  /** +showMacroPreview(MacroEstimate estimate) void */
  showMacroPreview(estimate) {
    throw new Error('Not built yet: MealLogView.showMacroPreview');
  }

  /** +showEntryEditor(MealLogEntry entry) void */
  showEntryEditor(entry) {
    throw new Error('Not built yet: MealLogView.showEntryEditor');
  }

  /** +showMissingNutritionPrompt(List<String> missingInputs) void */
  showMissingNutritionPrompt(missingInputs) {
    throw new Error('Not built yet: MealLogView.showMissingNutritionPrompt');
  }
}
