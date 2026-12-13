/* RecipeStep «M» · diagram V2 · feature: recipes · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { RecipeStepSchema } from '../schema/recipe-step.schema.js';

/**
 * Fields: RecipeStepSchema in ../schema/recipe-step.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> RecipeIngredient [0..* to 0..*] (association) uses
 */
export class RecipeStep extends Model {
  static schema = RecipeStepSchema;
  static collection = 'recipeSteps';

  /** +getIngredients() List<RecipeIngredient> */
  getIngredients() {
    throw new Error('Not built yet: RecipeStep.getIngredients');
  }

  /** +hasTimer() bool */
  hasTimer() {
    throw new Error('Not built yet: RecipeStep.hasTimer');
  }

  /** +hasSourceTimestamp() bool */
  hasSourceTimestamp() {
    throw new Error('Not built yet: RecipeStep.hasSourceTimestamp');
  }

  /** +needsMeasuring() bool */
  needsMeasuring() {
    throw new Error('Not built yet: RecipeStep.needsMeasuring');
  }
}
