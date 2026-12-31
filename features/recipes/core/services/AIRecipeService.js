/* AIRecipeService «M» · diagram V4 · feature: recipes · status: built */
import { api as appApi } from '../../../../core/data/api.js';
import { DATA_SOURCE } from '../../../../core/data/config.js';
import { localTime } from '../../../macros/index.js';
import { RecipeIngredient } from '../models/RecipeIngredient.js';
import { RecipeStep } from '../models/RecipeStep.js';
import { mockIdeas } from './mock-ideas.js';
import { newGeneratedRecipe, newPartId, newRecipe } from './own-recipes.js';

/** The demo's canned recipes take this long, in ms, so PanPan tossing the food can be seen without Gemini */
const DEMO_WAIT = 5000;

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   - - > Recipe (dependency) structures ingredients and steps
 *
 * The AI is Google's Gemini, asked by the backend (backend/recipe_import.py), which also checks its answers. What asks the backend is async.
 * generateRecipe ("Make something up") gives a list of up to three to pick from, where V4 says one Recipe.
 *
 * new AIRecipeService()                       the app's. The demo has no backend: there it reads no links, and generateRecipe is a MOCK
 *                                             (mock-ideas.js) that waits 5 seconds
 * new AIRecipeService({ api, demoWait })      others (tests). demoWait is the demo's wait in ms; 0 waits not at all
 */
export class AIRecipeService {
  #api;
  #demoWait;

  constructor({ api = DATA_SOURCE === 'database' ? appApi : null, demoWait = DEMO_WAIT } = {}) {
    this.#api = api;
    this.#demoWait = demoWait;
  }

  /**
   * +generateRecipe(List<FoodFamily> families, List<CookwareItem> cookware, RecipeFilter filter) List<Recipe> · up to three, not saved.
   * families are the foods to use first: the backend reads the rest of the kitchen itself, and what is left of the daily goals on the phone's day,
   * which is why it is told the phone's time. Throws an ApiError when there are none.
   */
  async generateRecipe(families, cookware, filter) {
    if (!this.#api && this.#demoWait) await new Promise((resolve) => { setTimeout(resolve, this.#demoWait); });
    const { recipes } = this.#api ? await this.#api('POST', 'import/ideas', {
      familyIds: families.map(({ familyId }) => familyId), cookwareIds: cookware.map(({ cookwareId }) => cookwareId), maxMinutes: filter.maxPreparationMinutes,
      localTime: localTime(new Date()),
    }) : { recipes: mockIdeas(families) };
    return recipes.map((found) => fill(newGeneratedRecipe({ title: found.title }), found));
  }

  /**
   * +extractRecipeDraft(List<VideoEvidence> evidence, String caption) Recipe · what the words say, and nothing more: servings, times and
   * amounts they don't give are null. Throws an ApiError whose message can be shown; its status is 422 when there is no recipe in them.
   */
  async extractRecipeDraft(evidence, caption) {
    const found = await this.#api('POST', 'import/recipe', { caption, evidence: evidence.map((part) => part.toJSON()) });
    return fill(newRecipe({ title: found.title }), found);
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

/** A new recipe with everything the backend found or made up for it */
function fill(recipe, found) {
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
