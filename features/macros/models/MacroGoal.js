/* MacroGoal «M» · diagram V2 · feature: macros · status: stub */
import { Model } from '../../../core/base/Model.js';
import { MacroGoalSchema } from '../schema/macro-goal.schema.js';

/**
 * Fields: MacroGoalSchema in ../schema/macro-goal.schema.js (a new field is one line there).
 */
export class MacroGoal extends Model {
  static schema = MacroGoalSchema;
  static collection = 'macroGoals';

  /** +getTargets() MacroValues */
  getTargets() {
    throw new Error('Not built yet: MacroGoal.getTargets');
  }

  /** +validate() List<String> */
  validate() {
    throw new Error('Not built yet: MacroGoal.validate');
  }
}
