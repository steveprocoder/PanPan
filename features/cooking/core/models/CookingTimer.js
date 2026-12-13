/* CookingTimer «M» · diagram V2 · feature: cooking · status: stub */
import { Model } from '../../../../core/base/Model.js';
import { CookingTimerSchema } from '../schema/cooking-timer.schema.js';

/**
 * Fields: CookingTimerSchema in ../schema/cooking-timer.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> RecipeStep [0..* to 0..1] (association) times
 */
export class CookingTimer extends Model {
  static schema = CookingTimerSchema;
  static collection = 'cookingTimers';

  /** +start() void */
  start() {
    throw new Error('Not built yet: CookingTimer.start');
  }

  /** +pause() void */
  pause() {
    throw new Error('Not built yet: CookingTimer.pause');
  }

  /** +resume() void */
  resume() {
    throw new Error('Not built yet: CookingTimer.resume');
  }

  /** +cancel() void */
  cancel() {
    throw new Error('Not built yet: CookingTimer.cancel');
  }

  /** +hasFinished() bool */
  hasFinished() {
    throw new Error('Not built yet: CookingTimer.hasFinished');
  }
}
