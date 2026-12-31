/* Helper, not on class diagram · what a tub of a cooked meal holds, as the NutritionProfile its food needs */
import { NUTRITION_FIELDS, NutritionProfile } from '../models/NutritionProfile.js';

/** dataSource of a meal with a food whose amount or macros nobody knows: its numbers count, but are never shown as the whole of it */
export const PARTLY_KNOWN = 'Your cooking, some foods not counted';

/** mealProfile(profileId, estimate, grams) → NutritionProfile · from the MacroEstimate of one portion that weighs that much */
export function mealProfile(profileId, estimate, grams) {
  const values = estimate.getKnownValues();
  return new NutritionProfile({
    profileId, dataSource: estimate.isComplete() ? 'Your cooking' : PARTLY_KNOWN,
    ...Object.fromEntries(Object.entries(NUTRITION_FIELDS).map(([name, field]) => [field, values[name] * 100 / grams])),
  });
}
