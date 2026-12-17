/* ReelImportView «V» · diagram V2 · feature: recipes/reel-import · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> ReelImportController (association) imports and reviews
 *   ───> ShoppingListController (association) adds confirmed shortfalls
 *   ───> CookingController (association) cooks reviewed recipe
 *   ───> ARController (association) opens AR for cooking session
 */
export class ReelImportView extends View {
  /** +showLinkInput() void */
  showLinkInput() {
    throw new Error('Not built yet: ReelImportView.showLinkInput');
  }

  /** +showShareConfirmation(ReelImport reelImport) void */
  showShareConfirmation(reelImport) {
    throw new Error('Not built yet: ReelImportView.showShareConfirmation');
  }

  /** +showProgress(String stage) void */
  showProgress(stage) {
    throw new Error('Not built yet: ReelImportView.showProgress');
  }

  /** +showRecipeEditor(Recipe draft) void */
  showRecipeEditor(draft) {
    throw new Error('Not built yet: ReelImportView.showRecipeEditor');
  }

  /** +showMissingQuantityPrompt(List<RecipeIngredient> items) void */
  showMissingQuantityPrompt(items) {
    throw new Error('Not built yet: ReelImportView.showMissingQuantityPrompt');
  }

  /** +showHaveAndNeed(RecipeMatch match) void */
  showHaveAndNeed(match) {
    throw new Error('Not built yet: ReelImportView.showHaveAndNeed');
  }

  /** +showImportFailure(String reason) void */
  showImportFailure(reason) {
    throw new Error('Not built yet: ReelImportView.showImportFailure');
  }

  /** +showManualEntryOption() void */
  showManualEntryOption() {
    throw new Error('Not built yet: ReelImportView.showManualEntryOption');
  }

  /** +showCookOptions(Recipe recipe) void */
  showCookOptions(recipe) {
    throw new Error('Not built yet: ReelImportView.showCookOptions');
  }
}
