/* DailyMacroSummary «M» · diagram V2 · feature: macros · status: built */
import { Model } from '../../../core/base/Model.js';
import { DailyMacroSummarySchema } from '../schema/daily-macro-summary.schema.js';
import { MacroValues } from './MacroValues.js';

/**
 * Fields: DailyMacroSummarySchema in ../schema/daily-macro-summary.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MacroValues [1 to 1] (composition) totals
 *   - - > MacroGoal (dependency) compares against
 *
 * Worked out when it is needed (NutritionLog.getDailySummary), never saved. totals holds the MacroValues as a plain object.
 */
export class DailyMacroSummary extends Model {
  static schema = DailyMacroSummarySchema;
  static collection = 'dailyMacroSummaries';

  /** +getTotals() MacroValues */
  getTotals() {
    return new MacroValues(this.totals ?? {});
  }

  /** +getRemaining(MacroGoal goal) MacroValues · what is left of the goal; below zero when it is over */
  getRemaining(goal) {
    return goal.getTargets().add(this.getTotals().scale(-1));
  }

  /** +hasIncompleteEntries() bool · something eaten has a value nobody knows, so the totals may be too low */
  hasIncompleteEntries() {
    return this.incompleteEntryCount > 0;
  }
}
