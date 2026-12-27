/* Helper, not on class diagram · tests for changing food on screen (they need a page): dragging to the bin and plate, the message and history with Undo, Edit mode, moving food, and Add or edit food */
import { FoodFormView } from '../views/FoodFormView.js';
import { KitchenView } from '../views/KitchenView.js';
import { cookPicks } from '../views/parts/cook-picks.js';
import { editMode } from '../views/parts/edit-mode.js';
import { h } from '../../../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../../../tools/assert.js';

const tile = (family, locationId, batchIds = [`${family}-1`]) => ({ id: `fam-${family}@${locationId}`, familyId: `fam-${family}`, locationId, icon: family, label: family, count: batchIds.length, batchIds, goingOff: false, card: null });
const words = { icon: 'milk', name: 'Milk', time: '10:00', undoLabel: 'Undo eating milk at 10:00', text: 'Ate milk', sub: '100 ml', locationId: null };
const change = (transactionId, transactionType = 'plate', more = {}) => ({ transactionId, transactionType, reversed: false, occurredAt: new Date().toISOString(), getDescription: () => 'Ate', ...more });
const scene = (place, tiles, more = {}) => ({
  place, tiles, places: { 'loc-shelf1': 'Dry food', 'loc-counter': 'Fruit bowl' }, changes: { t1: words, t2: words },
  families: [...new Set(tiles.map((t) => t.familyId))].map((familyId) => ({ familyId, familyName: familyId, iconName: 'milk' })),
  showCards: false, showMacros: true, showUndo: true, renamePlace() {}, ...more,
});

async function inAPhone(test) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const calls = [];
  const call = (name) => async (...args) => { calls.push([name, ...args]); return true; };
  const controller = Object.fromEntries(['removeBatch', 'eatPortion', 'undo', 'editBatch', 'addItem', 'loadInventory'].map((name) => [name, call(name)]));
  const views = [];
  const open = (View) => {
    const view = new View(controller);
    phone.append(view.render());
    views.push(view);
    return view;
  };
  cookPicks.clear();
  editMode.stop();
  try {
    await test({ open, calls });
  } finally {
    for (const view of views) view.destroy();
    cookPicks.clear();
    editMode.stop();
    phone.remove();
  }
}
const food = (view, family) => view.el.querySelector(`[data-family="fam-${family}"] button`);
/** The test page has no stylesheet, so the bin and plate get their boxes here */
function target(view, name) {
  const el = view.el.querySelector(`.pp-drop-target.is-${name}`);
  el.getBoundingClientRect = () => (name === 'bin' ? new DOMRect(2000, 2000, 64, 76) : new DOMRect(1000, 1000, 62, 30));
  return el;
}
const soon = () => new Promise((resolve) => { setTimeout(resolve, 20); });
const middle = (el) => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
const point = (type, at, pointerType = 'mouse') => new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType, button: 0, ...at });

async function drag(from, at, pointerType) {
  from.dispatchEvent(point('pointerdown', middle(from), pointerType));
  window.dispatchEvent(point('pointermove', at, pointerType));
  await soon();
  window.dispatchEvent(point('pointerup', at, pointerType));
  await soon();
}

export function foodIsDraggedToTheBinAndThePlate() {
  return inAPhone(async ({ open, calls }) => {
    for (const place of ['kitchen', 'fridge', 'cupboard']) {
      const view = open(KitchenView);
      const at = { kitchen: 'loc-counter', fridge: 'loc-f1', cupboard: 'loc-shelf1' }[place];
      view.showKitchen([], scene(place, [tile('milk', at, ['urgent', 'later'])]));
      calls.length = 0;
      const [bin, plate] = [target(view, 'bin'), target(view, 'plate')];
      await drag(food(view, 'milk'), middle(bin));
      await drag(food(view, 'milk'), middle(plate));
      deepEqual(calls, [['removeBatch', 'urgent'], ['eatPortion', 'urgent']], place);
      equal(view.el.querySelector('.pp-drag-ghost'), null);
      equal(cookPicks.list().length, 0, 'a drag is not a pick');
    }
  });
}

export function aDragNeedsDistanceAndATarget() {
  return inAPhone(async ({ open, calls }) => {
    const view = open(KitchenView);
    view.showKitchen([], scene('kitchen', [tile('milk', 'loc-counter')]));
    target(view, 'bin');
    target(view, 'plate');
    const button = food(view, 'milk');
    const at = middle(button);
    const moved = (x, pointerType) => {
      button.dispatchEvent(point('pointerdown', at, pointerType));
      window.dispatchEvent(point('pointermove', { clientX: at.clientX + x, clientY: at.clientY }, pointerType));
      const dragging = Boolean(view.el.querySelector('.pp-drag-ghost'));
      window.dispatchEvent(point('pointercancel', at, pointerType));
      return dragging;
    };
    deepEqual([moved(5, 'mouse'), moved(7, 'mouse'), moved(13, 'touch'), moved(15, 'touch')], [false, true, false, true]);
    await drag(button, { clientX: at.clientX, clientY: at.clientY - 200 });
    equal(calls.length, 0, 'dropped on nothing');
    equal(button.classList.contains('is-lifted'), false);
  });
}

export function theBinCatchesFoodJustBesideItAndOpensItsLid() {
  return inAPhone(async ({ open, calls }) => {
    const view = open(KitchenView);
    view.showKitchen([], scene('kitchen', [tile('milk', 'loc-counter')]));
    const bin = target(view, 'bin');
    target(view, 'plate');
    const box = bin.getBoundingClientRect();
    const button = food(view, 'milk');
    button.dispatchEvent(point('pointerdown', middle(button)));
    window.dispatchEvent(point('pointermove', { clientX: box.right + 40, clientY: box.top + 30 }));
    deepEqual([bin.classList.contains('is-open'), bin.classList.contains('is-hot')], [true, false], 'near');
    window.dispatchEvent(point('pointermove', { clientX: box.right + 15, clientY: box.top + 30 }));
    equal(bin.classList.contains('is-hot'), true);
    window.dispatchEvent(point('pointerup', { clientX: box.right + 15, clientY: box.top + 30 }));
    await soon();
    deepEqual(calls.map(([name]) => name), ['removeBatch']);
    equal(view.el.querySelector('.pp-kitchen-drop-hint').hidden, true, 'the hint has done its job');
  });
}

export function aChangeIsSaidOnceWithUndo() {
  return inAPhone(({ open, calls }) => {
    const view = open(KitchenView);
    const show = (items, more) => {
      view.showKitchen([], scene('kitchen', [tile('milk', 'loc-counter')], more));
      view.showHistory(items);
    };
    const toast = () => view.el.querySelector('.pp-toast');
    show([change('t1')]);
    assert(toast().textContent.includes('Ate milk'));
    const first = toast();
    show([change('t1')]);
    equal(toast(), first, 'a redraw keeps it');
    toast().querySelector('button').click();
    deepEqual([calls, toast()], [[['undo', 't1']], null]);
    show([change('t2', 'bin')], { showUndo: false });
    equal(toast(), null, 'undo prompts are off');
    show([change('t2', 'edit')], { showUndo: false });
    assert(toast(), 'a saved edit is still said');
    show([change('t1', 'bin', { occurredAt: new Date(Date.now() - 4000).toISOString() })]);
    equal(toast(), null, 'old news');
  });
}

export function theHistoryListsChangesWithUndo() {
  return inAPhone(({ open, calls }) => {
    const view = open(KitchenView);
    const items = [change('t1', 'bin'), change('t2', 'plate', { reversed: true })];
    view.showKitchen([], scene('kitchen', [tile('milk', 'loc-counter')]));
    view.showHistory(items);
    const button = view.el.querySelector('.pp-kitchen-history');
    equal(button.querySelector('.pp-badge').textContent, '1', 'undone changes are not counted');
    button.click();
    equal(view.el.querySelectorAll('.pp-history-row').length, 2);
    equal(view.el.querySelectorAll('.pp-history-row.is-undone').length, 1);
    equal(view.el.querySelectorAll('.pp-history-undo').length, 1);
    view.el.querySelector('.pp-history-undo').click();
    deepEqual(calls, [['undo', 't1']]);
    view.showHistory([]);
    assert(view.el.querySelector('.pp-history-empty'));
    view.el.querySelector('[data-pp-dismiss]').click();
    equal(view.el.querySelector('.pp-history'), null);
  });
}

export function movingFoodKeepsToTheRoomOnAShelf() {
  return inAPhone(async ({ open, calls }) => {
    const view = open(KitchenView);
    const batches = ['milk-1', 'milk-2'].map((batchId) => ({ batchId, locationId: 'loc-shelf1' }));
    const full = ['apple', 'banana', 'lemon'].map((name) => tile(name, 'loc-counter'));
    editMode.startMoving('fam-milk@loc-shelf1');
    view.showKitchen(batches, scene('cupboard', [tile('milk', 'loc-shelf1', ['milk-1', 'milk-2']), ...full]));
    const shelf = (n) => view.el.querySelectorAll('.pp-cupboard-shelf')[n];
    equal(view.el.querySelector('.pp-edit-hint').textContent, 'Now tap the shelf it goes on');
    equal(food(view, 'milk').getAttribute('aria-pressed'), 'true', 'the food being moved is ticked');
    shelf(6).click();
    await soon();
    deepEqual([calls.length, editMode.moving], [0, 'fam-milk@loc-shelf1'], 'the fruit bowl holds 3');
    shelf(1).click();
    await soon();
    deepEqual(calls.map(([name, batch]) => [name, batch.batchId, batch.locationId]), [['editBatch', 'milk-1', 'loc-shelf2'], ['editBatch', 'milk-2', 'loc-shelf2']]);
    deepEqual([editMode.on, editMode.moving], [true, null]);
  });
}

export function shelvesAreRenamedInEditModeOnly() {
  return inAPhone(({ open }) => {
    const view = open(KitchenView);
    const renamed = [];
    cookPicks.toggle('fam-milk');
    view.showKitchen([], scene('cupboard', [tile('milk', 'loc-shelf1')], { renamePlace: (...args) => renamed.push(args) }));
    equal(view.el.querySelector('.pp-shelf-name-input'), null);
    assert(view.el.querySelector('.pp-pickbar'));
    const edit = view.el.querySelector('.pp-edit-row .pp-pill-button');
    edit.click();
    deepEqual([edit.textContent, edit.getAttribute('aria-pressed'), view.el.querySelectorAll('.pp-shelf-name-input').length], ['Done', 'true', 6]);
    equal(view.el.querySelector('.pp-pickbar'), null, 'no pick bar while editing');
    const input = view.el.querySelector('.pp-shelf-name-input');
    input.value = 'Pasta';
    input.dispatchEvent(new Event('change'));
    deepEqual(renamed, [['loc-shelf1', 'Pasta']]);
    edit.click();
    assert(view.el.querySelector('.pp-pickbar'), 'picks are kept');
  });
}

export function theFormDrawsWhatItHolds() {
  return inAPhone(async ({ open, calls }) => {
    const held = { chosen: false, opened: false };
    const form = {
      state: () => ({ title: 'Add food', saveText: 'Add', icon: 'milk', name: 'Milk', locationId: 'loc-door', places: { 'loc-door': 'Fridge door' }, amount: '1 l', canLess: false, canSave: held.chosen, when: 'Tomorrow', canSooner: true, canMove: false, canMacros: false, tileId: null, ...held }),
      search: () => [{ itemId: 'item-milk', icon: 'milk', label: 'Milk' }],
      pick() { held.chosen = true; },
      toggleOpened() { held.opened = !held.opened; },
      less() {}, more() {}, sooner() {}, later() {},
      values: () => ({ itemId: 'item-milk', amount: 1000, bestBefore: '2030-01-01', locationId: 'loc-door', opened: held.opened }),
    };
    const view = open(FoodFormView);
    view.showAddItemForm(form);
    const save = view.el.querySelector('.pp-food-form-save');
    equal(save.disabled, true, 'pick a food first');
    const input = view.el.querySelector('input');
    input.value = 'mi';
    input.dispatchEvent(new Event('input'));
    view.el.querySelector('.pp-suggest').click();
    equal(save.disabled, false);
    deepEqual([view.el.querySelector('input'), view.el.querySelector('.pp-step-btn').disabled, view.el.querySelector('.pp-food-form-more')], [null, true, null]);
    assert(view.el.querySelector('.pp-food-form-names').textContent.includes('Fridge door'));
    view.el.querySelector('.pp-switch').click();
    equal(view.el.querySelector('.pp-switch').getAttribute('aria-checked'), 'true');
    save.click();
    save.click();
    await soon();
    deepEqual(calls, [['addItem', 'item-milk', 1000, '2030-01-01', 'loc-door', true]], 'a double tap adds it once');
    view.showValidationErrors(['Say how much there is']);
    equal(view.el.querySelector('[role="alert"]').textContent, '!Say how much there is');
  });
}
