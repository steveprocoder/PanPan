/* RecipeMatch «M» · diagram V2 · feature: recipes · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { RecipeMatchSchema } from '../schema/recipe-match.schema.js';

/**
 * Fields: RecipeMatchSchema in ../schema/recipe-match.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> Recipe [0..* to 1] (association) evaluates
 *   ◆── IngredientAvailability [1 to 0..*] (composition) reports
 */
export class RecipeMatch extends Model {
  static schema = RecipeMatchSchema;
  static collection = 'recipeMatches';

  /** +isFullyAvailable() bool */
  isFullyAvailable() {
    throw new Error('Not built yet: RecipeMatch.isFullyAvailable');
  }

  /** +getAvailableIngredients() List<IngredientAvailability> */
  getAvailableIngredients() {
    throw new Error('Not built yet: RecipeMatch.getAvailableIngredients');
  }

  /** +getShortfalls() List<IngredientAvailability> */
  getShortfalls() {
    throw new Error('Not built yet: RecipeMatch.getShortfalls');
  }

  /** +getUnverifiedIngredients() List<IngredientAvailability> */
  getUnverifiedIngredients() {
    throw new Error('Not built yet: RecipeMatch.getUnverifiedIngredients');
  }

  /** +getSubstitutions() List<FoodItem> */
  getSubstitutions() {
    throw new Error('Not built yet: RecipeMatch.getSubstitutions');
  }
}
