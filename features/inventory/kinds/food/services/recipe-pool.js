/* Helper, not on class diagram · which food in the kitchen a recipe's ingredient draws on (the prototype's poolFor): ranking, the recipe page and cooking all ask here, so they always agree */
import { today as todayISO } from '../../../../../core/util/dates.js';
import { MEAL_PREP } from './food-text.js';

/**
 * poolFor(store, { itemId, familyId }, today) → List<FoodBatch>, soonest to expire first
 * The item's own food that hasn't expired. If there is none, the rest of its family as a stand-in. Never meal prep.
 */
export function poolFor(store, { itemId, familyId }, today = todayISO()) {
  if (!familyId || store.catalogue.findFamily(familyId)?.foodType === MEAL_PREP) return [];
  const usable = store.getBatchesByFamily(familyId).filter((batch) => !batch.isExpired(today));
  const own = usable.filter((batch) => batch.itemId === itemId);
  return own.length ? own : usable;
}
