/* Helper, not on class diagram · how macros and logged amounts are rounded and read on screen, ported from the prototype: mRound, fmtMacro, plural, logAmt and addedText */
import { amtText, fmtAmt, halves } from '../../../shared/catalogue/services/food-text.js';
import { MacroValues } from '../models/MacroValues.js';

/** Whole kcal; every other macro to a tenth of a gram */
export function roundMacros(values) {
  return new MacroValues(Object.fromEntries(Object.entries(new MacroValues(values).toJSON())
    .map(([name, value]) => [name, name === 'energyKcal' ? Math.round(value ?? 0) : Math.round((value ?? 0) * 10) / 10])));
}

/** '761 kcal · P 69 g · C 90 g · F 13 g' */
export function macroLine({ energyKcal, proteinGrams, carbohydrateGrams, fatGrams }) {
  return `${Math.round(energyKcal)} kcal · P ${Math.round(proteinGrams)} g · C ${Math.round(carbohydrateGrams)} g · F ${Math.round(fatGrams)} g`;
}

/** Said when a value of a meal or a day isn't known */
export const INCOMPLETE = 'Some values are missing, so the real total is higher.';

/** A MacroEstimate in words: { line, note }. line is null when nothing is known; note says what is missing, and is null when nothing is */
export function estimateText(estimate) {
  const known = estimate.getKnownValues();
  if (estimate.isComplete()) return { line: macroLine(known), note: null };
  return Object.values(known.toJSON()).some((value) => value > 0) ? { line: macroLine(known), note: INCOMPLETE } : { line: null, note: 'PanPan doesn’t know its macros' };
}

/** bowl → bowls, sandwich → sandwiches */
const plural = (word, n) => (n > 1 ? word + (/(s|x|ch|sh)$/.test(word) ? 'es' : 's') : word);

/** '1 portion', '1½ portions' */
export const portionsText = (n) => `${halves(n)} ${plural('portion', n)}`;

/**
 * How a logged amount reads, from what one portion is (MealLogEntry.portionUnit) and how many were eaten (portionAmount):
 *   '120 g', '1 unit'   a weighed or counted food: '180 g', '×1½'
 *   'bowl'              one word is a thing you count: '1½ bowls'
 *   '2 eggs'            anything else is said as it is: '2 eggs', '1½ × 2 eggs'
 */
export function loggedAmount(portionUnit, portions) {
  const [, size, measure] = /^([\d.]+) (g|ml|unit|portion)$/.exec(portionUnit) ?? [];
  if (measure === 'portion') return amtText('unit', size * portions, true);
  if (measure) return fmtAmt(measure, size * portions);
  if (!/^\d/.test(portionUnit)) return `${halves(portions)} ${plural(portionUnit, portions)}`;
  return portions === 1 ? portionUnit : `${halves(portions)} × ${portionUnit}`;
}

/** 'Added banana to your calories for today'; daysAgo is the day it was added to */
export function addedText(name, daysAgo) {
  const where = daysAgo === 0 ? 'your calories for today' : daysAgo === 1 ? 'yesterday’s calories' : 'that day’s calories';
  return `Added ${name.toLowerCase()} to ${where}`;
}
