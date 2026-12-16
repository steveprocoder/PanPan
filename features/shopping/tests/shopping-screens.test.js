/* Helper, not on class diagram · tests for Shopping Day and My List on a page (they need one): the tiles, the search and its chips, the buttons, and the list with its groups, ticks, packs and delete pop-up */
import { ShoppingListController } from '../controllers/ShoppingListController.js';
import { ShoppingListView } from '../views/ShoppingListView.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { router } from '../../../core/router.js';
import { h } from '../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const settle = (ms = 40) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** A shopping screen on seed data in a phone, with router.go recorded instead of followed */
async function onScreen(params, test) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const controller = new ShoppingListController({ repository });
  const view = new ShoppingListView(controller);
  controller.attach(view);
  phone.append(view.render());
  const went = [];
  router.go = async (...args) => went.push(args);
  try {
    await controller.enter(params);
    await test({ el: view.el, view, controller, repository, went });
  } finally {
    delete router.go;
    controller.leave();
    view.destroy();
    phone.remove();
  }
}
const row = (el, reason) => [...el.querySelectorAll(`[data-row="${reason}"] .pp-tile`)];
const type = (input, text) => {
  input.value = text;
  input.dispatchEvent(new Event('input'));
};
const key = (input, name) => input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
const buttonSaying = (el, text) => [...el.querySelectorAll('button')].find((button) => button.textContent.includes(text));

export async function shoppingDayShowsTheThreeRowsWithTheRunOutFoodPicked() {
  await onScreen({ screen: 'day' }, async ({ el }) => {
    equal(el.querySelector('.pp-screen-title').textContent, 'Shopping Day');
    deepEqual(row(el, 'ran-out').map((tile) => [tile.getAttribute('aria-label'), tile.getAttribute('aria-pressed')]), [['Honey, on the list', 'true'], ['Lemon, on the list', 'true']]);
    equal(row(el, 'running-low').length, 3);
    equal(row(el, 'going-off').length, 5);
    assert(row(el, 'going-off').every((tile) => tile.classList.contains('is-going-off') && tile.getAttribute('aria-label').includes('going off')), 'the glow, and words for it');
    equal(el.querySelectorAll('.pp-pick-tick').length, 2, 'a tick on each picked tile');
  });
}

export async function tappingATilePicksAndUnpicksItAndKeepsTheFocus() {
  await onScreen({ screen: 'day' }, async ({ el, controller }) => {
    const rice = () => row(el, 'running-low').find((tile) => tile.getAttribute('aria-label').startsWith('Rice'));
    rice().focus();
    rice().click();
    await settle();
    equal(rice().getAttribute('aria-pressed'), 'true');
    equal(document.activeElement, rice(), 'the focus stays on the food');
    equal((await controller.loadList()).entries.length, 3);
    rice().click();
    await settle();
    equal(rice().getAttribute('aria-pressed'), 'false');
    equal((await controller.loadList()).entries.length, 2);
  });
}

export async function theSearchAddsFoodAsChipsThatComeOff() {
  await onScreen({ screen: 'day' }, async ({ el }) => {
    const input = el.querySelector('input');
    const strip = el.querySelector('.pp-shop-strip');
    type(input, 'mil');
    equal(strip.getAttribute('aria-label'), 'Suggestions');
    assert(strip.firstChild.classList.contains('is-top') && strip.firstChild.textContent === 'Milk');
    key(input, 'Enter');
    await settle();
    equal(input.value, '');
    deepEqual([...strip.children].map((chip) => chip.getAttribute('aria-label')), ['Remove Milk']);
    type(input, 'kitchen foil');
    equal(strip.lastChild.getAttribute('aria-label'), 'Add kitchen foil without a picture');
    key(input, 'Enter');
    await settle();
    equal(strip.children.length, 2);
    equal(strip.lastChild.textContent, 'Kitchen foil×');
    type(input, 'x');
    key(input, 'Escape');
    equal(input.value, '', 'Escape clears');
    strip.firstChild.click();
    await settle();
    deepEqual([...strip.children].map((chip) => chip.textContent), ['Kitchen foil×']);
  });
}

export async function nothingPickedMeansNoListToMake() {
  await onScreen({ screen: 'day' }, async ({ el, went }) => {
    const make = () => buttonSaying(el, 'Make shopping list');
    equal(make().disabled, false);
    for (const label of ['Honey', 'Lemon']) {
      row(el, 'ran-out').find((tile) => tile.getAttribute('aria-label').startsWith(label)).click();
      await settle();
    }
    equal(make().disabled, true);
    buttonSaying(el, 'Scan receipt').click();
    buttonSaying(el, 'Old receipts').click();
    deepEqual(went.map(([name]) => name), ['scan-receipt', 'receipts']);
  });
}

export async function shoppingDayIsFadedWithOpenMyListWhileAListIsActive() {
  await onScreen({ screen: 'day' }, async ({ el, controller, went }) => {
    buttonSaying(el, 'Make shopping list').click();
    deepEqual(went, [['list', { make: true }]], 'one tap makes the list and opens it');
    await controller.enter({ screen: 'day', make: true });
    const picks = el.querySelector('.pp-shop-picks');
    assert(picks.classList.contains('is-locked') && picks.hasAttribute('inert'));
    assert(buttonSaying(el, 'Open my list').querySelector('.pp-dot'), 'the dot');
    equal(buttonSaying(el, 'Open my list').disabled, false);
  });
}

export async function holdingFoodShowsItsCard() {
  await onScreen({ screen: 'day' }, async ({ el }) => {
    const [tile] = row(el, 'going-off');
    tile.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
    await settle(320);
    assert(el.querySelector('.pp-food-card'), 'the card after a hold');
    tile.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', bubbles: true }));
    equal(el.querySelector('.pp-food-card'), null);
    tile.click();
    await settle();
    equal(tile.getAttribute('aria-pressed'), 'false', 'letting go is not a tap');
    const [honey] = row(el, 'ran-out');
    honey.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
    await settle(320);
    equal(el.querySelector('.pp-food-card'), null, 'food that has run out has no card');
    honey.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', bubbles: true }));
  });
}
