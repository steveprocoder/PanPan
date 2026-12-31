/* Helper, not on class diagram · tests for keeping the rest of a cooked meal: the tubs, their food and macros after loading again, cooking it twice, undo, and a save that fails */
import { MacroController, NutritionService } from '../../../macros/index.js';
import { foodCardData, keepMealPrep } from '../../../inventory/index.js';
import { addDays, today } from '../../../../core/util/dates.js';
import { cookingKit } from './cooking-kit.js';
import { deepEqual, equal, rejects } from '../../../../tools/assert.js';

const cooked = (recipe, sessionId, servings = 4) => ({ sessionId, recipe, servings });
const tubsOf = (store, name) => store.getActiveBatches().filter((batch) => store.catalogue.findFamily(store.catalogue.findItem(batch.itemId).familyId).familyName === name);

export async function theRestGoesInTubs() {
  const { repository, recipe, done } = await cookingKit();
  const meal = await recipe();
  equal(await keepMealPrep(cooked(meal, 'cook-a'), 2.5, 'freezer', { repository }), 3);
  const store = await repository.loadInventory();
  const tubs = tubsOf(store, meal.title);
  deepEqual(tubs.map((batch) => [batch.amount, batch.locationId, batch.bestBeforeDate, batch.entrySource]),
    [1, 1, 0.5].map((amount) => [amount, 'loc-freezer', addDays(today(), 30), 'cooked']));
  const item = store.catalogue.findItem(tubs[0].itemId);
  const family = store.catalogue.findFamily(item.familyId);
  deepEqual([family.foodType, family.iconName, item.itemName], ['Meal prep', 'tub', 'portion']);
  const card = foodCardData({ family, batches: tubs, catalogue: store.catalogue, nutrition: new NutritionService() });
  equal(card.portion, '1 portion, 691 kcal', 'the same as Meal done says a portion is');
  equal(store.catalogue.search(meal.title).some((found) => found.itemId === item.itemId), false, 'nobody buys it');
  done();
}

export async function inTheFridgeItKeepsThreeDays() {
  const { repository, recipe, done } = await cookingKit();
  const meal = await recipe();
  equal(await keepMealPrep(cooked(meal, 'cook-a'), 1, 'fridge', { repository }), 1);
  const [tub] = tubsOf(await repository.loadInventory(), meal.title);
  deepEqual([tub.locationId, tub.bestBeforeDate], ['loc-f3', addDays(today(), 3)]);
  done();
}

export async function cookedTwiceItIsOneFamilyAndEachTubKeepsItsMacros() {
  const { repository, recipe, done } = await cookingKit();
  const meal = await recipe();
  await keepMealPrep(cooked(meal, 'cook-a'), 1, 'fridge', { repository });
  for (const ingredient of meal.ingredients) ingredient.baseGrams *= 2;
  await keepMealPrep(cooked(meal, 'cook-b'), 1, 'fridge', { repository });
  await keepMealPrep(cooked(meal, 'cook-b'), 1, 'fridge', { repository });
  const store = await repository.loadInventory();
  const tubs = tubsOf(store, meal.title);
  equal(tubs.length, 2, 'the same meal saved again makes no more tubs');
  const items = tubs.map((batch) => store.catalogue.findItem(batch.itemId));
  equal(items[0].familyId, items[1].familyId);
  const [first, second] = items.map((item) => new NutritionService().forFood(item, item.gramsPerUnit).getKnownValues().energyKcal);
  equal(Math.round(second / first), 2);
  done();
}

export async function ourOwnMealPrepFamilyIsUsedAgain() {
  const { repository, recipe, done } = await cookingKit();
  const meal = await recipe();
  meal.title = 'Chicken stir-fry';
  await keepMealPrep(cooked(meal, 'cook-a'), 1, 'freezer', { repository });
  deepEqual([(await repository.source.list('mealPrepFamilies')).length, tubsOf(await repository.loadInventory(), 'Chicken stir-fry').length], [0, 3]);
  done();
}

export async function aMealWithAnUnknownAmountIsNeverShownAsComplete() {
  const { repository, recipe, done } = await cookingKit();
  const meal = await recipe();
  Object.assign(meal.ingredients[0], { gramsKnown: false, baseGrams: null });
  await keepMealPrep(cooked(meal, 'cook-a'), 1, 'fridge', { repository });
  const { catalogue } = await repository.loadInventory();
  const item = catalogue.findItem('item-prep-cook-a');
  const estimate = new NutritionService().forFood(item, item.gramsPerUnit);
  deepEqual([estimate.isComplete(), estimate.getKnownValues().energyKcal > 0], [false, true]);
  done();
}

export async function aTubCanBeUndoneAndEaten() {
  const { repository, inventory, recipe, done } = await cookingKit();
  const meal = await recipe();
  await keepMealPrep(cooked(meal, 'cook-a'), 2, 'fridge', { repository });
  equal(await inventory.undo('txn-cook-a-1'), true);
  equal(tubsOf(await repository.loadInventory(), meal.title).length, 1);
  equal(await inventory.eatPortion('batch-cook-a-2'), true);
  equal(tubsOf(await repository.loadInventory(), meal.title).length, 0);
  const macros = new MacroController({ repository });
  const entry = await macros.logFood('item-prep-cook-a', 400);
  equal(entry.description, meal.title);
  done();
}

export async function aSaveThatFailsThrows() {
  const { repository, recipe, done } = await cookingKit();
  const meal = await recipe();
  const { save } = repository.source;
  repository.source.save = async () => { throw new Error('offline'); };
  await rejects(() => keepMealPrep(cooked(meal, 'cook-a'), 2, 'fridge', { repository }), 'offline');
  repository.source.save = save;
  equal(await keepMealPrep(cooked(meal, 'cook-a'), 2, 'fridge', { repository }), 2);
  done();
}
