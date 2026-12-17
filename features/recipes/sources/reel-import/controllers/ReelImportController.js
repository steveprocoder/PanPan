/* ReelImportController «C» · diagram V2 · feature: recipes/reel-import · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';

/**
 * Links on the diagram:
 *   ───> ReelImport (association) manages import
 *   - - > TranscriptionService (dependency) reads accessible video
 *   - - > AIRecipeService (dependency) extracts draft
 *   - - > FoodMatchingService (dependency) finds ingredient candidates
 *   - - > InventoryController (dependency) loads current stock
 *   - - > RecipeRankingService (dependency) checks selected servings
 *   - - > LocalRepository (dependency) saves confirmed recipe
 */
export class ReelImportController extends Controller {
  /** +startShareImport(String sharedUrl) ReelImport */
  startShareImport(sharedUrl) {
    throw new Error('Not built yet: ReelImportController.startShareImport');
  }

  /** +startLinkImport(String sourceUrl) ReelImport */
  startLinkImport(sourceUrl) {
    throw new Error('Not built yet: ReelImportController.startLinkImport');
  }

  /** +processVideo(ReelImport reelImport) Recipe */
  processVideo(reelImport) {
    throw new Error('Not built yet: ReelImportController.processVideo');
  }

  /** +editDraft(Recipe draft) void */
  editDraft(draft) {
    throw new Error('Not built yet: ReelImportController.editDraft');
  }

  /** +confirmRecipe(ReelImport reelImport, Recipe draft) bool */
  confirmRecipe(reelImport, draft) {
    throw new Error('Not built yet: ReelImportController.confirmRecipe');
  }

  /** +checkAvailability(Recipe recipe, int servings) RecipeMatch */
  checkAvailability(recipe, servings) {
    throw new Error('Not built yet: ReelImportController.checkAvailability');
  }

  /** +retryImport(String importId) void */
  retryImport(importId) {
    throw new Error('Not built yet: ReelImportController.retryImport');
  }
}
