/* Helper, not on class diagram · public API of the recipes feature: the only file other features may import */
import { RecipeController } from './core/controllers/RecipeController.js';
import { Recipe } from './core/models/Recipe.js';
import { RecipeIngredient } from './core/models/RecipeIngredient.js';
import { RecipeStep } from './core/models/RecipeStep.js';
import { RecipeDetailView } from './core/views/RecipeDetailView.js';
import { RecipeSuggestionView } from './core/views/RecipeSuggestionView.js';
import { ReelImportController } from './sources/reel-import/controllers/ReelImportController.js';
import { ReelImportView } from './sources/reel-import/views/ReelImportView.js';

export { sources } from './core/sources.js';

/** For cooking, which shows a recipe the way its page does: its first pictures, its whole time, an ingredient's picture, name and amount */
export { heroIcons, iconOf, ingredientAmount, ingredientName, timeText } from './core/services/recipe-text.js';

/**
 * Screens (names: the prototype's keys, SCREEN-MAP.md). What Do I Cook?, Recipe ideas and Saved share one view; the params say which.
 * The Recipe page is opened with { recipeId }. Check recipe makes or changes one of your own; ReelImportController lists its params.
 */
export const routes = [
  { name: 'cook', view: RecipeSuggestionView, controller: RecipeController, params: { screen: 'pick' } },
  { name: 'recipes', view: RecipeSuggestionView, controller: RecipeController, params: { screen: 'ideas' } },
  { name: 'saved', view: RecipeSuggestionView, controller: RecipeController, params: { screen: 'saved' } },
  { name: 'recipe', view: RecipeDetailView, controller: RecipeController },
  { name: 'draft', view: ReelImportView, controller: ReelImportController },
];

/** The recipes everyone shares, for tools/export-seeds.mjs: { collection: async () => ({ id: record }) } */
export const sharedSeeds = {
  recipes: async () => Object.fromEntries((await import('./sources/database/data/recipes-sample.js')).default.map((recipe) => [recipe.recipeId, recipe])),
};

/** The mock accounts' own recipes, also for tools/export-seeds.mjs */
export const mockRecipes = () => import('./core/data/mock-recipes.js');

/**
 * Collections with their model and seed file: the saved recipes, each a full copy, and the ones people make themselves (isMine). Matches, what is available and filters are worked out
 * each time, so recipeMatches, ingredientAvailabilities and recipeFilters are not among them.
 */
export const collections = {
  recipes: { model: Recipe, seed: () => import('./core/data/recipes.seed.js') },
  recipeIngredients: { model: RecipeIngredient, seed: () => import('./core/data/recipeIngredients.seed.js') },
  recipeSteps: { model: RecipeStep, seed: () => import('./core/data/recipeSteps.seed.js') },
};
