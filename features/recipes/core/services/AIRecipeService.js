/* AIRecipeService «M» · diagram V4 · feature: recipes · status: stub */
import { api as appApi } from '../../../../core/data/api.js';
import { DATA_SOURCE } from '../../../../core/data/config.js';
import { RecipeIngredient } from '../models/RecipeIngredient.js';
import { RecipeStep } from '../models/RecipeStep.js';
import { newPartId, newRecipe } from './own-recipes.js';

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   - - > Recipe (dependency) structures ingredients and steps
 *
 * The AI is Google's Gemini, asked by the backend (backend/recipe_import.py), which also checks its answers. Built: extractRecipeDraft,
 * validateRecipe and isAvailable. generateRecipe is Phase 7's "Make something up". What asks the backend is async.
 *
 * new AIRecipeService()            the app's. The demo has no backend, so there it isn't available
 * new AIRecipeService({ api })     others (tests)
 */
export class AIRecipeService {
  #api;

  constructor({ api = DATA_SOURCE === 'database' ? appApi : null } = {}) {
    this.#api = api;
  }

  /** +generateRecipe(List<FoodFamily> families, List<CookwareItem> cookware, RecipeFilter filter) Recipe */
  generateRecipe(families, cookware, filter) {
    throw new Error('Not built yet: AIRecipeService.generateRecipe');
  }

  /**
   * +extractRecipeDraft(List<VideoEvidence> evidence, String caption) Recipe · what the words say, and nothing more: servings, times and
   * amounts they don't give are null. Throws an ApiError whose message can be shown; its status is 422 when there is no recipe in them.
   */
  async extractRecipeDraft(evidence, caption) {
    const found = await this.#api('POST', 'import/recipe', { caption, evidence: evidence.map((part) => part.toJSON()) });
    const recipe = newRecipe({ title: found.title });
    const { recipeId } = recipe;
    Object.assign(recipe, {
      baseServings: found.baseServings, preparationMinutes: found.preparationMinutes, cookingMinutes: found.cookingMinutes, cookwareIds: found.cookwareIds,
    });
    recipe.ingredients = found.ingredients.map(({ displayText, itemId, familyId, quantity, unit, grams, optional }) => new RecipeIngredient({
      ingredientId: newPartId(recipe), recipeId, displayText, itemId, familyId, optional,
      sourceQuantity: quantity, sourceUnit: unit, baseGrams: grams, quantityKnown: quantity !== null, gramsKnown: grams !== null,
    }));
    recipe.steps = found.steps.map(({ instruction, uses, timerSeconds, videoTimestampSeconds }, i) => new RecipeStep({
      stepId: newPartId(recipe), recipeId, stepNumber: i + 1, instruction, timerSeconds, videoTimestampSeconds,
      ingredientIds: uses.map((at) => recipe.ingredients[at].ingredientId),
    }));
    return recipe;
  }

  /** +validateRecipe(Recipe recipe) List<String> · what it doesn't say, in words that follow "It doesn't say" */
  validateRecipe(recipe) {
    return [
      !recipe.ingredients.length && 'what goes in it',
      !recipe.steps.length && 'how to make it',
      !recipe.baseServings && 'how many it serves',
      !(recipe.preparationMinutes || recipe.cookingMinutes) && 'how long it takes',
    ].filter(Boolean);
  }

  /** +isAvailable() bool · there is a backend, and it has a key for the AI */
  async isAvailable() {
    if (!this.#api) return false;
    try {
      return (await this.#api('GET', 'import')).available;
    } catch {
      return false; // no connection: core/app.js says so when something can't be saved
    }
  }
}
