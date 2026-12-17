/* AIRecipeService «M» · diagram V4 · feature: recipes · status: stub */

/**
 * MOCK when built (ARCHITECTURE.md section 2): fakes technology the app does not have yet.
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   - - > Recipe (dependency) structures ingredients and steps
 */
export class AIRecipeService {
  /** +generateRecipe(List<FoodFamily> families, List<CookwareItem> cookware, RecipeFilter filter) Recipe */
  generateRecipe(families, cookware, filter) {
    throw new Error('Not built yet: AIRecipeService.generateRecipe');
  }

  /** +extractRecipeDraft(List<VideoEvidence> evidence, String caption) Recipe */
  extractRecipeDraft(evidence, caption) {
    throw new Error('Not built yet: AIRecipeService.extractRecipeDraft');
  }

  /** +validateRecipe(Recipe recipe) List<String> */
  validateRecipe(recipe) {
    throw new Error('Not built yet: AIRecipeService.validateRecipe');
  }

  /** +isAvailable() bool */
  isAvailable() {
    throw new Error('Not built yet: AIRecipeService.isAvailable');
  }
}
