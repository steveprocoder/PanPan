/* Helper, not on class diagram · public API of the recipes feature: the only file other features may import */
import { Recipe } from './core/models/Recipe.js';
import { RecipeIngredient } from './core/models/RecipeIngredient.js';
import { RecipeStep } from './core/models/RecipeStep.js';

export { sources } from './core/sources.js';

/** Screens: { name, view, controller }. Empty until Phase 5. */
export const routes = [];

/**
 * Collections with their model and seed file: the saved recipes, each a full copy. Matches, what is available and filters are worked out
 * each time, so recipeMatches, ingredientAvailabilities and recipeFilters are not among them.
 */
export const collections = {
  recipes: { model: Recipe, seed: () => import('./core/data/recipes.seed.js') },
  recipeIngredients: { model: RecipeIngredient, seed: () => import('./core/data/recipeIngredients.seed.js') },
  recipeSteps: { model: RecipeStep, seed: () => import('./core/data/recipeSteps.seed.js') },
};
