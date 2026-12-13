/* Helper, not on class diagram · the database source: the recipe database: the app's own recipes (RecipeDatabase) */

export default {
  id: 'database',
  icon: 'list',
  isAvailable: () => {
    throw new Error('Not built yet: database source.isAvailable');
  },
  listRecipes: (filter) => {
    throw new Error('Not built yet: database source.listRecipes');
  },
  getRecipe: (id) => {
    throw new Error('Not built yet: database source.getRecipe');
  },
};
