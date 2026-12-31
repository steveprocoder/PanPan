/* Helper, not on class diagram · the ai-generated source: the recipes "Make something up" made this session (AIRecipeService), until the app is closed */
import { Recipe } from '../../core/models/Recipe.js';
import { RecipeIngredient } from '../../core/models/RecipeIngredient.js';
import { RecipeStep } from '../../core/models/RecipeStep.js';
import { recipeSession } from '../../core/services/recipe-session.js';

/** A copy each time, as a source on a server gives: the heart on the Recipe page doesn't change the one kept here */
const copyOf = (recipe) => Object.assign(Recipe.fromJSON(recipe.toJSON()), {
  ingredients: recipe.ingredients.map((ingredient) => RecipeIngredient.fromJSON(ingredient.toJSON())),
  steps: recipe.steps.map((step) => RecipeStep.fromJSON(step.toJSON())),
});

export default {
  id: 'ai-generated',
  icon: 'cooking',
  isAvailable: async () => recipeSession.madeUp().length > 0,
  // Only the ones that were opened: the others weren't wanted, so they don't come back among the ideas
  listRecipes: async (filter) => [...recipeSession.opened.values()].filter((recipe) => filter.matches(recipe)).map(copyOf),
  getRecipe: async (id) => {
    const recipe = recipeSession.madeUp().find((other) => other.recipeId === id);
    return recipe ? copyOf(recipe) : null;
  },
};
