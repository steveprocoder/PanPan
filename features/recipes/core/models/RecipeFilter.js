/* RecipeFilter «M» · diagram V2 · feature: recipes · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { RecipeFilterSchema } from '../schema/recipe-filter.schema.js';

/**
 * Fields: RecipeFilterSchema in ../schema/recipe-filter.schema.js (a new field is one line there).
 */
export class RecipeFilter extends Model {
  static schema = RecipeFilterSchema;
  static collection = 'recipeFilters';

  /** +matches(Recipe recipe) bool */
  matches(recipe) {
    throw new Error('Not built yet: RecipeFilter.matches');
  }

  /** +clear() void */
  clear() {
    throw new Error('Not built yet: RecipeFilter.clear');
  }
}
