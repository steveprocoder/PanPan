/* Helper, not on class diagram · the public source: recipes other people made and let everyone see */
import { PublicRecipes } from './services/PublicRecipes.js';

const recipes = new PublicRecipes();

export default {
  id: 'public',
  icon: 'share',
  isAvailable: () => recipes.isAvailable(),
  listRecipes: async (filter) => (await recipes.getAllRecipes()).filter((recipe) => filter.matches(recipe)),
  getRecipe: async (id) => (await recipes.getAllRecipes()).find((recipe) => recipe.recipeId === id) ?? null,
};
