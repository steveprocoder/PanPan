/* Helper, not on class diagram · tests for the Use soon screen on a page (they need one): the rows and their colours, the four buttons, the message with Undo, the food card, and nothing going off */
import { ExpiryController } from '../controllers/ExpiryController.js';
import { ExpiryAlertView } from '../views/ExpiryAlertView.js';
import { expirySession } from '../services/expiry-session.js';
import { FoodBatch, cookPicks } from '../../inventory/index.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { addDays, today } from '../../../core/util/dates.js';
import { h } from '../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const settle = (ms = 60) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function onUseSoon(foods, test) {
  expirySession.reset();
  cookPicks.clear();
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const store = await repository.loadInventory();
  store.batches = foods.map(([batchId, itemId, days]) => new FoodBatch({
    batchId, itemId, amount: store.catalogue.findItem(itemId).usualPackSize, inventoryId: store.inventoryId, locationId: 'loc-f1', bestBeforeDate: addDays(today(), days),
  }));
  await repository.saveInventory(store);
  const profile = await repository.loadUserProfile('user-1');
  profile.expiryAlertDays = 7;
  await repository.saveUserProfile(profile);
  const controller = new ExpiryController({ repository, engine: { name: 'fake', notify: async () => true, pair: async () => true } });
  const view = new ExpiryAlertView(controller);
  controller.attach(view);
  phone.append(view.render());
  try {
    await controller.enter();
    await test({ el: view.el, repository, labels: () => [...view.el.querySelectorAll('.pp-exp-names > .body')].map((name) => name.textContent) });
  } finally {
    view.destroy();
    phone.remove();
    expirySession.reset();
    cookPicks.clear();
  }
}
const FOODS = [['one', 'item-milk', 1], ['four', 'item-bread', 4], ['seven', 'item-butter', 7]];
const press = async (el, label) => {
  el.querySelector(`[aria-label="${label}"]`).click();
  await settle();
};

export async function eachFoodSaysWhenInItsColourAndWhere() {
  await onUseSoon(FOODS, async ({ el, labels }) => {
    equal(el.querySelector('h2').textContent, '7 days');
    deepEqual(labels(), ['Milk', 'Bread', 'Butter']);
    deepEqual([...el.querySelectorAll('.pp-exp-when')].map((when) => when.className.split(' ')[1] ?? ''), ['is-urgent', 'is-soon', '']);
    equal(el.querySelector('.pp-exp-names > .caption').textContent, 'Tomorrow · Fridge, shelf 1 · 1 l');
    deepEqual([...el.querySelector('.pp-exp-actions').children].map((button) => button.getAttribute('aria-label')), ['Keep Milk', 'Used up Milk', 'Bin Milk', 'Cook with Milk']);
    deepEqual([...el.querySelectorAll('.pp-exp-tile')].map((tile) => tile.classList.contains('is-going-off')), [true, false, false]);
  });
}

export async function keepingFoodTakesItsRowAwayAndMovesTheFocusOn() {
  await onUseSoon(FOODS, async ({ el, labels }) => {
    el.querySelector('[aria-label="Keep Milk"]').focus();
    await press(el, 'Keep Milk');
    deepEqual(labels(), ['Bread', 'Butter']);
    equal(el.querySelector('.pp-toast'), null, 'no message');
    equal(document.activeElement.getAttribute('aria-label'), 'Keep Bread');
  });
}

export async function binningSaysSoAndUndoPutsItBack() {
  await onUseSoon(FOODS, async ({ el, labels }) => {
    await press(el, 'Bin Milk');
    const toast = el.querySelector('.pp-toast');
    equal(toast.querySelector('.pp-toast-text').textContent, 'Binned milkAdded to your shopping list');
    deepEqual(labels(), ['Bread', 'Butter']);
    toast.querySelector('button').click();
    await settle();
    equal(el.querySelector('.pp-toast'), null);
    deepEqual(labels(), ['Milk', 'Bread', 'Butter']);
  });
}

export async function aMessageThatWentDoesNotComeBack() {
  await onUseSoon(FOODS, async ({ el }) => {
    await press(el, 'Used up Milk');
    assert(el.querySelector('.pp-toast').textContent.includes('Used up milk'));
    await settle(3300);
    equal(el.querySelector('.pp-toast'), null, 'gone after 3.2 seconds');
    await press(el, 'Keep Bread');
    equal(el.querySelector('.pp-toast'), null);
  });
}

export async function cookPicksTheFood() {
  await onUseSoon(FOODS, async ({ el }) => {
    await press(el, 'Cook with Bread');
    deepEqual(cookPicks.list(), ['fam-bread']);
  });
}

export async function aTapOpensTheCardWithTheActionsInWords() {
  await onUseSoon(FOODS, async ({ el, labels }) => {
    const tile = el.querySelector('.pp-exp-tile');
    equal(tile.getAttribute('aria-pressed'), null);
    tile.click();
    assert(el.querySelector('.pp-food-card').textContent.includes('Fridge, shelf 1'));
    const actions = () => [...el.querySelectorAll('.pp-food-card .pp-pill-button')];
    deepEqual(actions().map((button) => button.textContent), ['Cook with this', 'Keep it', 'Used up', 'Bin']);
    tile.click();
    equal(el.querySelector('.pp-food-card'), null, 'tapped again');
    tile.click();
    actions()[1].click();
    await settle();
    deepEqual(labels(), ['Bread', 'Butter'], 'kept, so it leaves the list');
  });
}

export async function nothingToUseSoonSaysSo() {
  await onUseSoon([['far', 'item-milk', 20]], async ({ el, labels }) => {
    deepEqual(labels(), []);
    equal(el.querySelector('.pp-exp-empty').textContent, 'Nothing going off soon');
  });
}
