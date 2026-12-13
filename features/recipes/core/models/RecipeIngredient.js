/* RecipeIngredient «M» · diagram V2 · feature: recipes · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { RecipeIngredientSchema } from '../schema/recipe-ingredient.schema.js';

/**
 * Fields: RecipeIngredientSchema in ../schema/recipe-ingredient.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodFamily [0..* to 0..1] (association) matched family
 *   ───> FoodItem [0..* to 0..1] (association) chosen item
 */
export class RecipeIngredient extends Model {
  static schema = RecipeIngredientSchema;
  static collection = 'recipeIngredients';

  /** +getScaledGrams(int baseServings, int servings) float */
  getScaledGrams(baseServings, servings) {
    throw new Error('Not built yet: RecipeIngredient.getScaledGrams');
  }

  /** +setQuantity(float quantity, String unit) void */
  setQuantity(quantity, unit) {
    throw new Error('Not built yet: RecipeIngredient.setQuantity');
  }

  /** +selectSubstitute(FoodItem item) void */
  selectSubstitute(item) {
    throw new Error('Not built yet: RecipeIngredient.selectSubstitute');
  }

  /** +needsReview() bool */
  needsReview() {
    throw new Error('Not built yet: RecipeIngredient.needsReview');
  }
}
