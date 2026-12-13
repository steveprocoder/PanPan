/* RecipeRankingService «M» · diagram V2 · feature: recipes · status: stub */

/**
 * Links on the diagram:
 *   - - > InventoryStore (dependency) checks stock
 *   - - > UnitConversionService (dependency) compares amounts
 *   - - > RecipeMatch (dependency) creates
 */
export class RecipeRankingService {
  /** +rank(InventoryStore inventory, RecipeFilter filter) List<RecipeMatch> */
  rank(inventory, filter) {
    throw new Error('Not built yet: RecipeRankingService.rank');
  }

  /** +matchRecipe(Recipe recipe, InventoryStore inventory, int servings) RecipeMatch */
  matchRecipe(recipe, inventory, servings) {
    throw new Error('Not built yet: RecipeRankingService.matchRecipe');
  }

  /** +scoreAvailability(Recipe recipe) float */
  scoreAvailability(recipe) {
    throw new Error('Not built yet: RecipeRankingService.scoreAvailability');
  }

  /** +scoreExpiryPriority(Recipe recipe) float */
  scoreExpiryPriority(recipe) {
    throw new Error('Not built yet: RecipeRankingService.scoreExpiryPriority');
  }

  /** +maxServings(Recipe recipe) int */
  maxServings(recipe) {
    throw new Error('Not built yet: RecipeRankingService.maxServings');
  }

  /** +findSubstitutes(RecipeIngredient ingredient) List<FoodItem> */
  findSubstitutes(ingredient) {
    throw new Error('Not built yet: RecipeRankingService.findSubstitutes');
  }
}
