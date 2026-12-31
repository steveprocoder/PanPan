/* Helper, not on class diagram · tests for ShoppingListController.addMissingIngredients: shortfalls only, shop packs, no second entry, a draft becoming the active list, and the count */
import { ShoppingListController } from '../controllers/ShoppingListController.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { on } from '../../../core/event-bus.js';
import { collections } from '../../../core/feature-registry.js';
import { deepEqual, equal } from '../../../tools/assert.js';

/** A match that is short of [itemId, required grams, grams missing, stand-in's itemId] */
async function setup() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const controller = new ShoppingListController({ repository });
  const catalogue = await repository.loadCatalogue();
  const matchOf = (...shortfalls) => ({
    getShortfalls: () => shortfalls.map(([itemId, requiredGrams, shortfallGrams, standIn]) => ({
      ingredient: { item: catalogue.findItem(itemId) }, requiredGrams, shortfallGrams, substitute: standIn ? catalogue.findItem(standIn) : null,
    })),
  });
  const reasons = [];
  const add = async (...shortfalls) => {
    const stop = on('shopping:changed', ({ reason }) => reasons.push(reason));
    const added = await controller.addMissingIngredients(matchOf(...shortfalls));
    stop();
    return added;
  };
  const entries = async () => (await controller.loadList()).entries.map((entry) => [entry.displayName, entry.packCount, entry.entrySource]);
  return { controller, add, entries, reasons };
}

export async function missingFoodGoesOnTheListInShopPacks() {
  const { add, entries, reasons } = await setup();
  equal(await add(['item-chicken-breast', 600, 600], ['item-cheese-parmesan', 40, 10]), 2);
  deepEqual(await entries(), [['Honey', 1, 'ran-out'], ['Lemon', 1, 'ran-out'], ['Chicken (breast)', 2, 'recipe'], ['Cheese (parmesan)', 1, 'recipe']], '600 g is 4 pieces, so 2 packs of 2');
  deepEqual(reasons, ['recipe']);
}

export async function aStandInMeansBuyingAllOfIt() {
  const { add, entries } = await setup();
  await add(['item-cheese-parmesan', 200, 20, 'item-cheese-cheddar']);
  deepEqual((await entries()).at(-1), ['Cheese (parmesan)', 2, 'recipe'], '200 g, not the last 20');
}

export async function theDraftBecomesTheListWithItsPicks() {
  const { controller, add } = await setup();
  equal((await controller.loadList()).status, 'draft');
  await add(['item-chicken-breast', 300, 300]);
  const list = await controller.loadList();
  deepEqual([list.status, list.entries.length], ['active', 3]);
}

export async function foodAlreadyOnTheListIsNotAddedTwice() {
  const { controller, add, entries, reasons } = await setup();
  equal(await add(['item-honey', 30, 30]), 0, 'it was on the draft');
  equal((await controller.loadList()).status, 'active', 'and the draft is a list now');
  equal(await add(['item-honey', 30, 30]), 0);
  deepEqual(reasons, ['recipe'], 'the second time changes nothing');
  equal(await add(['item-honey', 700, 700], ['item-chicken-breast', 300, 300]), 1, 'only new foods count');
  deepEqual(await entries(), [['Honey', 3, 'ran-out'], ['Lemon', 1, 'ran-out'], ['Chicken (breast)', 1, 'recipe']], 'the packs go up to what the recipe needs');
}

export async function nothingMissingLeavesTheDraftAlone() {
  const { controller, add, reasons } = await setup();
  equal(await add(), 0);
  deepEqual([(await controller.loadList()).status, reasons], ['draft', []]);
}

export async function withNoAmountOnePackIsAdded() {
  const { add, entries } = await setup();
  await add(['item-honey', null, null]);
  deepEqual((await entries()).filter(([name]) => name.includes('Honey')).map(([, packs]) => packs), [1]);
}
