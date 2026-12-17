/* IngredientAvailability «M» · diagram V2 · feature: recipes · status: built */
import { Model } from '../../../../core/base/Model.js';
import { IngredientAvailabilitySchema } from '../schema/ingredient-availability.schema.js';

/**
 * Note on diagram: Status is HAVE, PARTIAL, MISSING or UNVERIFIED. Only confirmed shortfalls are offered for shopping.
 * Fields: IngredientAvailabilitySchema in ../schema/ingredient-availability.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> RecipeIngredient [0..* to 1] (association) checks
 *
 * Made by RecipeRankingService each time and never saved. Held in memory beside the fields:
 *   ingredient   the RecipeIngredient it checks
 *   pool         the FoodBatches it would use, soonest to expire first ([] when there is none)
 *   substitute   the FoodItem used instead of the recipe's own (the prototype's stand-in), or null
 */
export class IngredientAvailability extends Model {
  static schema = IngredientAvailabilitySchema;
  static collection = 'ingredientAvailabilities';

  ingredient = null;
  pool = [];
  substitute = null;

  /** +isConfirmedShortfall() bool · we know there isn't enough */
  isConfirmedShortfall() {
    return this.status === 'PARTIAL' || this.status === 'MISSING';
  }

  /** +needsReview() bool · we can't say, because the recipe's grams are not known */
  needsReview() {
    return this.status === 'UNVERIFIED';
  }
}
