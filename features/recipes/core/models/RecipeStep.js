/* RecipeStep «M» · diagram V2 · feature: recipes · status: built */
import { Model } from '../../../../core/base/Model.js';
import { RecipeStepSchema } from '../schema/recipe-step.schema.js';

/**
 * Fields: RecipeStepSchema in ../schema/recipe-step.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> RecipeIngredient [0..* to 0..*] (association) uses
 *
 * ingredients are those, held in memory (Recipe.getSteps() fills them in from ingredientIds).
 */
export class RecipeStep extends Model {
  static schema = RecipeStepSchema;
  static collection = 'recipeSteps';

  ingredients = [];

  /** +getIngredients() List<RecipeIngredient> */
  getIngredients() {
    return [...this.ingredients];
  }

  /** +hasTimer() bool · the step says how long something takes */
  hasTimer() {
    return this.timerSeconds > 0;
  }

  /** +hasSourceTimestamp() bool · it came from a video, and we know where in it (Phase 7) */
  hasSourceTimestamp() {
    return this.videoTimestampSeconds !== null;
  }

  /** +needsMeasuring() bool · it uses food weighed in g or measured in ml, not counted (the prototype's canMeasure) */
  needsMeasuring() {
    return this.ingredients.some((ingredient) => ['g', 'ml'].includes(ingredient.item?.measure));
  }
}
