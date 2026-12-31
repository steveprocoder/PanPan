/* MacroGoal «M» · diagram V2 · feature: macros · status: built */
import { Model } from '../../../core/base/Model.js';
import { MacroGoalSchema } from '../schema/macro-goal.schema.js';
import { MacroValues } from './MacroValues.js';

/**
 * Fields: MacroGoalSchema in ../schema/macro-goal.schema.js (a new field is one line there). The lowest and highest goals are there too.
 */
export class MacroGoal extends Model {
  static schema = MacroGoalSchema;
  static collection = 'macroGoals';

  /** +getTargets() MacroValues */
  getTargets() {
    return new MacroValues({
      energyKcal: this.dailyEnergyKcal, proteinGrams: this.dailyProteinGrams,
      carbohydrateGrams: this.dailyCarbohydrateGrams, fatGrams: this.dailyFatGrams,
    });
  }

  /** +validate() List<String> · every goal is set, and between the lowest and the highest its schema gives */
  validate() {
    return super.validate();
  }
}
