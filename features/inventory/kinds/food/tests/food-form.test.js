/* Helper, not on class diagram · tests for food-form.js: searching, picking, the steppers and the Opened switch */
import { amountStep, autoPlace, foodForm } from '../services/food-form.js';
import { ExpiryEstimationService } from '../services/ExpiryEstimationService.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { addDays, today } from '../../../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../../../tools/assert.js';

async function parts() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const store = await repository.loadInventory();
  return { store, catalogue: store.catalogue, locations: await repository.loadStorageLocations(), expiry: new ExpiryEstimationService() };
}

export async function searchGivesFourAtMostAndNoMealPrep() {
  const form = foodForm({ side: 'fridge', ...(await parts()) });
  equal(form.search('c').length, 4);
  equal(form.search('chiken')[0].itemId, 'item-chicken-breast', 'typos are forgiven');
  deepEqual(form.search('stir'), []);
  deepEqual(form.search('  '), []);
  deepEqual([form.state().chosen, form.state().title, form.state().saveText], [false, 'Add food', 'Add']);
}

export async function pickingFillsInAShopPackInItsUsualPlace() {
  const all = await parts();
  const fridge = foodForm({ side: 'fridge', ...all });
  fridge.pick('item-milk');
  const milk = all.catalogue.findItem('item-milk');
  deepEqual(fridge.values(), { itemId: 'item-milk', amount: milk.usualPackSize, bestBefore: addDays(today(), milk.shelfLifeDays), locationId: milk.defaultLocationId, opened: false });
  const cupboard = foodForm({ side: 'cupboard', ...all });
  cupboard.pick('item-milk');
  equal(cupboard.values().locationId, 'loc-shelf1', 'its usual place is in the fridge, so a place for its type');
  deepEqual([cupboard.state().canMove, cupboard.state().canMacros], [false, true], 'Move is for food you already have');
}

export function newFoodGoesWhereItsTypeBelongs() {
  deepEqual(['Frozen', 'Veg', 'Drink', 'Fish', 'Eggs', 'Grain'].map((type) => autoPlace(type, 'fridge')), ['loc-freezer', 'loc-drawer', 'loc-door', 'loc-f2', 'loc-f1', 'loc-f3']);
  deepEqual(['Fruit', 'Veg', 'Bakery', 'Sauce', 'Baking', 'Snack', 'Grain'].map((type) => autoPlace(type, 'cupboard')), ['loc-counter', 'loc-shelf3', 'loc-shelf2', 'loc-shelf4', 'loc-shelf5', 'loc-shelf6', 'loc-shelf1']);
}

export function theAmountStepsByHalvesOrATenthOfAPack() {
  deepEqual([{ measure: 'unit', usualPackSize: 6 }, { measure: 'g', usualPackSize: 500 }, { measure: 'g', usualPackSize: 50 }, { measure: 'ml', usualPackSize: 2000 }].map(amountStep), [0.5, 50, 10, 200]);
}

export async function theSteppersStopAtTheirLimits() {
  const form = foodForm({ side: 'fridge', ...(await parts()) });
  form.pick('item-chicken-breast');
  for (let i = 0; i < 9; i++) form.less();
  deepEqual([form.values().amount, form.state().canLess], [0.5, false]);
  form.more();
  equal(form.values().amount, 1);
  for (let i = 0; i < 30; i++) form.sooner();
  deepEqual([form.values().bestBefore, form.state().canSooner, form.state().when], [addDays(today(), -7), false, 'Expired']);
  form.later();
  equal(form.values().bestBefore, addDays(today(), -6));
}

export async function openingShortensTheDateAndClosingPutsItBack() {
  const all = await parts();
  const rice = all.store.batches.find((batch) => batch.itemId === 'item-rice-basmati');
  const form = foodForm({ batch: rice, ...all });
  deepEqual([form.state().title, form.state().canMove], ['Edit food', true]);
  form.toggleOpened();
  deepEqual([form.values().opened, form.values().bestBefore], [true, addDays(today(), 5)]);
  form.toggleOpened();
  deepEqual([form.values().opened, form.values().bestBefore], [false, rice.bestBeforeDate]);
  assert(!rice.opened, 'the batch itself is not touched');
}
