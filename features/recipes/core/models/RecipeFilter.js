/* RecipeFilter «M» · diagram V2 · feature: recipes · status: built */
import { Model } from '../../../../core/base/Model.js';
import { RecipeFilterSchema } from '../schema/recipe-filter.schema.js';

/**
 * Fields: RecipeFilterSchema in ../schema/recipe-filter.schema.js (a new field is one line there).
 *
 * Screen state, never saved. maxPreparationMinutes is compared with the recipe's whole time, as the prototype's "≤ 30 min" is.
 * mealType and dietaryPreferences filter nothing yet: Recipe has no meal type or diet on V4 (a change for the team to agree).
 */
export class RecipeFilter extends Model {
  static schema = RecipeFilterSchema;
  static collection = 'recipeFilters';

  /** +matches(Recipe recipe) bool · its time is within the limit, if there is one */
  matches(recipe) {
    return !this.maxPreparationMinutes || recipe.preparationMinutes + recipe.cookingMinutes <= this.maxPreparationMinutes;
  }

  /** +clear() void · "Clear filters": the food picked to cook stays picked, as in the prototype */
  clear() {
    this.mealType = null;
    this.maxPreparationMinutes = null;
    this.dietaryPreferences = [];
  }
}
