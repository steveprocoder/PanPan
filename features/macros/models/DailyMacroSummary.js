/* DailyMacroSummary «M» · diagram V2 · feature: macros · status: stub */
import { Model } from '../../../core/base/Model.js';
import { DailyMacroSummarySchema } from '../schema/daily-macro-summary.schema.js';

/**
 * Fields: DailyMacroSummarySchema in ../schema/daily-macro-summary.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MacroValues [1 to 1] (composition) totals
 *   - - > MacroGoal (dependency) compares against
 */
export class DailyMacroSummary extends Model {
  static schema = DailyMacroSummarySchema;
  static collection = 'dailyMacroSummaries';

  /** +getTotals() MacroValues */
  getTotals() {
    throw new Error('Not built yet: DailyMacroSummary.getTotals');
  }

  /** +getRemaining(MacroGoal goal) MacroValues */
  getRemaining(goal) {
    throw new Error('Not built yet: DailyMacroSummary.getRemaining');
  }

  /** +hasIncompleteEntries() bool */
  hasIncompleteEntries() {
    throw new Error('Not built yet: DailyMacroSummary.hasIncompleteEntries');
  }
}
