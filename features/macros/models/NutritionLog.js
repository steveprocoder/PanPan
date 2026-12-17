/* NutritionLog «M» · diagram V2 · feature: macros · status: stub */
import { Model } from '../../../core/base/Model.js';
import { NutritionLogSchema } from '../schema/nutrition-log.schema.js';

/**
 * Fields: NutritionLogSchema in ../schema/nutrition-log.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MealLogEntry [1 to 0..*] (composition) records
 *   - - > DailyMacroSummary (dependency) produces
 */
export class NutritionLog extends Model {
  static schema = NutritionLogSchema;
  static collection = 'nutritionLogs';

  /** +addEntry(MealLogEntry entry) void */
  addEntry(entry) {
    throw new Error('Not built yet: NutritionLog.addEntry');
  }

  /** +updateEntry(MealLogEntry entry) bool */
  updateEntry(entry) {
    throw new Error('Not built yet: NutritionLog.updateEntry');
  }

  /** +removeEntry(String entryId) bool */
  removeEntry(entryId) {
    throw new Error('Not built yet: NutritionLog.removeEntry');
  }

  /** +getEntriesForDate(Date date) List<MealLogEntry> */
  getEntriesForDate(date) {
    throw new Error('Not built yet: NutritionLog.getEntriesForDate');
  }

  /** +getDailySummary(Date date) DailyMacroSummary */
  getDailySummary(date) {
    throw new Error('Not built yet: NutritionLog.getDailySummary');
  }

  /** +getRangeSummaries(Date from, Date to) List<DailyMacroSummary> */
  getRangeSummaries(from, to) {
    throw new Error('Not built yet: NutritionLog.getRangeSummaries');
  }
}
