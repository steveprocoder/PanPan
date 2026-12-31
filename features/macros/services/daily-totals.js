/* Helper, not on class diagram · what some log entries add up to: the one sum NutritionLog and NutritionService share */
import { toISODate } from '../../../core/util/dates.js';
import { DailyMacroSummary } from '../models/DailyMacroSummary.js';
import { MacroValues } from '../models/MacroValues.js';
import { roundMacros } from './macro-text.js';

/** The day an entry was eaten: 'YYYY-MM-DD'. eatenAt is in the phone's own time (localTime), so a dinner stays on its day in another time zone */
export const dayOf = (entry) => entry.eatenAt.slice(0, 10);

/** A Date as eatenAt holds it: '2026-03-02T08:10:00' */
export const localTime = (date) => `${toISODate(date)}T${[date.getHours(), date.getMinutes(), date.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':')}`;

/** Each entry counts as it is shown (whole kcal), so the total is what the rows add up to */
export function summaryOf(summaryDate, entries) {
  const none = roundMacros({});
  return new DailyMacroSummary({
    summaryDate,
    mealCount: entries.length,
    incompleteEntryCount: entries.filter((entry) => entry.estimateStatus === 'incomplete').length,
    totals: entries.reduce((sum, entry) => sum.add(roundMacros(entry.getMacroSnapshot())), new MacroValues(none)).toJSON(),
  });
}
