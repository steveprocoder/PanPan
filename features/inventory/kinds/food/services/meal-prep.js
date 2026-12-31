/* Helper, not on class diagram · keeps what is left of a cooked meal as tubs in the fridge or freezer (the prototype's saveMeal and prepFam). V4 has no operation for it (a change for the team to agree) */
import { repository as appRepository } from '../../../../../core/data/LocalRepository.js';
import { mealPrepFamily, saveMealPrepFood } from '../../../../../core/data/meal-prep-food.js';
import { emit } from '../../../../../core/event-bus.js';
import { addDays, today } from '../../../../../core/util/dates.js';
import { FoodFamily } from '../../../../../shared/catalogue/models/FoodFamily.js';
import { FoodItem } from '../../../../../shared/catalogue/models/FoodItem.js';
import { NutritionService, mealProfile } from '../../../../macros/index.js';
import { inTurn } from '../../../core/services/in-turn.js';
import { InventoryTransaction } from '../../../core/models/InventoryTransaction.js';
import { FoodBatch } from '../models/FoodBatch.js';
import { MEAL_PREP } from './food-text.js';

/** Where tubs can go, and how many days they keep there (the prototype's PREP_DAYS) */
const PLACES = { fridge: { locationId: 'loc-f3', days: 3 }, freezer: { locationId: 'loc-freezer', days: 30 } };
/** A portion weighs at least this much */
const LEAST_G = 50;

/**
 * keepMealPrep(session, portions, place) → how many tubs were made: one a portion, and one for a last half
 *   place   'fridge' (3 days) or 'freezer' (a month)
 * The tubs, their food and their history are one save: all of it or none. Their ids come from the session, so trying again can't double them.
 */
export function keepMealPrep(session, portions, place, { repository = appRepository, nutrition = new NutritionService() } = {}) {
  return inTurn(async () => {
    const { recipe, sessionId } = session;
    const { locationId, days } = PLACES[place];
    const [store, known] = await Promise.all([repository.loadInventory(), mealPrepFamily(repository, recipe.title, MEAL_PREP)]);
    if (!store || !(portions > 0)) return 0;

    const family = known ? null : new FoodFamily({ familyId: `fam-prep-${sessionId}`, familyName: recipe.title, foodType: MEAL_PREP, iconName: 'tub' });
    const grams = Math.max(LEAST_G, Math.round(recipe.getIngredients().reduce((sum, { gramsKnown, baseGrams }) => sum + (gramsKnown ? baseGrams : 0), 0) / (recipe.baseServings || 1)));
    const profile = mealProfile(`np-prep-${sessionId}`, nutrition.forRecipePortion(recipe, 1), grams);
    // An item for each time it is cooked: tubs already there keep the macros they were made with
    const item = new FoodItem({
      itemId: `item-prep-${sessionId}`, itemName: 'portion', measure: 'unit', gramsPerUnit: grams, usualPackSize: 1, shelfLifeDays: PLACES.fridge.days,
      defaultLocationId: PLACES.fridge.locationId, aliases: [], familyId: (known ?? family).familyId, profileId: profile.profileId,
    });

    const transactions = [];
    const occurredAt = new Date().toISOString();
    for (let left = portions; left > 0; left -= 1) {
      const id = `${sessionId}-${transactions.length + 1}`;
      const batch = new FoodBatch({
        batchId: `batch-${id}`, itemId: item.itemId, locationId, inventoryId: store.inventoryId, amount: Math.min(1, left),
        purchaseDate: today(), bestBeforeDate: addDays(today(), days), entrySource: 'cooked',
      });
      store.addBatch(batch);
      transactions.push(new InventoryTransaction({
        transactionId: `txn-${id}`, transactionType: 'add', amount: batch.amount, before: { itemId: item.itemId }, occurredAt,
        reversed: false, inventoryId: store.inventoryId, batchId: batch.batchId,
      }));
    }
    await Promise.all([saveMealPrepFood(repository, { family, item, profile }), repository.saveInventory(store), ...transactions.map((transaction) => repository.saveTransaction(transaction))]);
    emit('inventory:changed', { reason: 'add' });
    return transactions.length;
  });
}
