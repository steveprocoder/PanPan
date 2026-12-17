/* Helper, not on class diagram · tests for use-soon alerts: the food within the alert period, when an alert is made and sent, keeping, using up and binning food, Undo, and picking food to cook */
import { ExpiryController } from '../controllers/ExpiryController.js';
import { ExpiryAlert } from '../models/ExpiryAlert.js';
import { alertWords } from '../services/alert-text.js';
import { expirySession } from '../services/expiry-session.js';
import { FoodBatch, cookPicks } from '../../inventory/index.js';
import { start as startList } from '../../shopping/index.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { addDays, today } from '../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

/** Use soon on seed data, or on only the foods given: [[batchId, itemId, days]] (null days: no date). The shopping list follows the kitchen */
async function inUseSoon(test, { foods = null, fails = false } = {}) {
  expirySession.reset();
  cookPicks.clear();
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  if (foods) {
    const store = await repository.loadInventory();
    store.batches = foods.map(([batchId, itemId, days]) => new FoodBatch({
      batchId, itemId, amount: store.catalogue.findItem(itemId).usualPackSize, inventoryId: store.inventoryId, locationId: 'loc-f1',
      bestBeforeDate: days === null ? null : addDays(today(), days),
    }));
    await repository.saveInventory(store);
  }
  const sent = [];
  const engine = { name: 'fake', notify: async (message) => { sent.push(message); return !fails; }, pair: async () => true };
  const make = () => new ExpiryController({ repository, engine });
  const controller = make();
  const shown = {};
  controller.attach({ showAffectedItems: (batches, scene) => Object.assign(shown, { ids: batches.map((batch) => batch.batchId), scene }) });
  const stop = startList({ repository });
  const set = async (change) => {
    const profile = await repository.loadUserProfile('user-1');
    Object.assign(profile, change);
    await repository.saveUserProfile(profile);
  };
  const list = async () => {
    // The listener's change is in the list's queue: a later controller load waits for it
    await new Promise((resolve) => { setTimeout(resolve, 0); });
    return (await repository.loadShoppingList()).entries.map((entry) => [entry.item?.familyId ?? entry.displayName, entry.entrySource]);
  };
  try {
    await test({ controller, make, repository, sent, shown, set, list });
  } finally {
    stop();
    expirySession.reset();
    cookPicks.clear();
  }
}
const SEEDED = [['fam-honey', 'ran-out'], ['fam-lemon', 'ran-out']];

export function anAlertIsPendingThenDeliveredOrFailedThenOpened() {
  const alert = new ExpiryAlert({ alertId: 'a', userId: 'user-1', batchIds: ['b'] });
  deepEqual([alert.deliveryStatus, alert.opened, alert.getAffectedBatches()], ['pending', false, []]);
  alert.markDelivered();
  equal(alert.deliveryStatus, 'delivered');
  alert.markFailed();
  equal(alert.deliveryStatus, 'failed');
  alert.markOpened();
  equal(alert.opened, true);
  alert.batches = [{ batchId: 'b' }];
  alert.getAffectedBatches().pop();
  equal(alert.getAffectedBatches().length, 1, 'a copy of the list');
  deepEqual(alert.validate(), []);
}

export async function noFoodToUseSoonMeansNoAlert() {
  await inUseSoon(async ({ controller, sent }) => {
    deepEqual(await controller.checkInventory(today()), []);
    equal(sent.length, 0);
  }, { foods: [['far', 'item-milk', 4], ['undated', 'item-eggs', null]] });
}

export async function theAlertIsAboutFoodWithinThePeriodSoonestFirst() {
  await inUseSoon(async ({ controller, set, sent }) => {
    const [alert] = await controller.checkInventory(today());
    deepEqual(alert.getAffectedBatches().map((batch) => batch.batchId), ['gone', 'now', 'three'], 'not the food with 4 days, and never food with no date');
    deepEqual([alert.deliveryStatus, alert.opened, alert.userId], ['delivered', false, 'user-1']);
    deepEqual(sent, [{ kind: 'phone', icon: 'bread', title: 'PanPan', text: 'Bread has gone off, and 2 more' }]);
    await set({ expiryAlertDays: 1 });
    deepEqual((await controller.checkInventory(today()))[0].getAffectedBatches().map((batch) => batch.batchId), ['gone', 'now']);
  }, { foods: [['three', 'item-milk', 3], ['four', 'item-butter', 4], ['gone', 'item-bread', -1], ['undated', 'item-eggs', null], ['now', 'item-fish', 0]] });
}

export async function itIsSentOnceAndAgainOnlyForNewFood() {
  await inUseSoon(async ({ controller, make, set, sent }) => {
    const [first] = await controller.checkInventory(today());
    const [same] = await make().checkInventory(today());
    equal(first, same, "Home's controller and Use soon's share the session's alerts");
    equal(sent.length, 1);
    await Promise.all([make().checkInventory(today()), make().checkInventory(today())]);
    equal(sent.length, 1);
    await controller.keepItem('one');
    await controller.discardAndReplenish('two');
    equal((await controller.checkInventory(today())).length, 0);
    await set({ expiryAlertDays: 5 });
    const [second] = await controller.checkInventory(today());
    assert(second !== first, 'more food: a new alert');
    equal(sent.length, 2);
    equal(sent[1].text, 'Butter goes off in 5 days');
    await set({ expiryAlertDays: 1 });
    await controller.checkInventory(today());
    await set({ expiryAlertDays: 5 });
    await controller.checkInventory(today());
    equal(sent.length, 2, 'nothing new, nothing sent');
  }, { foods: [['one', 'item-milk', 1], ['two', 'item-bread', 2], ['five', 'item-butter', 5]] });
}

export async function twoChecksAtOnceSendOneAlert() {
  await inUseSoon(async ({ make, sent }) => {
    await Promise.all([make().checkInventory(today()), make().checkInventory(today())]);
    equal(sent.length, 1);
  });
}

export async function theSettingsDecideWhereItIsSent() {
  await inUseSoon(async ({ controller, set, sent }) => {
    await set({ notificationsEnabled: false });
    const [alert] = await controller.checkInventory(today());
    deepEqual([sent.length, alert.deliveryStatus], [0, 'pending'], 'Home shows the food all the same');
  });
  await inUseSoon(async ({ controller, set, sent }) => {
    await set({ smartwatchPaired: true });
    await controller.checkInventory(today());
    deepEqual(sent.map((message) => message.kind), ['phone', 'watch']);
  });
}

export async function anAlertThatFailsStillHasItsFood() {
  await inUseSoon(async ({ controller }) => {
    const [alert] = await controller.checkInventory(today());
    equal(alert.deliveryStatus, 'failed');
    equal(alert.getAffectedBatches().length, 14, 'the seeds within 3 days');
  }, { fails: true });
}

export async function theWordsForEachDay() {
  await inUseSoon(async ({ repository }) => {
    const store = await repository.loadInventory();
    const text = (days) => alertWords([new FoodBatch({ itemId: 'item-chicken-breast', bestBeforeDate: addDays(today(), days) })], store.catalogue, today()).text;
    deepEqual([-2, 0, 1, 3].map(text), ['Chicken (breast) has gone off', 'Chicken (breast) goes off today', 'Chicken (breast) goes off tomorrow', 'Chicken (breast) goes off in 3 days']);
  });
}

export async function openingTheScreenOpensTheAlert() {
  await inUseSoon(async ({ controller, shown }) => {
    await controller.enter();
    deepEqual(shown.ids, ['one', 'three']);
    equal(shown.scene.heading, '3 days');
    const row = shown.scene.rows.one;
    deepEqual([row.label, row.when, row.urgency, row.where, row.tile.goingOff], ['Milk', 'Tomorrow', 'is-urgent', 'Fridge, shelf 1 · 1 l', true]);
    deepEqual([shown.scene.rows.three.urgency, shown.scene.rows.three.tile.goingOff], ['is-soon', false]);
    equal(expirySession.alerts[0].opened, true);
    deepEqual(await controller.openAlert('alert-404'), []);
  }, { foods: [['one', 'item-milk', 1], ['three', 'item-bread', 3]] });
}

export async function keepingFoodHidesItForTheSessionAndSaysNothing() {
  await inUseSoon(async ({ controller, make, shown, repository }) => {
    await controller.enter();
    await controller.keepItem('one');
    deepEqual([shown.ids, shown.scene.message], [['two'], null]);
    equal((await make().checkInventory(today()))[0].getAffectedBatches().length, 1, 'on Home too');
    equal((await repository.loadInventory()).getActiveBatches().length, 2, 'it is still in the kitchen');
  }, { foods: [['one', 'item-milk', 1], ['two', 'item-bread', 2]] });
}

export async function usingFoodUpSaysSoAndCanBeUndone() {
  await inUseSoon(async ({ controller, shown, repository }) => {
    await controller.enter();
    await controller.markUsed('one');
    deepEqual(shown.ids, ['two']);
    deepEqual([shown.scene.message.icon, shown.scene.message.text, shown.scene.message.sub], ['milk', 'Used up milk', '1 l']);
    equal((await repository.loadInventory()).transactions[0].transactionType, 'used');
    await shown.scene.undo();
    deepEqual([shown.ids, shown.scene.message], [['one', 'two'], null]);
  }, { foods: [['one', 'item-milk', 1], ['two', 'item-bread', 2]] });
}

export async function binningFoodPutsItOnTheListAndUndoTakesItOff() {
  await inUseSoon(async ({ controller, shown, list }) => {
    await controller.enter();
    await controller.discardAndReplenish('one');
    deepEqual([shown.ids, shown.scene.message.text, shown.scene.message.sub], [['two'], 'Binned milk', 'Added to your shopping list']);
    deepEqual(await list(), [...SEEDED, ['fam-milk', 'binned']]);
    await shown.scene.undo();
    deepEqual(shown.ids, ['one', 'two']);
    deepEqual(await list(), SEEDED);
  }, { foods: [['one', 'item-milk', 1], ['two', 'item-bread', 2], ['more', 'item-milk', 20]] });
}

export async function binningTheLastOfAFoodAddsItOnce() {
  await inUseSoon(async ({ controller, shown, list }) => {
    await controller.enter();
    await controller.discardAndReplenish('one');
    deepEqual(await list(), [...SEEDED, ['fam-milk', 'ran-out']], 'it ran out: the listener was first, and one entry is enough');
    equal(shown.scene.message.sub, 'Added to your shopping list');
    await shown.scene.undo();
    deepEqual(await list(), SEEDED);
  }, { foods: [['one', 'item-milk', 1]] });
}

export async function foodAlreadyOnTheListStaysThereAfterUndo() {
  await inUseSoon(async ({ controller, shown, list }) => {
    await controller.enter();
    await controller.discardAndReplenish('one');
    equal(shown.scene.message.sub, 'Already on your shopping list');
    await shown.scene.undo();
    deepEqual(await list(), SEEDED);
  }, { foods: [['one', 'item-honey', 1]] });
}

export async function mealPrepIsBinnedButNeverBought() {
  await inUseSoon(async ({ controller, shown, list, repository, set }) => {
    await set({ expiryAlertDays: 7 });
    const { catalogue } = await repository.loadInventory();
    const isPrep = (batch) => catalogue.findFamily(catalogue.findItem(batch.itemId).familyId).foodType === 'Meal prep';
    const store = await repository.loadInventory();
    const tub = store.getActiveBatches().find(isPrep);
    tub.bestBeforeDate = today();
    await repository.saveInventory(store);
    await controller.enter();
    await controller.discardAndReplenish(tub.batchId);
    assert(/portion/.test(shown.scene.message.sub), 'the amount, not the list');
    deepEqual(await list(), SEEDED);
  });
}

export async function findRecipePicksTheFoodToCookOnce() {
  await inUseSoon(async ({ controller }) => {
    const lines = [];
    const { info } = console;
    console.info = (line) => lines.push(line);
    try {
      await controller.findRecipe(['one']);
      await controller.findRecipe(['one', 'gone']);
    } finally {
      console.info = info;
    }
    deepEqual(cookPicks.list(), ['fam-milk'], 'picked, and not unpicked the second time');
    deepEqual(lines, ['Not built yet: cook', 'Not built yet: cook']);
  }, { foods: [['one', 'item-milk', 1]] });
}

export async function foodThatHasGoneIsIgnored() {
  await inUseSoon(async ({ controller, shown }) => {
    await controller.enter();
    await controller.markUsed('nope');
    await controller.discardAndReplenish('nope');
    equal(shown.scene.message, null);
  });
}
