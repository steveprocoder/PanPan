/* Helper, not on class diagram · one portion of a food and what it holds (the prototype's macroOf and macroG): 1 unit, or 100 g or ml, unless the person set another portion */
import { MacroEstimate } from '../models/MacroEstimate.js';
import { MacroValues } from '../models/MacroValues.js';
import { roundMacros } from './macro-text.js';
import { ownNutrition } from './own-nutrition.js';

/** The food database's portion, in the item's own measure */
export const usualPortion = (item) => (item.measure === 'unit' ? 1 : 100);

/** A portion in the item's own measure: the person's own if they set one */
export const portionOf = (item) => ownNutrition.get(item.itemId)?.portion ?? usualPortion(item);

/**
 * What one portion holds, rounded as it is shown: whole kcal, and tenths of a gram. Amounts are worked out from this, as in the prototype,
 * so three portions are always three times the number on the tag.
 */
export function portionMacros(item, nutrition, portion = portionOf(item)) {
  const estimate = nutrition.forFood(item, item.toGrams(portion));
  return estimate.isComplete() ? complete(roundMacros(estimate.getKnownValues())) : estimate;
}

/** What some grams of a food hold. Incomplete, never just zero, when the food's values or the grams are unknown */
export function macrosOfGrams(item, grams, nutrition) {
  if (!item || typeof grams !== 'number' || !Number.isFinite(grams)) return nutrition.forFood(item, grams);
  const one = portionMacros(item, nutrition);
  return one.isComplete() ? complete(one.getKnownValues().scale(grams / item.toGrams(portionOf(item)))) : one;
}

/** A complete estimate of these values */
export const complete = (values) => new MacroEstimate({ status: 'complete', missingInputs: [], knownValues: new MacroValues(values).toJSON() });
