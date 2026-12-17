/* Helper, not on class diagram · the recipe database's source contract: what every source of recipe data provides; check(source) throws if something is missing */

/**
 * @typedef {Object} RecipeSource
 * @property {string} sourceName                                 where the recipes come from, e.g. 'Sample data'
 * @property {() => Promise<Object[]>} getAllRecipes             every recipe, as plain rows (see below)
 * @property {(recipeId: string) => Promise<Object|null>} getRecipe   one recipe row, or null when there is none
 * @property {() => Promise<boolean>} isAvailable                false when the source can't be reached
 *
 * A recipe row has the fields of core/schema/recipe.schema.js, and two lists beside them: ingredients (recipe-ingredient.schema.js)
 * and steps (recipe-step.schema.js). Foods and cookware are named by the app's own ids, so a real source matches its foods to the
 * catalogue before it answers. An ingredient it can't weigh has gramsKnown: false, never a guess.
 *
 * Not the same as core/source-contract.js: that one is for the plug-ins recipes come from (database, AI, reels); this one is where
 * the database plug-in gets its rows.
 *
 * To add a real source: a new file beside SampleRecipeSource.js that follows this contract, one line in SOURCES in RecipeDatabase.js,
 * and its name in recipe-config.js.
 */
export function check(source) {
  if (typeof source?.sourceName !== 'string' || !source.sourceName) throw new Error('A recipe source needs a sourceName');
  for (const method of ['getAllRecipes', 'getRecipe', 'isAvailable']) {
    if (typeof source[method] !== 'function') throw new Error(`Recipe source '${source.sourceName}' needs ${method}()`);
  }
  return source;
}
