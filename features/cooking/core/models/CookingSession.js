/* CookingSession «M» · diagram V4 · feature: cooking · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { CookingSessionSchema } from '../schema/cooking-session.schema.js';

/**
 * Diagram: (changed in V4)
 * Fields: CookingSessionSchema in ../schema/cooking-session.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> Recipe [0..* to 1] (association) follows
 *   ◆── CookingTimer [1 to 0..*] (composition) owns
 *   ◇── ARSession [1 to 0..1] (aggregation) may use
 *   ◇── HeadsetConnection [0..* to 0..1] (aggregation) may use
 */
export class CookingSession extends Model {
  static schema = CookingSessionSchema;
  static collection = 'cookingSessions';

  /** +getCurrentStep() RecipeStep */
  getCurrentStep() {
    throw new Error('Not built yet: CookingSession.getCurrentStep');
  }

  /** +nextStep() bool */
  nextStep() {
    throw new Error('Not built yet: CookingSession.nextStep');
  }

  /** +previousStep() bool */
  previousStep() {
    throw new Error('Not built yet: CookingSession.previousStep');
  }

  /** +pause() void */
  pause() {
    throw new Error('Not built yet: CookingSession.pause');
  }

  /** +resume() void */
  resume() {
    throw new Error('Not built yet: CookingSession.resume');
  }

  /** +complete() void */
  complete() {
    throw new Error('Not built yet: CookingSession.complete');
  }

  /** +getUsedIngredients() List<RecipeIngredient> */
  getUsedIngredients() {
    throw new Error('Not built yet: CookingSession.getUsedIngredients');
  }
}
