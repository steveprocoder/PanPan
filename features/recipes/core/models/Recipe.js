/* Recipe «M» · diagram V4 · feature: recipes · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { RecipeSchema } from '../schema/recipe.schema.js';

/**
 * Diagram: (changed in V4)
 * Note on diagram: Imported drafts may be incomplete. Confirm at least one ingredient and one ordered step before saving.
 * Fields: RecipeSchema in ../schema/recipe.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── RecipeIngredient [1 to 0..*] (composition) contains
 *   ◆── RecipeStep [1 to 0..*] (composition) contains
 *   ◇── CookwareItem [0..* to 0..*] (aggregation) needs
 */
export class Recipe extends Model {
  static schema = RecipeSchema;
  static collection = 'recipes';

  /** +getIngredients() List<RecipeIngredient> */
  getIngredients() {
    throw new Error('Not built yet: Recipe.getIngredients');
  }

  /** +getSteps() List<RecipeStep> */
  getSteps() {
    throw new Error('Not built yet: Recipe.getSteps');
  }

  /** +getCookware() List<CookwareItem> */
  getCookware() {
    throw new Error('Not built yet: Recipe.getCookware');
  }

  /** +setBaseServings(int servings) void */
  setBaseServings(servings) {
    throw new Error('Not built yet: Recipe.setBaseServings');
  }

  /** +setSaved(bool saved) void */
  setSaved(saved) {
    throw new Error('Not built yet: Recipe.setSaved');
  }
}
