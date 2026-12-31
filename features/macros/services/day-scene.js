/* Helper, not on class diagram · what My Macros says about a day and its week, as plain text and numbers (the prototype's mc) */
import { addDays, today } from '../../../core/util/dates.js';
import { timeText } from '../../../shared/catalogue/services/food-text.js';
import { addedText, loggedAmount, roundMacros } from './macro-text.js';

/** The day stepper goes this many days back */
export const MOST_DAYS_AGO = 6;
/** The day's bar: this high at the goal, and never lower or higher than these, in px */
const BAR = { goal: 44, lowest: 4, highest: 52 };

const named = (day, options) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', options);
/** 'today', 'yesterday' or 'Monday': what "Add to" says */
export const shortDayName = (daysAgo) => ['today', 'yesterday'][daysAgo] ?? named(addDays(today(), -daysAgo), { weekday: 'long' });
/** 'Today', 'Yesterday' or 'Monday 28 Dec' */
export const longDayName = (daysAgo) => ['Today', 'Yesterday'][daysAgo] ?? named(addDays(today(), -daysAgo), { weekday: 'long', day: 'numeric', month: 'short' });

/** How far a total is towards its goal, from 0 to 100 */
export const shareOf = (eaten, goal) => Math.min(100, Math.round(eaten / (goal || 1) * 100));

/** { kcal, goal, left, over, share, rows: [{ label, field, text, share }] } */
export function totalsScene(consumed, targets) {
  const kcal = Math.round(consumed.energyKcal);
  const goal = targets.energyKcal;
  const over = kcal > goal;
  return {
    kcal, goal, over, left: over ? `${kcal - goal} over` : `${goal - kcal} left`, share: shareOf(kcal, goal),
    rows: [['Protein', 'proteinGrams'], ['Carbs', 'carbohydrateGrams'], ['Fat', 'fatGrams']].map(([label, field]) => ({
      label, field, text: `${Math.round(consumed[field])} / ${targets[field]} g`, share: shareOf(consumed[field], targets[field]),
    })),
  };
}

/** { days: [{ daysAgo, letter, label, height, over }], average } from the DailyMacroSummary of each day, today last */
export function weekScene(summaries, goal) {
  const kcals = summaries.map((summary) => summary.getTotals().energyKcal);
  return {
    days: summaries.map(({ summaryDate }, i) => ({
      daysAgo: summaries.length - 1 - i, letter: named(summaryDate, { weekday: 'narrow' }), label: `${named(summaryDate, { weekday: 'long' })}, ${Math.round(kcals[i])} kcal`,
      height: Math.max(BAR.lowest, Math.min(BAR.highest, Math.round(kcals[i] / goal * BAR.goal))), over: kcals[i] > goal,
    })),
    average: `Average ${Math.round(kcals.reduce((sum, kcal) => sum + kcal, 0) / summaries.length)} kcal a day`,
  };
}

/** What is said when an entry has just been logged: { text: 'Added banana to your calories for today', sub: '×1 · 107 kcal' } */
export function loggedWords(entry, daysAgo = 0) {
  const { amount, kcal } = entryRow(entry);
  return { text: addedText(entry.description, daysAgo), sub: `${amount} · ${kcal}` };
}

/** An entry's row in Eaten: { entryId, icon, name, amount, meta, kcal, time }. A dash when nothing is known about it, never 0 */
export function entryRow(entry, icon) {
  const { energyKcal, proteinGrams, carbohydrateGrams, fatGrams } = roundMacros(entry.getMacroSnapshot().toJSON()); // rounded as the day's total adds it up
  const unknown = entry.estimateStatus === 'incomplete' && !(energyKcal || proteinGrams || carbohydrateGrams || fatGrams);
  const say = (value) => (unknown ? '–' : Math.round(value));
  const amount = loggedAmount(entry.portionUnit, entry.portionAmount);
  return {
    entryId: entry.entryId, icon, name: entry.description, amount, time: timeText(entry.eatenAt), kcal: `${say(energyKcal)} kcal`,
    meta: `${amount} · P ${say(proteinGrams)} C ${say(carbohydrateGrams)} F ${say(fatGrams)}`,
  };
}
