/* Helper, not on class diagram · TEMPLATE: a new recipe source. Copy this folder to features/recipes/sources/<id>/, fill every field, then add it to core/sources.js */

export default {
  id: 'my-source',                   // short name
  icon: 'list',                      // a PanPan.Emoji name
  isAvailable: () => false,          // false when the source cannot be used right now
  listRecipes: (filter) => [],       // the recipes this source offers for a RecipeFilter
  getRecipe: (id) => null,           // one recipe by its id
};
