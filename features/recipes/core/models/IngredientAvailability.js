/* IngredientAvailability «M» · diagram V2 · feature: recipes · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { IngredientAvailabilitySchema } from '../schema/ingredient-availability.schema.js';

/**
 * Note on diagram: Status is HAVE, PARTIAL, MISSING or UNVERIFIED. Only confirmed shortfalls are offered for shopping.
 * Fields: IngredientAvailabilitySchema in ../schema/ingredient-availability.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> RecipeIngredient [0..* to 1] (association) checks
 */
export class IngredientAvailability extends Model {
  static schema = IngredientAvailabilitySchema;
  static collection = 'ingredientAvailabilities';

  /** +isConfirmedShortfall() bool */
  isConfirmedShortfall() {
    throw new Error('Not built yet: IngredientAvailability.isConfirmedShortfall');
  }

  /** +needsReview() bool */
  needsReview() {
    throw new Error('Not built yet: IngredientAvailability.needsReview');
  }
}
