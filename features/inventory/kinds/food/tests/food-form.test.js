/* Helper, not on class diagram · tests for food-form.js: searching, picking, the steppers and the Opened switch */
import { nextAmount } from '../services/amount-steps.js';
import { autoPlace, foodForm } from '../services/food-form.js';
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

export function amountsGoUpAndDownInSensibleSteps() {
  const walk = (amount, by, taps, measure = 'g') => Array.from({ length: taps }, () => { amount = nextAmount(amount, by, measure); return amount; });
  deepEqual(walk(3, 1, 9), [4, 5, 6, 7, 8, 9, 10, 15, 20], 'a spice');
  deepEqual(walk(2.6, -1, 4), [2, 1, 0, 0]);
  deepEqual([nextAmount(2.6, 1, 'g'), nextAmount(12.5, 1, 'g'), nextAmount(12.5, -1, 'g')], [3, 15, 10]);
  deepEqual([walk(240, 1, 2), walk(275, -1, 3), walk(1000, 1, 1), walk(1050, -1, 2)], [[250, 275], [250, 240, 230], [1050], [1000, 975]]);
  deepEqual(walk(1, -1, 3, 'unit'), [0.5, 0, 0]);
  for (let amount = 3, up = []; amount < 2000; amount = nextAmount(amount, 1, 'g')) {
    if (up.length) equal(nextAmount(amount, -1, 'g'), up.at(-1), `− undoes + at ${amount}`);
    up.push(amount);
  }
}

export async function smallAmountsOfASpiceCanBeSet() {
  const form = foodForm({ side: 'cupboard', ...(await parts()) });
  form.pick('item-paprika');
  equal(form.state().amount, '45 g');
  for (let i = 0; i < 14; i++) form.less();
  equal(form.state().amount, '3 g');
  form.more();
  equal(form.state().amount, '4 g');
}

export async function foodAtNothingIsUsedUpButCanNotBeAdded() {
  const all = await parts();
  const fresh = foodForm({ side: 'cupboard', ...all });
  equal(fresh.state().canSave, false, 'no food picked');
  fresh.pick('item-paprika');
  equal(fresh.state().canSave, true);
  const edited = foodForm({ batch: all.store.batches.find((batch) => batch.itemId === 'item-rice-basmati'), ...all });
  for (const form of [fresh, edited]) while (form.state().canLess) form.less();
  deepEqual([fresh, edited].map((form) => [form.values().amount, form.state().canSave, form.state().saveText]), [[0, false, 'Add'], [0, true, 'Used up']]);
}

export async function theSteppersStopAtTheirLimits() {
  const form = foodForm({ side: 'fridge', ...(await parts()) });
  form.pick('item-chicken-breast');
  for (let i = 0; i < 9; i++) form.less();
  deepEqual([form.values().amount, form.state().canLess], [0, false]);
  form.more();
  equal(form.values().amount, 0.5);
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

export async function eachPackOfAFoodCanBeOpened() {
  const all = await parts();
  const [batch] = all.store.batches.filter((other) => other.itemId === 'item-milk');
  const other = Object.assign(Object.create(Object.getPrototypeOf(batch)), batch, { batchId: 'other', amount: 500, bestBeforeDate: addDays(today(), 1) });
  const opened = [];
  const form = foodForm({ ...all, batch, packs: [other, batch], openPack: (id) => opened.push(id) });
  deepEqual(form.state().packs.map(({ batchId, isThis }) => [batchId, isThis]), [['other', false], [batch.batchId, true]]);
  equal(form.state().packs[0].label, 'Tomorrow · 500 ml');
  form.openPack('other');
  deepEqual([opened, form.state().changed], [['other'], false]);
  form.more();
  equal(form.state().changed, true, 'save this one first');
  deepEqual(foodForm({ ...all, batch, packs: [batch] }).state().packs, [], 'one pack: nothing to choose');
}
