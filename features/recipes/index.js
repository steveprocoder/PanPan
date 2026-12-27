/* Helper, not on class diagram · public API of the recipes feature: the only file other features may import */
import { RecipeController } from './core/controllers/RecipeController.js';
import { Recipe } from './core/models/Recipe.js';
import { RecipeIngredient } from './core/models/RecipeIngredient.js';
import { RecipeStep } from './core/models/RecipeStep.js';
import { RecipeDetailView } from './core/views/RecipeDetailView.js';
import { RecipeSuggestionView } from './core/views/RecipeSuggestionView.js';

export { sources } from './core/sources.js';

/** For cooking, which shows a recipe the way its page does: its first pictures, its whole time, an ingredient's picture and its amount */
export { heroIcons, iconOf, ingredientAmount, timeText } from './core/services/recipe-text.js';

/**
 * Screens (names: the prototype's keys, SCREEN-MAP.md). What Do I Cook?, Recipe ideas and Saved share one view; the params say which.
 * The Recipe page is opened with { recipeId }.
 */
export const routes = [
  { name: 'cook', view: RecipeSuggestionView, controller: RecipeController, params: { screen: 'pick' } },
  { name: 'recipes', view: RecipeSuggestionView, controller: RecipeController, params: { screen: 'ideas' } },
  { name: 'saved', view: RecipeSuggestionView, controller: RecipeController, params: { screen: 'saved' } },
  { name: 'recipe', view: RecipeDetailView, controller: RecipeController },
];

/** The recipes everyone shares, for tools/export-seeds.mjs: { collection: async () => ({ id: record }) } */
export const sharedSeeds = {
  recipes: async () => Object.fromEntries((await import('./sources/database/data/recipes-sample.js')).default.map((recipe) => [recipe.recipeId, recipe])),
};

/**
 * Collections with their model and seed file: the saved recipes, each a full copy. Matches, what is available and filters are worked out
 * each time, so recipeMatches, ingredientAvailabilities and recipeFilters are not among them.
 */
export const collections = {
  recipes: { model: Recipe, seed: () => import('./core/data/recipes.seed.js') },
  recipeIngredients: { model: RecipeIngredient, seed: () => import('./core/data/recipeIngredients.seed.js') },
  recipeSteps: { model: RecipeStep, seed: () => import('./core/data/recipeSteps.seed.js') },
};
