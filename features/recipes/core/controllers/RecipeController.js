/* RecipeController «C» · diagram V2 · feature: recipes · status: stub */
import { Controller } from '../../../../core/base/Controller.js';

/**
 * Links on the diagram:
 *   - - > RecipeRankingService (dependency) ranks recipes
 *   - - > RecipeDatabase (dependency) fetches recipes
 *   - - > AIRecipeService (dependency) generates recipes
 *   - - > LocalRepository (dependency) saves recipes
 */
export class RecipeController extends Controller {
  /** +suggestRecipes(RecipeFilter filter) List<RecipeMatch> */
  suggestRecipes(filter) {
    throw new Error('Not built yet: RecipeController.suggestRecipes');
  }

  /** +generateAIRecipe(List<String> familyIds) Recipe */
  generateAIRecipe(familyIds) {
    throw new Error('Not built yet: RecipeController.generateAIRecipe');
  }

  /** +selectRecipe(String recipeId) Recipe */
  selectRecipe(recipeId) {
    throw new Error('Not built yet: RecipeController.selectRecipe');
  }

  /** +changeServings(int servings) RecipeMatch */
  changeServings(servings) {
    throw new Error('Not built yet: RecipeController.changeServings');
  }

  /** +swapIngredient(String ingredientId, String itemId) void */
  swapIngredient(ingredientId, itemId) {
    throw new Error('Not built yet: RecipeController.swapIngredient');
  }

  /** +saveRecipe(String recipeId) void */
  saveRecipe(recipeId) {
    throw new Error('Not built yet: RecipeController.saveRecipe');
  }
}
