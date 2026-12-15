/* Helper, not on class diagram · tests for My Inventory: ticking cookware, adding your own, and CookwareView (the last one needs a page) */
import { CookwareView } from '../views/CookwareView.js';
import { InventoryController } from '../../../core/controllers/InventoryController.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { on } from '../../../../../core/event-bus.js';
import { deepEqual, equal } from '../../../../../tools/assert.js';

async function kitchen() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const controller = new InventoryController({ repository });
  return { controller, cookware: async () => (await repository.loadInventory()).cookware };
}
const owned = (items) => items.filter((item) => item.owned).length;

export async function tickingCookwareIsSaved() {
  const { controller, cookware } = await kitchen();
  deepEqual([(await cookware()).length, owned(await cookware())], [12, 8]);
  const heard = [];
  const stop = on('inventory:changed', (payload) => heard.push(payload));
  await controller.setCookwareOwned('cw-blender', true);
  await controller.setCookwareOwned('cw-oven', false);
  await controller.setCookwareOwned('cw-nothing', true);
  stop();
  equal(owned(await cookware()), 8);
  deepEqual(heard, [{ reason: 'cookware' }, { reason: 'cookware' }]);
}

export async function yourOwnCookwareIsAddedOnce() {
  const { controller, cookware } = await kitchen();
  const item = await controller.addCustomCookware('  Waffle   iron ');
  deepEqual([item.cookwareName, item.owned, item.custom], ['Waffle iron', true, true]);
  equal((await controller.addCustomCookware('WAFFLE IRON')).cookwareId, item.cookwareId);
  equal((await cookware()).length, 13);
  equal(await controller.addCustomCookware('   '), null);
  equal((await controller.addCustomCookware('x'.repeat(40))).cookwareName.length, 30);
}

export async function aKnownNameTicksItsPicture() {
  const { controller, cookware } = await kitchen();
  const item = await controller.addCustomCookware('Air Fryer');
  deepEqual([item.cookwareId, item.custom, item.owned, (await cookware()).length], ['cw-air-fryer', false, true, 12]);
}

export async function removedCookwareCanComeBack() {
  const { controller, cookware } = await kitchen();
  const { cookwareId } = await controller.addCustomCookware('Wok');
  await controller.setCookwareOwned(cookwareId, false);
  equal((await cookware()).find((item) => item.cookwareId === cookwareId).owned, false);
  equal((await controller.addCustomCookware('wok')).cookwareId, cookwareId);
  equal((await cookware()).length, 13);
}

export async function theScreenCountsWhatYouOwnAndHidesWhatYouRemoved() {
  const { controller } = await kitchen();
  const view = new CookwareView(controller);
  controller.attach(view);
  document.body.append(view.render());
  try {
    await controller.enter({});
    const text = () => view.el.querySelector('.pp-cookware-head').textContent;
    equal(text(), 'Your cookware8 things');
    equal(view.el.querySelectorAll('[aria-pressed="true"]').length, 8);
    const wok = await controller.addCustomCookware('Wok');
    await controller.loadInventory();
    deepEqual([text(), view.el.querySelectorAll('.pp-cookware-chip').length], ['Your cookware9 things', 1]);
    await controller.setCookwareOwned(wok.cookwareId, false);
    await controller.loadInventory();
    equal(view.el.querySelectorAll('.pp-cookware-chip').length, 0);
  } finally {
    view.destroy();
  }
}
