/* Helper, not on class diagram · makes the MealLogEntry for a food, a meal, or something typed or scanned (the prototype's logAdd). An entry holds all it needs, so nothing is looked up again later */
import { newId } from '../../../core/util/ids.js';
import { foodName, MEAL_PREP } from '../../../shared/catalogue/services/food-text.js';
import { MealLogEntry } from '../models/MealLogEntry.js';
import { localTime } from './daily-totals.js';
import { mealTypeAt } from './meal-type.js';
import { macrosOfGrams, portionOf } from './portions.js';

/** newEntry({ description, portionAmount, portionUnit, estimate, entrySource, at, ... }) → a MealLogEntry eaten at `at` (now). Any other field goes in as it is */
export function newEntry({ entryId = newId('meal'), estimate, at = new Date(), mealType, ...fields }) {
  return new MealLogEntry({
    ...fields, entryId, eatenAt: localTime(at), mealType: mealType ?? mealTypeAt(at),
    estimateStatus: estimate.isComplete() ? 'complete' : 'incomplete', macroSnapshot: estimate.getKnownValues().toJSON(),
  });
}

/** The entry for some grams of a food from the catalogue, counted in its portions: one egg, or 100 g of rice */
export function foodEntry(item, grams, { catalogue, nutrition, ...more }) {
  const family = catalogue.findFamily(item.familyId);
  const portion = portionOf(item);
  return newEntry({
    entrySource: 'food', ...more, itemId: item.itemId, description: foodName(item, family),
    portionAmount: grams / item.toGrams(portion), portionUnit: `${portion} ${family.foodType === MEAL_PREP ? 'portion' : item.measure}`,
    estimate: macrosOfGrams(item, grams, nutrition),
  });
}
