/* RecipeMatch «M» · diagram V2 · feature: recipes · status: built */
import { Model } from '../../../../core/base/Model.js';
import { RecipeMatchSchema } from '../schema/recipe-match.schema.js';

/**
 * Fields: RecipeMatchSchema in ../schema/recipe-match.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> Recipe [0..* to 1] (association) evaluates
 *   ◆── IngredientAvailability [1 to 0..*] (composition) reports
 *
 * How well a recipe fits the kitchen for a number of people. Made by RecipeRankingService each time and never saved: recipe and
 * availabilities (one per ingredient, in the recipe's order) are held in memory. matchId is 'match-<recipeId>-<servings>'.
 */
export class RecipeMatch extends Model {
  static schema = RecipeMatchSchema;
  static collection = 'recipeMatches';

  recipe = null;
  availabilities = [];

  /** +isFullyAvailable() bool · there is enough of every ingredient */
  isFullyAvailable() {
    return this.availabilities.every((availability) => availability.status === 'HAVE');
  }

  /** +getAvailableIngredients() List<IngredientAvailability> */
  getAvailableIngredients() {
    return this.availabilities.filter((availability) => availability.status === 'HAVE');
  }

  /** +getShortfalls() List<IngredientAvailability> · confirmed ones only: what can go on the shopping list */
  getShortfalls() {
    return this.availabilities.filter((availability) => availability.isConfirmedShortfall());
  }

  /** +getUnverifiedIngredients() List<IngredientAvailability> */
  getUnverifiedIngredients() {
    return this.availabilities.filter((availability) => availability.needsReview());
  }

  /** +getSubstitutions() List<FoodItem> · the items used instead of the recipe's own */
  getSubstitutions() {
    return this.availabilities.map((availability) => availability.substitute).filter(Boolean);
  }
}
