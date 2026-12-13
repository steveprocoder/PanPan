/* RecipeDetailView «V» · diagram V2 · feature: recipes · status: stub */
import { View } from '../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> RecipeController (association) scales and saves
 *   ───> ShoppingListController (association) adds shortfalls
 *   ───> CookingController (association) starts cooking
 *   ───> ARController (association) opens AR guidance
 *   ───> MacroController (association) previews macros
 */
export class RecipeDetailView extends View {
  /** -int selectedServings */
  selectedServings = null;

  /** +showRecipe(Recipe recipe) void */
  showRecipe(recipe) {
    throw new Error('Not built yet: RecipeDetailView.showRecipe');
  }

  /** +showAvailability(RecipeMatch match) void */
  showAvailability(match) {
    throw new Error('Not built yet: RecipeDetailView.showAvailability');
  }

  /** +showScaledIngredients(List<RecipeIngredient> items) void */
  showScaledIngredients(items) {
    throw new Error('Not built yet: RecipeDetailView.showScaledIngredients');
  }

  /** +showCookwareStatus(List<CookwareItem> cookware) void */
  showCookwareStatus(cookware) {
    throw new Error('Not built yet: RecipeDetailView.showCookwareStatus');
  }

  /** +showMissingActions() void */
  showMissingActions() {
    throw new Error('Not built yet: RecipeDetailView.showMissingActions');
  }

  /** +showMacrosPerServing(MacroEstimate estimate) void */
  showMacrosPerServing(estimate) {
    throw new Error('Not built yet: RecipeDetailView.showMacrosPerServing');
  }
}
