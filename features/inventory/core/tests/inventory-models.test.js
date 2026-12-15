/* Helper, not on class diagram · tests for InventoryStore, StorageLocation and InventoryTransaction: soonest first, taking food in halves, what is usable, running low and expiring */
import { InventoryStore } from '../models/InventoryStore.js';
import { InventoryTransaction } from '../models/InventoryTransaction.js';
import { StorageLocation } from '../models/StorageLocation.js';
import { FoodBatch } from '../../kinds/food/models/FoodBatch.js';
import { FoodCatalogue } from '../../../../shared/catalogue/services/FoodCatalogue.js';
import { FoodFamily } from '../../../../shared/catalogue/models/FoodFamily.js';
import { FoodItem } from '../../../../shared/catalogue/models/FoodItem.js';
import { addDays, today } from '../../../../core/util/dates.js';
import { deepEqual, equal } from '../../../../tools/assert.js';

const family = (key, foodType, ...items) => {
  const out = new FoodFamily({ familyId: 'fam-' + key, familyName: key, iconName: 'milk', foodType });
  for (const item of items) out.addItem(new FoodItem(item));
  return out;
};
const catalogue = () => new FoodCatalogue([
  family('eggs', 'Eggs', { itemId: 'item-eggs', itemName: 'eggs', measure: 'unit', gramsPerUnit: 60 }),
  family('rice', 'Grain', { itemId: 'item-rice', itemName: 'rice', measure: 'g', gramsPerUnit: 1 }),
  family('stew', 'Meal prep', { itemId: 'item-stew', itemName: 'portion', measure: 'unit', gramsPerUnit: 100 }),
]);
const batch = (batchId, itemId, amount, days, locationId = 'loc-f1') => new FoodBatch({ batchId, itemId, amount, locationId, inventoryId: 'inv-1', bestBeforeDate: addDays(today(), days) });
function storeWith(...batches) {
  const store = new InventoryStore({ inventoryId: 'inv-1' });
  store.catalogue = catalogue();
  for (const b of batches) store.addBatch(b);
  return store;
}
const ids = (batches) => batches.map((b) => b.batchId);

export function batchesComeSoonestFirstAndSkipUsedUpOnes() {
  const store = storeWith(batch('late', 'item-eggs', 6, 9), batch('soon', 'item-eggs', 2, 1), batch('gone', 'item-eggs', 0, 0), batch('rice', 'item-rice', 500, 300, 'loc-shelf1'));
  deepEqual(ids(store.getActiveBatches()), ['late', 'soon', 'rice'], 'in the order they were added');
  deepEqual(ids(store.getBatchesByFamily('fam-eggs')), ['soon', 'late']);
  deepEqual(ids(store.getBatchesByLocation('loc-f1')), ['soon', 'late']);
  deepEqual(ids(store.getBatchesByLocation('loc-shelf1')), ['rice']);
}

export function addingTheSameBatchReplacesItAndRemovingTakesItOut() {
  const store = storeWith(batch('a', 'item-rice', 500, 9), batch('b', 'item-rice', 100, 9));
  store.addBatch(batch('a', 'item-rice', 200, 9));
  deepEqual(store.batches.map((b) => [b.batchId, b.amount]), [['a', 200], ['b', 100]]);
  equal(store.removeBatch('a'), true);
  equal(store.removeBatch('a'), false, 'already gone');
  deepEqual(ids(store.batches), ['b']);
}

export function consumeTakesUnitsInHalvesFromTheSoonestBatch() {
  const store = storeWith(batch('late', 'item-eggs', 6, 9), batch('soon', 'item-eggs', 1, 1));
  equal(store.consume('item-eggs', 80), true, '80 g is one and a third eggs: one, then a half');
  deepEqual(store.batches.map((b) => [b.batchId, b.amount]), [['late', 5.5], ['soon', 0]]);
}

export function consumeTakesWhatThereIsAndSaysItFellShort() {
  const store = storeWith(batch('a', 'item-rice', 300, 9));
  equal(store.consume('item-rice', 500), false);
  equal(store.batches[0].amount, 0, 'kept at 0 so undo can bring it back');
  equal(store.consume('item-nope', 10), false);
  equal(store.consume('item-rice', 0), false);
}

export function availableGramsLeaveOutExpiredFood() {
  const store = storeWith(batch('off', 'item-eggs', 4, -1), batch('today', 'item-eggs', 1, 0), batch('ok', 'item-eggs', 2, 5));
  equal(store.getAvailableGrams('fam-eggs'), 180, 'food is usable on its last day');
  equal(store.getAvailableGrams('fam-nope'), 0);
}

export function runningLowIsUsableFoodUnderTheLimit() {
  const low = storeWith(batch('eggs', 'item-eggs', 2, 5), batch('rice', 'item-rice', 500, 300), batch('tub', 'item-stew', 1, 2)).getRunningLow();
  deepEqual(low.map((f) => f.familyId), ['fam-eggs'], 'meal prep never counts');
  deepEqual(storeWith(batch('off', 'item-eggs', 2, -3)).getRunningLow(), [], 'only expired food left is not "low"');
}

export function expiringIncludesExpiredSoonestFirst() {
  const store = storeWith(batch('three', 'item-rice', 1, 3), batch('two', 'item-rice', 1, 2), batch('off', 'item-eggs', 1, -1));
  deepEqual(ids(store.getExpiring(2)), ['off', 'two']);
}

export function aPlaceIsRenamedWithin16Characters() {
  const shelf = new StorageLocation({ locationId: 'loc-shelf1', locationName: 'Dry food', locationType: 'cupboard' });
  shelf.rename('  Grandma’s secret biscuits ');
  equal(shelf.locationName.length, 16);
  shelf.rename('');
  equal(shelf.locationName, '');
  equal(shelf.getDisplayName(), 'Cupboard', 'a place with no name');
}

export function aTransactionIsReversedOnce() {
  const eaten = new InventoryTransaction({ transactionId: 'tx-1', batchId: 'a', inventoryId: 'inv-1', transactionType: 'plate', amount: 1 });
  equal(eaten.getDescription(), 'Ate');
  equal(eaten.reverse(), true);
  equal(eaten.reversed, true);
  equal(eaten.reverse(), false, 'already undone');
}

export function aTransactionKeepsTheBatchAsItWas() {
  const before = { batchId: 'a', itemId: 'item-eggs', amount: 3 };
  const row = new InventoryTransaction({ transactionId: 'tx-1', batchId: 'a', inventoryId: 'inv-1', transactionType: 'bin', amount: 3, before });
  deepEqual(row.validate(), []);
  deepEqual(InventoryTransaction.fromJSON(row.toJSON()).before, before);
}
