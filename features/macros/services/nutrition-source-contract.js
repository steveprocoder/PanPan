/* Helper, not on class diagram · the nutrition source contract: what every source of nutrition data provides; check(source) throws if something is missing */

/**
 * @typedef {Object} NutritionSource
 * @property {string} sourceName                       where the numbers come from, e.g. 'USDA FoodData Central'
 * @property {(item: Object) => (Object|null)} lookup  a FoodItem → a NutritionProfile record (plain object with the fields of
 *                                                     nutrition-profile.schema.js), or null when the source doesn't know the food
 * @property {() => boolean} isAvailable               false when the source can't be reached
 *
 * To add a real source: a new file beside UsdaNutritionSource.js that follows this contract, one line in SOURCES in
 * NutritionDatabase.js, and its name in nutrition-config.js.
 */
export function check(source) {
  if (typeof source?.sourceName !== 'string' || !source.sourceName) throw new Error('A nutrition source needs a sourceName');
  for (const method of ['lookup', 'isAvailable']) {
    if (typeof source[method] !== 'function') throw new Error(`Nutrition source '${source.sourceName}' needs ${method}()`);
  }
  return source;
}
