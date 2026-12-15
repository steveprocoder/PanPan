/* Helper, not on class diagram · tests for InventoryController.loadInventory: the scene KitchenView draws, from the seeded kitchen and the user's preferences */
import { InventoryController } from '../controllers/InventoryController.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../core/feature-registry.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

async function kitchen(place) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const controller = new InventoryController({ repository });
  const shown = [];
  controller.attach({ showKitchen: (batches, scene) => shown.push({ batches, scene }) });
  await controller.enter(place ? { place } : {});
  return { controller, repository, shown };
}

export async function showsThePlaceTheRouteAskedFor() {
  equal((await kitchen('fridge')).shown[0].scene.place, 'fridge');
  equal((await kitchen()).shown[0].scene.place, 'kitchen', 'the kitchen when nothing is said');
}

export async function tilesCarryWhatTheScreensDraw() {
  const { scene, batches } = (await kitchen('kitchen')).shown[0];
  assert(batches.every((batch) => batch.amount > 0), 'only food that is left');
  const banana = scene.tiles.find((tile) => tile.id === 'fam-banana@loc-counter');
  deepEqual([banana.icon, banana.label, banana.count, banana.goingOff, banana.card.qty], ['banana', 'Banana', 1, true, '×6']);
  const tubs = scene.tiles.find((tile) => tile.familyId.startsWith('fam-prep'));
  deepEqual([tubs.count, tubs.card.qty], [2, '2 tubs']);
  equal(scene.tiles.some((tile) => tile.familyId === 'fam-honey'), false, 'used-up food has no tile');
  equal(scene.places['loc-shelf1'], 'Dry food');
  equal(new Set(scene.families.map((family) => family.familyId)).size, scene.families.length, 'each family once');
}

export async function preferencesReachTheScene() {
  const { controller, repository, shown } = await kitchen('kitchen');
  const profile = await repository.loadUserProfile('user-1');
  profile.updatePreference('foodCardsEnabled', false);
  profile.updatePreference('macroTrackingEnabled', false);
  await repository.saveUserProfile(profile);
  await controller.resume();
  deepEqual([shown.at(-1).scene.showCards, shown.at(-1).scene.showMacros], [false, false]);
}

export async function comingBackShowsWhatChanged() {
  const { controller, repository, shown } = await kitchen('kitchen');
  const store = await repository.loadInventory();
  store.batches.find((batch) => batch.itemId === 'item-banana').updateAmount(0);
  await repository.saveInventory(store);
  await controller.resume();
  equal(shown.at(-1).scene.tiles.some((tile) => tile.familyId === 'fam-banana'), false);
}
