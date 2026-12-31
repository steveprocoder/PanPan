/* Helper, not on class diagram · tests for InventoryController.consumeForRecipe: scaled amounts, the own item before a stand-in, expired food, halves, shortfalls, one undoable change per batch, and running out reaching the shopping list */
import { InventoryController } from '../controllers/InventoryController.js';
import { changeWords } from '../../kinds/food/services/food-changes.js';
import { FoodBatch } from '../../kinds/food/models/FoodBatch.js';
import { ShoppingListController, start } from '../../../shopping/index.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../core/feature-registry.js';
import { on } from '../../../../core/event-bus.js';
import { addDays, today } from '../../../../core/util/dates.js';
import { deepEqual, equal } from '../../../../tools/assert.js';

const EVENTS = ['changed', 'food-eaten', 'ran-out'].map((name) => 'inventory:' + name);

/**
 * cook([[itemId, grams for 2 people], ...], servings), in the seeded kitchen. With foods, [[batchId, itemId, amount, days], ...] is all the food there is.
 */
async function inTheKitchen(test, foods = null) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  let saves = 0;
  const saveInventory = repository.saveInventory.bind(repository);
  const controller = new InventoryController({ repository });
  const load = () => repository.loadInventory();
  if (foods) {
    const store = await load();
    store.batches = foods.map(([batchId, itemId, amount, days]) => new FoodBatch({ batchId, itemId, amount, inventoryId: store.inventoryId, locationId: 'loc-f1', bestBeforeDate: addDays(today(), days) }));
    await saveInventory(store);
  }
  repository.saveInventory = (store) => { saves += 1; return saveInventory(store); };
  const { catalogue, transactions: { length: logged } } = await load();
  const events = [];
  const stops = EVENTS.map((name) => on(name, (payload) => events.push([name.replace('inventory:', ''), payload])));
  const cook = (items, servings = 2) => controller.consumeForRecipe({
    servings, recipe: { baseServings: 2 },
    getUsedIngredients: () => items.map(([itemId, grams]) => ({
      itemId, familyId: catalogue.findItem(itemId).familyId, getScaledGrams: (base, people) => (grams === null ? null : grams * people / base),
    })),
  });
  const amounts = async () => Object.fromEntries((await load()).batches.map((batch) => [batch.batchId, batch.amount]));
  const changes = async () => { const { transactions } = await load(); return transactions.slice(0, transactions.length - logged); };
  try {
    await test({ controller, repository, cook, amounts, changes, events, load, saves: () => saves });
  } finally {
    for (const stop of stops) stop();
  }
}

export async function whatWasCookedComesOutScaledToTheServings() {
  for (const [servings, left] of [[2, 800], [4, 600], [1, 900]]) {
    await inTheKitchen(async ({ cook, amounts }) => {
      equal(await cook([['item-pasta-penne', 200]], servings), true);
      equal((await amounts()).penne, left);
    }, [['penne', 'item-pasta-penne', 1000, 50]]);
  }
}

export async function aWholeRecipeIsOneChangeAndOneSave() {
  await inTheKitchen(async ({ cook, changes, events, saves }) => {
    await cook([['item-pasta-penne', 200], ['item-chicken-breast', 300], ['item-garlic', 25]]);
    equal(saves(), 1);
    deepEqual((await changes()).map((change) => [change.batchId, change.transactionType, change.amount, change.reversed]).sort(),
      [['batch-001', 'used', 2, false], ['batch-006', 'used', 200, false], ['batch-010', 'used', 0.5, false]]);
    deepEqual(events, [['changed', { reason: 'cooked' }]], 'never food-eaten: the meal is logged once, on Meal done');
  });
}

export async function theOwnItemGoesFirstSoonestToExpireThenNothingElse() {
  await inTheKitchen(async ({ cook, amounts }) => {
    await cook([['item-pasta-penne', 300]]);
    deepEqual(await amounts(), { late: 400, soon: 0, other: 500 });
  }, [['late', 'item-pasta-penne', 500, 90], ['soon', 'item-pasta-penne', 200, 5], ['other', 'item-pasta-spaghetti', 500, 2]]);
  await inTheKitchen(async ({ cook, amounts }) => {
    await cook([['item-pasta-penne', 300]]);
    deepEqual(await amounts(), { own: 0, other: 500 }, 'the page counted the own item only, so only that is taken');
  }, [['own', 'item-pasta-penne', 100, 5], ['other', 'item-pasta-spaghetti', 500, 2]]);
}

export async function aStandInIsTakenWhenThereIsNoneOfItsOwn() {
  await inTheKitchen(async ({ cook, amounts }) => {
    await cook([['item-pasta-penne', 300]]);
    deepEqual(await amounts(), { spaghetti: 200 });
  }, [['spaghetti', 'item-pasta-spaghetti', 500, 2]]);
}

export async function expiredFoodIsLeftAlone() {
  await inTheKitchen(async ({ cook, amounts, events }) => {
    equal(await cook([['item-pasta-penne', 300]]), false);
    deepEqual([await amounts(), events], [{ old: 500 }, []]);
  }, [['old', 'item-pasta-penne', 500, -1]]);
}

export async function countedFoodGoesInHalves() {
  await inTheKitchen(async ({ cook, amounts }) => {
    await cook([['item-chicken-breast', 160]]);
    equal((await amounts()).breast, 2.5, '160 g is a bit over one, so one and a half');
  }, [['breast', 'item-chicken-breast', 4, 3]]);
}

export async function whatIsntThereIsSkipped() {
  await inTheKitchen(async ({ cook, amounts }) => {
    equal(await cook([['item-honey', 30], ['item-pasta-penne', 900], ['item-garlic', null]]), true);
    deepEqual(await amounts(), { penne: 0 });
  }, [['penne', 'item-pasta-penne', 500, 50]]);
}

export async function eachBatchCanBeUndoneByItself() {
  await inTheKitchen(async ({ controller, cook, amounts, changes }) => {
    const before = await amounts();
    await cook([['item-pasta-penne', 300], ['item-pasta-penne', 50], ['item-garlic', 25]]);
    deepEqual(await amounts(), { a: 0, b: 250, garlic: 1.5 });
    const all = await changes();
    equal(all.length, 3, 'one per batch, also when two ingredients use it');
    for (const { transactionId } of all) equal(await controller.undo(transactionId), true);
    deepEqual(await amounts(), before);
  }, [['a', 'item-pasta-penne', 100, 5], ['b', 'item-pasta-penne', 500, 50], ['garlic', 'item-garlic', 2, 9]]);
}

export async function foodThatRunsOutGoesOnTheShoppingListUntilItIsUndone() {
  await inTheKitchen(async ({ controller, repository, cook, changes, events }) => {
    const stop = start({ repository });
    const names = async () => (await new ShoppingListController({ repository }).loadList()).entries.map((entry) => entry.item.familyId);
    try {
      await cook([['item-pasta-penne', 300], ['item-garlic', 25]]);
      const [last] = (await changes()).filter((change) => change.batchId !== 'garlic').slice(0, 1);
      deepEqual(events[0], ['ran-out', { familyId: 'fam-pasta', transactionId: last.transactionId }], 'once, with the last change of that food');
      equal(events.filter(([name]) => name === 'ran-out').length, 1);
      equal((await names()).includes('fam-pasta'), true);
      await controller.undo(last.transactionId);
      equal((await names()).includes('fam-pasta'), false);
    } finally {
      stop();
    }
  }, [['a', 'item-pasta-penne', 100, 5], ['b', 'item-pasta-penne', 200, 50], ['garlic', 'item-garlic', 2, 9]]);
}

export async function theHistorySaysUsedOrUsedUp() {
  await inTheKitchen(async ({ cook, changes, load }) => {
    await cook([['item-pasta-penne', 300], ['item-garlic', 25]]);
    const store = await load();
    const words = (await changes()).map((change) => changeWords(change, { store })).map(({ text, sub }) => [text, sub]).sort();
    deepEqual(words, [['Used garlic', '×½'], ['Used up pasta (penne)', '300 g']]);
  }, [['penne', 'item-pasta-penne', 300, 5], ['garlic', 'item-garlic', 2, 9]]);
}
