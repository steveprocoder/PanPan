/* Helper, not on class diagram · the database source: the recipe database: the app's own recipes (RecipeDatabase) */
import { RecipeDatabase } from './services/RecipeDatabase.js';

const database = new RecipeDatabase();

export default {
  id: 'database',
  icon: 'list',
  isAvailable: () => database.isAvailable(),
  listRecipes: async (filter) => (await database.getAllRecipes()).filter((recipe) => filter.matches(recipe)),
  getRecipe: (id) => database.getRecipe(id),
};
