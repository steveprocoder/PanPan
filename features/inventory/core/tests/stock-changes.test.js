/* Helper, not on class diagram · tests for what changes the kitchen: bin, plate, used up, add, edit, move, rename and undo, and the events each one sends */
import { InventoryController } from '../controllers/InventoryController.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../core/feature-registry.js';
import { on } from '../../../../core/event-bus.js';
import { addDays, today } from '../../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

const EVENTS = ['changed', 'food-eaten', 'ran-out', 'undone'].map((name) => 'inventory:' + name);

/** Run test() on the seeded kitchen, keeping every event it sends as [name, payload] */
async function inTheKitchen(test) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const controller = new InventoryController({ repository });
  const events = [];
  const stops = EVENTS.map((name) => on(name, (payload) => events.push([name.replace('inventory:', ''), payload])));
  const load = () => repository.loadInventory();
  const batch = async (batchId) => (await load()).batches.find((b) => b.batchId === batchId);
  const idOf = async (itemId) => (await load()).batches.find((b) => b.itemId === itemId).batchId;
  const newest = async () => (await load()).transactions[0];
  try {
    await test({ controller, repository, events, load, batch, idOf, newest });
  } finally {
    for (const stop of stops) stop();
  }
}

export function theBinTakesTheWholeBatchAndUndoBringsItBack() {
  return inTheKitchen(async ({ controller, events, batch, idOf, newest }) => {
    const id = await idOf('item-banana');
    const before = (await batch(id)).toJSON();
    equal(await controller.removeBatch(id), true);
    equal((await batch(id)).amount, 0, 'it stays, used up');
    const change = await newest();
    deepEqual([change.transactionType, change.amount, change.batchId, change.reversed], ['bin', before.amount, id, false]);
    const { transactionId } = change;
    deepEqual(events, [['ran-out', { familyId: 'fam-banana', transactionId }], ['changed', { reason: 'bin' }]]);
    events.length = 0;
    equal(await controller.undo(transactionId), true);
    deepEqual((await batch(id)).toJSON(), before, 'exactly as it was');
    deepEqual(events, [['undone', { transactionId, transactionType: 'bin' }], ['changed', { reason: 'undo' }]]);
    equal((await newest()).reversed, true);
    equal(await controller.undo(transactionId), false, 'only once');
    equal(await controller.undo('nothing'), false);
  });
}

export function thePlateTakesOnePortion() {
  return inTheKitchen(async ({ controller, events, batch, idOf, newest }) => {
    const banana = await idOf('item-banana');
    const milk = await idOf('item-milk');
    const [bananas, millilitres] = [(await batch(banana)).amount, (await batch(milk)).amount];
    await controller.eatPortion(banana);
    equal((await batch(banana)).amount, bananas - 1, 'one unit');
    const { transactionId } = await newest();
    deepEqual(events[0], ['food-eaten', { itemId: 'item-banana', grams: 120, transactionId }]);
    deepEqual(events[1], ['changed', { reason: 'plate' }]);
    await controller.eatPortion(milk);
    equal((await batch(milk)).amount, millilitres - 100, '100 ml');
    await controller.undo(transactionId);
    equal((await batch(banana)).amount, bananas);
  });
}

export function eatingNeverTakesMoreThanIsLeft() {
  return inTheKitchen(async ({ controller, repository, events, load, batch, idOf }) => {
    const id = await idOf('item-banana');
    const store = await load();
    store.batches.find((b) => b.batchId === id).updateAmount(1.5);
    await repository.saveInventory(store);
    await controller.eatPortion(id);
    equal((await batch(id)).amount, 0.5, 'units go in halves');
    await controller.eatPortion(id);
    equal((await batch(id)).amount, 0, 'the last half');
    deepEqual(events.filter(([name]) => name === 'food-eaten').map(([, payload]) => payload.grams), [120, 60]);
    equal(events.filter(([name]) => name === 'ran-out').length, 1);
    equal(await controller.eatPortion(id), false, 'nothing left');
  });
}

export function ranOutWaitsForTheLastOfAFamilyAndNeverMealPrep() {
  return inTheKitchen(async ({ controller, events, load }) => {
    const store = await load();
    const ids = (family) => store.getBatchesByFamily(family).map((b) => b.batchId);
    const [first, second] = ids('fam-onion');
    for (const id of ids('fam-prep-chicken-stir-fry')) await controller.removeBatch(id);
    await controller.removeBatch(first);
    equal(events.some(([name]) => name === 'ran-out'), false, 'there are more onions, and meal prep never runs out');
    await controller.removeBatch(second);
    for (const id of ids('fam-onion').slice(2)) await controller.removeBatch(id);
    deepEqual(events.filter(([name]) => name === 'ran-out').map(([, payload]) => payload.familyId), ['fam-onion']);
  });
}

export function usedUpIsItsOwnKindOfChange() {
  return inTheKitchen(async ({ controller, events, batch, idOf, newest }) => {
    const id = await idOf('item-bread');
    equal(await controller.markUsedUp(id), true);
    deepEqual([(await batch(id)).isUsedUp(), (await newest()).transactionType, (await newest()).getDescription()], [true, 'used', 'Used up']);
    deepEqual(events.at(-1), ['changed', { reason: 'used' }]);
    equal(events.some(([name]) => name === 'food-eaten'), false);
    equal(await controller.markUsedUp(id), false);
  });
}

export function addedFoodIsANewBatchAndUndoTakesItOut() {
  return inTheKitchen(async ({ controller, events, load, newest }) => {
    const before = (await load()).batches.map((b) => b.toJSON());
    const date = addDays(today(), 4);
    equal(await controller.addItem('item-milk', 500, date, 'loc-door', true), true);
    const { batchId, transactionId, transactionType, amount } = await newest();
    const added = (await load()).batches.find((b) => b.batchId === batchId);
    deepEqual([added.itemId, added.amount, added.bestBeforeDate, added.locationId, added.opened, added.entrySource, added.purchaseDate], ['item-milk', 500, date, 'loc-door', true, 'manual', today()]);
    deepEqual([transactionType, amount], ['add', 500]);
    deepEqual(events, [['changed', { reason: 'add' }]]);
    await controller.undo(transactionId);
    deepEqual((await load()).batches.map((b) => b.toJSON()), before);
  });
}

export function foodThatIsNotRightIsNotSaved() {
  return inTheKitchen(async ({ controller, events, load, batch, idOf }) => {
    const shown = [];
    controller.attach({ showValidationErrors: (errors) => shown.push(errors) });
    const many = (await load()).batches.length;
    equal(await controller.addItem(null, 1, today(), 'loc-f1', false), false);
    equal(await controller.addItem('item-milk', 0, null, 'loc-nowhere', false), false);
    deepEqual(shown, [['Pick a food first'], ['Say how much there is', 'Say when to use it by', 'Pick where it goes']]);
    const milk = await batch(await idOf('item-milk'));
    equal(await controller.editBatch(Object.assign(milk, { amount: -1 })), false);
    deepEqual([(await load()).batches.length, events.length], [many, 0]);
  });
}

export function anEditIsLoggedAndUndoRestoresIt() {
  return inTheKitchen(async ({ controller, events, batch, idOf, newest }) => {
    const id = await idOf('item-milk');
    const before = (await batch(id)).toJSON();
    const changed = Object.assign(await batch(id), { amount: before.amount + 100, bestBeforeDate: addDays(today(), 1), opened: !before.opened });
    equal(await controller.editBatch(changed), true);
    deepEqual((await batch(id)).toJSON(), changed.toJSON());
    const change = await newest();
    deepEqual([change.transactionType, change.amount, events], ['edit', 100, [['changed', { reason: 'edit' }]]]);
    await controller.undo(change.transactionId);
    deepEqual((await batch(id)).toJSON(), before);
  });
}

export function movingFoodIsNotInTheHistory() {
  return inTheKitchen(async ({ controller, events, load, batch, idOf }) => {
    const id = await idOf('item-bread');
    equal(await controller.editBatch(Object.assign(await batch(id), { locationId: 'loc-shelf1' })), true);
    equal((await batch(id)).locationId, 'loc-shelf1');
    equal((await load()).transactions.length, 0);
    deepEqual(events, [['changed', { reason: 'move' }]]);
    await controller.editBatch(await batch(id));
    equal(events.length, 1, 'nothing changed, nothing said');
  });
}

export function aRenamedShelfIsSavedAndShown() {
  return inTheKitchen(async ({ controller, repository, events }) => {
    const scenes = [];
    controller.attach({ showKitchen: (batches, scene) => scenes.push(scene) });
    await controller.loadInventory();
    equal(await scenes[0].renamePlace('loc-shelf1', '  A very long shelf name  '), true);
    equal((await repository.loadStorageLocations())[0].locationName, 'A very long shel');
    deepEqual(events, [['changed', { reason: 'rename' }]]);
    await controller.loadInventory();
    equal(scenes[1].places['loc-shelf1'], 'A very long shel');
    equal(await scenes[1].renamePlace('loc-shelf1', 'A very long shel'), false, 'the same name');
  });
}

export function theHistoryHasTheLatestTwentyInWords() {
  return inTheKitchen(async ({ controller, idOf, newest }) => {
    let shown;
    let scene;
    controller.attach({ showKitchen: (batches, s) => { scene = s; }, showHistory: (items) => { shown = items; } });
    const salt = await idOf('item-salt');
    await controller.markUsedUp(salt);
    for (let i = 0; i < 10; i++) {
      await controller.addItem('item-chicken-breast', 2, today(), 'loc-f2', false);
      await controller.undo((await newest()).transactionId);
    }
    for (let i = 0; i < 11; i++) await controller.addItem('item-milk', 1000, today(), 'loc-door', false);
    await controller.loadInventory();
    equal(shown.length, 20);
    const words = (item) => scene.changes[item.transactionId];
    deepEqual([words(shown[0]).text, words(shown[0]).locationId], ['Added milk', 'loc-door']);
    const undone = shown.find((item) => item.reversed);
    equal(words(undone).name, 'Chicken (breast)', 'it keeps its name after the batch has gone');
    assert(/^Undo adding milk at \d\d:\d\d$/.test(words(shown[0]).undoLabel), words(shown[0]).undoLabel);
  });
}

export function quickTapsDoNotOverwriteEachOther() {
  return inTheKitchen(async ({ controller, batch, idOf }) => {
    const id = await idOf('item-banana');
    const { amount } = await batch(id);
    await Promise.all([controller.eatPortion(id), controller.eatPortion(id), controller.eatPortion(id)]);
    equal((await batch(id)).amount, amount - 3);
  });
}

export function anOpenedBatchRemembersItsEarlierDate() {
  return inTheKitchen(async ({ controller, batch, idOf }) => {
    let form;
    controller.attach({ showEditForm: (_, f) => { form = f; } });
    const id = await idOf('item-rice-basmati');
    const closed = (await batch(id)).bestBeforeDate;
    const open = async () => {
      await controller.enter({ mode: 'edit', batchId: id });
      form.toggleOpened();
      const { amount, bestBefore, opened } = form.values();
      return Object.assign(await batch(id), { amount, bestBeforeDate: bestBefore, opened });
    };
    const opened = await open();
    assert(opened.opened && opened.bestBeforeDate < closed, 'opened food keeps for less time');
    await controller.editBatch(opened);
    const again = await open();
    deepEqual([again.opened, again.bestBeforeDate], [false, closed]);
  });
}

export function editingFoodDownToNothingUsesItUpAndCanBeUndone() {
  return inTheKitchen(async ({ controller, batch, idOf, newest }) => {
    const id = await idOf('item-rice-basmati');
    const before = (await batch(id)).toJSON();
    equal(await controller.editBatch(Object.assign(await batch(id), { amount: 0 })), true);
    equal((await batch(id)).isUsedUp(), true);
    const change = await newest();
    deepEqual([change.transactionType, change.amount], ['used', before.amount]);
    equal(await controller.undo(change.transactionId), true);
    deepEqual((await batch(id)).toJSON(), before);
  });
}

export function undoingAnOlderChangeKeepsTheNewerOnes() {
  return inTheKitchen(async ({ controller, batch, idOf, newest }) => {
    const id = await idOf('item-milk');
    const start = await batch(id);
    await controller.eatPortion(id);
    const eaten = await newest();
    await controller.editBatch(Object.assign(await batch(id), { amount: start.amount + 400, bestBeforeDate: addDays(today(), 9) }));
    const edited = await newest();
    await controller.eatPortion(id);
    await controller.undo(eaten.transactionId);
    deepEqual([(await batch(id)).amount, (await batch(id)).bestBeforeDate], [start.amount + 400, addDays(today(), 9)], 'only the first portion is back');
    await controller.undo(edited.transactionId);
    deepEqual([(await batch(id)).amount, (await batch(id)).bestBeforeDate], [start.amount - 100, start.bestBeforeDate], 'only the last portion is gone');
  });
}

export function undoingAnOlderEditLeavesWhatALaterOneSet() {
  return inTheKitchen(async ({ controller, batch, idOf, newest }) => {
    const id = await idOf('item-milk');
    const start = (await batch(id)).bestBeforeDate;
    const setDate = async (days) => {
      await controller.editBatch(Object.assign(await batch(id), { bestBeforeDate: addDays(today(), days) }));
      return (await newest()).transactionId;
    };
    const [first, second] = [await setDate(20), await setDate(30)];
    await controller.undo(first);
    equal((await batch(id)).bestBeforeDate, addDays(today(), 30));
    await controller.undo(second);
    equal((await batch(id)).bestBeforeDate, start, 'not the date of the edit that was taken back');
  });
}

export function foodWhoseAddingWasUndoneStaysGone() {
  return inTheKitchen(async ({ controller, batch, newest }) => {
    await controller.addItem('item-milk', 500, addDays(today(), 4), 'loc-door', false);
    const added = await newest();
    await controller.eatPortion(added.batchId);
    const eaten = await newest();
    await controller.undo(added.transactionId);
    await controller.undo(eaten.transactionId);
    equal(await batch(added.batchId), undefined);
  });
}
