/* Helper, not on class diagram · tests for the plate: what is eaten there goes on today's log once, Undo takes it off (also after a reload), and nothing is logged with macro tracking off */
import { followPlate } from '../services/plate-listener.js';
import { InventoryController } from '../../inventory/index.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { today } from '../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const settle = () => new Promise((resolve) => { setTimeout(resolve, 20); });

async function atThePlate(test, { tracking = true } = {}) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const profile = await repository.loadUserProfile('user-1');
  profile.macroTrackingEnabled = tracking;
  await repository.saveUserProfile(profile);
  let stop = followPlate({ repository });
  const controller = new InventoryController({ repository });
  const store = () => repository.loadInventory();
  const kit = {
    controller, repository, store,
    eat: async (itemId) => {
      await controller.eatPortion((await store()).batches.find((batch) => batch.itemId === itemId).batchId);
      await settle();
      return (await store()).transactions[0].transactionId;
    },
    eaten: async () => (await repository.loadNutritionLog('user-1')).entries.filter((entry) => entry.entrySource === 'plate'),
    /** The app opens again on the same data: only the listener is new */
    reload: () => { stop(); stop = followPlate({ repository }); },
    words: async (transactionId) => {
      let scene;
      controller.attach({ showKitchen: (batches, next) => { scene = next; } });
      await controller.loadInventory();
      return scene.changes[transactionId];
    },
  };
  try {
    await test(kit);
  } finally {
    stop();
  }
}

export async function whatIsEatenGoesOnTodaysLog() {
  await atThePlate(async ({ eat, eaten, words }) => {
    const banana = await eat('item-banana');
    const [entry] = await eaten();
    deepEqual([entry.entryId, entry.description, entry.itemId, entry.portionAmount, entry.portionUnit, entry.eatenAt.slice(0, 10), Math.round(entry.macroSnapshot.energyKcal)],
      [`meal-${banana}`, 'Banana', 'item-banana', 1, '1 unit', today(), 107]);
    const said = await words(banana);
    deepEqual([said.text, said.sub], ['Added banana to your calories for today', '×1 · 107 kcal'], 'the kitchen says it, in one message');
    await eat('item-milk');
    deepEqual((await eaten()).map((e) => [e.description, e.portionAmount, e.portionUnit]).at(-1), ['Milk', 1, '100 ml']);
  });
}

export async function undoTakesItOffAlsoAfterAReload() {
  await atThePlate(async ({ eat, eaten, controller, reload, store }) => {
    const first = await eat('item-banana');
    const second = await eat('item-banana');
    equal((await eaten()).length, 2);
    await controller.undo(second);
    await settle();
    deepEqual((await eaten()).map((entry) => entry.entryId), [`meal-${first}`]);
    reload();
    await controller.undo(first);
    await settle();
    equal((await eaten()).length, 0);
    assert((await store()).transactions.slice(0, 2).every((transaction) => transaction.reversed));
  });
}

export async function eatingAndUndoingAtOnceLeavesNothing() {
  await atThePlate(async ({ controller, store, eaten }) => {
    const { batchId } = (await store()).batches.find((batch) => batch.itemId === 'item-banana');
    await controller.eatPortion(batchId);
    await controller.undo((await store()).transactions[0].transactionId);
    await settle();
    equal((await eaten()).length, 0);
  });
}

export async function theBinAndMacroTrackingOffLogNothing() {
  await atThePlate(async ({ controller, store, eaten }) => {
    await controller.removeBatch((await store()).batches.find((batch) => batch.itemId === 'item-banana').batchId);
    await settle();
    equal((await eaten()).length, 0);
  });
  await atThePlate(async ({ eat, eaten, words }) => {
    const banana = await eat('item-banana');
    equal((await eaten()).length, 0);
    const said = await words(banana);
    deepEqual([said.text, said.sub], ['Ate banana', '×1'], 'the kitchen’s own words');
  }, { tracking: false });
}
