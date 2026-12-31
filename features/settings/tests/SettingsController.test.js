/* Helper, not on class diagram · tests for SettingsController: loading, each change saved and announced, the limits of the alert period, recipe requests and Forget, pairing and unpairing a watch, the watch face's food, and Reset demo */
import { SettingsController } from '../controllers/SettingsController.js';
import { MOCKS } from '../data/mocks.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { on } from '../../../core/event-bus.js';
import { assert, deepEqual, equal, rejects } from '../../../tools/assert.js';

async function setUp({ pairs = true } = {}) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const asked = [];
  const engine = { name: 'fake', notify: async () => true, pair: async (...args) => { asked.push(args); return pairs; } };
  const controller = new SettingsController({ repository, engine });
  const shown = {};
  controller.attach({
    showSettings: (profile, scene) => { shown.profile = profile; shown.scene = scene; },
    showAlertDaysPicker: (days) => { shown.days = days; },
    showPairingStatus: (...args) => { shown.pairing = args; },
  });
  return { repository, controller, asked, shown, profile: () => repository.loadUserProfile('user-1') };
}

/** The keys of the settings:changed events while work runs */
async function changes(work) {
  const keys = [];
  const stop = on('settings:changed', ({ key }) => keys.push(key));
  try { await work(); } finally { stop(); }
  return keys;
}

export async function openingShowsTheSavedSettings() {
  const { controller, shown } = await setUp();
  await controller.enter();
  equal(shown.profile.userId, 'user-1');
  equal(shown.days, 3, 'the diagram’s default');
  equal(shown.scene.mock, false, 'the badge is for the mock engine only');
  deepEqual(shown.pairing.slice(0, 2), ['watch', false]);
}

export async function eachPreferenceIsSavedAndAnnounced() {
  const { controller, profile } = await setUp();
  const keys = ['reducedMotion', 'foodCardsEnabled', 'undoPromptEnabled', 'macroTrackingEnabled'];
  for (const key of keys) {
    const before = (await profile())[key];
    deepEqual(await changes(() => controller.updatePreference(key, !before)), [key]);
    equal((await profile())[key], !before, key);
  }
}

export async function twoQuickChangesAreBothSaved() {
  const { controller, profile } = await setUp();
  await Promise.all([controller.updatePreference('reducedMotion', true), controller.updatePreference('foodCardsEnabled', false), controller.setExpiryAlertDays(6)]);
  const saved = await profile();
  deepEqual([saved.reducedMotion, saved.foodCardsEnabled, saved.expiryAlertDays], [true, false, 6]);
}

export async function theAlertPeriodStaysWithin1To7Days() {
  const { controller, profile, shown } = await setUp();
  deepEqual(await changes(() => controller.setExpiryAlertDays(7)), ['expiryAlertDays']);
  equal(shown.days, 7);
  deepEqual(await changes(() => rejects(() => controller.setExpiryAlertDays(8))), [], 'nothing changed, nothing announced');
  await rejects(() => controller.setExpiryAlertDays(0));
  equal((await profile()).expiryAlertDays, 7);
}

export async function notificationsGoOnAndOff() {
  const { controller, profile, shown } = await setUp();
  deepEqual(await changes(() => controller.setNotifications(false)), ['notificationsEnabled']);
  equal((await profile()).notificationsEnabled, false);
  equal(shown.profile.notificationsEnabled, false);
  await controller.setNotifications(true);
  equal((await profile()).notificationsEnabled, true);
}

export async function aWatchIsPairedThroughTheEngineAndUnpairedWithout() {
  const { controller, profile, asked, shown } = await setUp();
  equal(await controller.pairSmartwatch('mock-watch'), true);
  deepEqual(asked, [['watch', 'mock-watch']]);
  equal((await profile()).smartwatchPaired, true);
  equal(shown.pairing[1], true);
  equal(await controller.pairSmartwatch(null), false);
  equal(asked.length, 1, 'unpairing asks no engine');
  equal((await profile()).smartwatchPaired, false);
}

export async function aWatchThatIsNotFoundStaysUnpaired() {
  const { controller, profile, shown } = await setUp({ pairs: false });
  deepEqual(await changes(async () => equal(await controller.pairSmartwatch('mock-watch'), false)), []);
  equal((await profile()).smartwatchPaired, false);
  equal(shown.pairing[1], false, 'the button is back to Pair smartwatch');
}

export async function theWatchFaceShowsTheSoonestFoodOrAllGood() {
  const { controller, repository, shown } = await setUp();
  await controller.enter();
  const store = await repository.loadInventory();
  const [soonest] = store.getExpiring(3);
  assert(shown.pairing[2].name && shown.pairing[2].when, 'the seed has food to use soon');
  equal(shown.pairing[2].icon, store.catalogue.findFamily(store.catalogue.findItem(soonest.itemId).familyId).iconName);
  store.batches = [];
  await repository.saveInventory(store);
  await controller.resume();
  deepEqual(shown.pairing[2], { icon: 'done', name: 'All good', when: 'Nothing going off' });
}

export async function resetPutsEverySeedBack() {
  const { controller, repository, profile } = await setUp();
  const kitchen = (await repository.loadInventory()).batches.length;
  const entries = (await repository.loadShoppingList()).entries.length;
  await controller.setExpiryAlertDays(7);
  const store = await repository.loadInventory();
  store.batches = store.batches.slice(0, 2);
  await repository.saveInventory(store);
  const list = await repository.loadShoppingList();
  list.entries = [];
  await repository.saveShoppingList(list);
  let resets = 0;
  const stop = on('settings:reset', () => { resets += 1; });
  await controller.resetData();
  stop();
  equal(resets, 1);
  equal((await profile()).expiryAlertDays, 3);
  equal((await repository.loadInventory()).batches.length, kitchen);
  equal((await repository.loadShoppingList()).entries.length, entries);
}

export function everyMockSaysWhereItIsAndWhatTheRealThingNeeds() {
  equal(MOCKS.length, 8);
  for (const { name, where, real } of MOCKS) assert(name && where && real, name);
  assert(!MOCKS.some(({ where }) => /preview/i.test(where)), 'the Preview button isn’t built');
}

export async function recipeRequestsAreTrimmedKeptOnceAndLimited() {
  const { controller, shown, profile } = await setUp();
  await controller.enter();
  const { add, remove, most } = shown.scene.requests;
  deepEqual(await changes(() => add('  No\n mushrooms ')), ['recipeRequests']);
  for (const text of ['', '   ', 'no MUSHROOMS', `${'x'.repeat(79)} yz`]) await add(text);
  deepEqual((await profile()).recipeRequests, ['No mushrooms', 'x'.repeat(79)]);
  await remove('No mushrooms');
  deepEqual(shown.profile.recipeRequests, ['x'.repeat(79)]);
  await Promise.all(Array.from({ length: 12 }, (none, i) => add(`Request ${i}`))); // quick taps
  const kept = (await profile()).recipeRequests;
  deepEqual([kept.length, kept.at(-1), most], [10, 'Request 8', 10]);
}

export async function forgetClearsWhatWasTurnedDown() {
  const { controller, shown, profile, repository } = await setUp();
  const mine = await profile();
  mine.recipeTurnedDown = [{ title: 'Fish hash', familyIds: ['fam-salmon'], minutes: 25, reason: null, at: '2026-01-01T10:00:00.000Z' }];
  mine.recipeRequests = ['No olives'];
  await repository.saveUserProfile(mine);
  await controller.enter();
  deepEqual(await changes(() => shown.scene.learned.forget()), ['recipeTurnedDown']);
  const saved = await profile();
  deepEqual([saved.recipeTurnedDown, saved.recipeRequests, shown.profile.recipeTurnedDown], [[], ['No olives'], []]);
}

export async function anOlderTapOnTheAlertDaysNeverShowsOverANewerOne() {
  const { controller, shown, profile } = await setUp();
  const days = [];
  controller.attach({ showAlertDaysPicker: (n) => days.push(n) });
  await Promise.all([controller.setExpiryAlertDays(4), controller.setExpiryAlertDays(5), controller.setExpiryAlertDays(6)]);
  deepEqual([days, (await profile()).expiryAlertDays, shown.days], [[6], 6, undefined]);
}
