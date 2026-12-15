/* IntroView «V» · diagram V4 · feature: intro · status: stub */
import { View } from '../../../core/base/View.js';

/**
 * Diagram: (new in V4)
 * Note on diagram: First-run setup in five steps: welcome, your kitchen, your macros, your recipes, all set.
 * Links on the diagram:
 *   ───> IntroController (association) sets up the app
 *
 * Built in Phase 7.
 */
export class IntroView extends View {
  /** -String currentStep */
  currentStep = null;

  /** +showStep(String step) void */
  showStep(step) {
    throw new Error('Not built yet: IntroView.showStep');
  }

  /** +showFoundItems(List<FoodBatch> batches) void */
  showFoundItems(batches) {
    throw new Error('Not built yet: IntroView.showFoundItems');
  }

  /** +showCookwarePicker(List<CookwareItem> items) void */
  showCookwarePicker(items) {
    throw new Error('Not built yet: IntroView.showCookwarePicker');
  }

  /** +showMacroAims(MacroGoal goal) void */
  showMacroAims(goal) {
    throw new Error('Not built yet: IntroView.showMacroAims');
  }

  /** +showStarterRecipes(List<Recipe> recipes) void */
  showStarterRecipes(recipes) {
    throw new Error('Not built yet: IntroView.showStarterRecipes');
  }

  /** +showSummary(int foodCount, int recipeCount) void */
  showSummary(foodCount, recipeCount) {
    throw new Error('Not built yet: IntroView.showSummary');
  }
}
