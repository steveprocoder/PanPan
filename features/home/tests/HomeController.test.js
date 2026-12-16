/* Helper, not on class diagram · tests for HomeController: the food to use soon and its alert, what is left to buy, and the macros button's preference */
import { HomeController } from '../controllers/HomeController.js';
import { ExpiryController } from '../../expiry/index.js';
import { expirySession } from '../../expiry/services/expiry-session.js';
import { ShoppingListController } from '../../shopping/index.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

async function onHome(test, { delivers = true } = {}) {
  expirySession.reset();
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const sent = [];
  const engine = { name: 'fake', notify: async ({ kind }) => { sent.push(kind); return delivers; }, pair: async () => true };
  const shopping = new ShoppingListController({ repository });
  const controller = new HomeController({ repository, shopping, expiry: new ExpiryController({ repository, engine }) });
  const shown = {};
  controller.attach({
    showNavigation: (scene) => { shown.navigation = scene; },
    showExpiringItems: (batches, scene) => { shown.batches = batches; shown.scene = scene; },
    showActiveListIndicator: (count) => { shown.count = count; },
  });
  try {
    await controller.enter();
    await test({
      controller, repository, shown, sent, shopping,
      setProfile: async (values) => { await repository.saveUserProfile(Object.assign(await repository.loadUserProfile('user-1'), values)); },
    });
  } finally {
    expirySession.reset();
  }
}

export async function openingShowsTheFoodToUseSoonAndSendsItsAlertOnce() {
  await onHome(async ({ controller, repository, shown, sent }) => {
    const due = (await repository.loadInventory()).getExpiring(3);
    assert(due.length > 3, 'the seed has food going off');
    deepEqual(shown.batches.map((batch) => batch.batchId), due.map((batch) => batch.batchId));
    equal(shown.scene.days, 3);
    equal(shown.scene.icons.length, due.length);
    assert(shown.scene.icons.every(Boolean));
    deepEqual(sent, ['phone']);
    await controller.resume();
    deepEqual(sent, ['phone'], 'the same food sends nothing more');
  });
}

export async function aLongerAlertPeriodBringsAnotherAlert() {
  await onHome(async ({ controller, shown, sent, setProfile }) => {
    const before = shown.batches.length;
    await setProfile({ expiryAlertDays: 7 });
    await controller.resume();
    assert(shown.batches.length > before);
    equal(shown.scene.days, 7);
    deepEqual(sent, ['phone', 'phone']);
  });
}

export async function theFoodStillShowsWhenItsAlertCannotBeDelivered() {
  await onHome(async ({ shown }) => {
    assert(shown.batches.length > 0);
    equal(expirySession.alerts.at(-1).deliveryStatus, 'failed');
  }, { delivers: false });
}

export async function nothingGoingOffShowsNoFood() {
  await onHome(async ({ controller, repository, shown }) => {
    const store = await repository.loadInventory();
    store.batches = [];
    await repository.saveInventory(store);
    await controller.refreshSummary();
    deepEqual([shown.batches, shown.scene.icons], [[], []]);
  });
}

export async function theCountIsWhatIsLeftToBuyOnAnActiveList() {
  await onHome(async ({ controller, shown, shopping, repository }) => {
    equal(shown.count, null, 'a draft is not in progress');
    await shopping.enter({ screen: 'list', make: true });
    await controller.refreshSummary();
    equal(shown.count, 2, 'honey and lemon');
    for (const left of [1, 0]) {
      const entry = (await repository.loadShoppingList()).entries.find((other) => !other.inBasket);
      await shopping.markBought(entry.entryId, true);
      await controller.refreshSummary();
      equal(shown.count, left);
    }
    for (const entry of (await repository.loadShoppingList()).entries) {
      entry.packCount = 0;
      await shopping.editEntry(entry);
    }
    await controller.refreshSummary();
    equal(shown.count, null, 'a deleted list is gone');
  });
}

export async function macroTrackingSaysWhetherMyMacrosShows() {
  await onHome(async ({ controller, shown, setProfile }) => {
    equal(shown.navigation.macrosOn, true);
    await setProfile({ macroTrackingEnabled: false });
    await controller.resume();
    equal(shown.navigation.macrosOn, false);
  });
}
