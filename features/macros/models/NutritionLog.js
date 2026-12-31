/* NutritionLog «M» · diagram V2 · feature: macros · status: built */
import { Model } from '../../../core/base/Model.js';
import { NutritionLogSchema } from '../schema/nutrition-log.schema.js';
import { addDays } from '../../../core/util/dates.js';
import { dayOf, summaryOf } from '../services/daily-totals.js';

/**
 * Fields: NutritionLogSchema in ../schema/nutrition-log.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── MealLogEntry [1 to 0..*] (composition) records
 *   - - > DailyMacroSummary (dependency) produces
 *
 * The entries are held in memory; each record stores its logId (LocalRepository fills them in). A date is 'YYYY-MM-DD', in the phone's own time.
 */
export class NutritionLog extends Model {
  static schema = NutritionLogSchema;
  static collection = 'nutritionLogs';

  entries = [];

  /** +addEntry(MealLogEntry entry) void */
  addEntry(entry) {
    entry.logId = this.logId;
    this.entries.push(entry);
  }

  /** +updateEntry(MealLogEntry entry) bool · takes the place of the entry with the same id; false if there is none */
  updateEntry(entry) {
    const at = this.#indexOf(entry.entryId);
    if (at < 0) return false;
    entry.logId = this.logId;
    this.entries[at] = entry;
    return true;
  }

  /** +removeEntry(String entryId) bool · false if it isn't in the log */
  removeEntry(entryId) {
    const at = this.#indexOf(entryId);
    if (at < 0) return false;
    this.entries.splice(at, 1);
    return true;
  }

  /** +getEntriesForDate(Date date) List<MealLogEntry> · earliest first */
  getEntriesForDate(date) {
    return this.entries.filter((entry) => dayOf(entry) === date).sort((a, b) => Date.parse(a.eatenAt) - Date.parse(b.eatenAt));
  }

  /** +getDailySummary(Date date) DailyMacroSummary */
  getDailySummary(date) {
    return summaryOf(date, this.getEntriesForDate(date));
  }

  /** +getRangeSummaries(Date from, Date to) List<DailyMacroSummary> · one for each day, the first and the last included */
  getRangeSummaries(from, to) {
    const days = [];
    for (let day = from; day <= to; day = addDays(day, 1)) days.push(this.getDailySummary(day));
    return days;
  }

  #indexOf(entryId) {
    return this.entries.findIndex((entry) => entry.entryId === entryId);
  }
}
