/* Helper, not on class diagram · tests for KitchenView and its parts (they need a page): picks shared by two screens, a redraw that keeps the screen, and the food card */
import { KitchenView } from '../views/KitchenView.js';
import { cookPicks } from '../views/parts/cook-picks.js';
import { CUPBOARD_SHELVES, placeText, sceneGeometry } from '../views/parts/kitchen-layout.js';
import { h } from '../../../../../core/dom.js';
import { on } from '../../../../../core/event-bus.js';
import { assert, deepEqual, equal } from '../../../../../tools/assert.js';

const card = { icon: 'milk', title: 'Milk', type: 'Dairy', qty: '1 l', expiry: 'Tomorrow', days: 1, barPct: 8, locationId: 'loc-door', portion: '100 ml, 50 kcal', macros: [{ label: 'Protein', value: '3.5 g' }], extras: [], eat: '100 ml' };
const tile = (familyId, locationId, more = {}) => ({ id: `${familyId}@${locationId}`, familyId, locationId, icon: 'milk', label: 'Milk', count: 1, batchIds: [`${familyId}-1`], goingOff: false, card, ...more });
const scene = (place, more = {}) => ({
  place,
  places: { 'loc-door': 'Fridge door', 'loc-shelf1': 'Dry food' },
  tiles: [tile('fam-milk', 'loc-door'), tile('fam-rice', 'loc-shelf1'), tile('fam-rice', 'loc-shelf2')],
  families: [{ familyId: 'fam-milk', familyName: 'Milk', iconName: 'milk' }, { familyId: 'fam-rice', familyName: 'Rice', iconName: 'rice' }],
  showCards: true, showMacros: true, showUndo: true, ...more,
});

/** Run test(open) with a phone in the page; open(scene) shows a KitchenView in it. Everything is removed afterwards. */
async function inAPhone(test, controller = null) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const views = [];
  cookPicks.clear();
  try {
    await test((sceneData) => {
      const view = new KitchenView(controller);
      phone.append(view.render());
      view.showKitchen([], sceneData);
      views.push(view);
      return view;
    });
  } finally {
    for (const view of views) view.destroy();
    cookPicks.clear();
    phone.remove();
  }
}
const button = (view, family) => view.el.querySelector(`[data-family="${family}"] button`);
const action = (view, n) => view.el.querySelectorAll('.pp-food-card .pp-pill-button')[n];
/** A finger's tap: the press can close an open card (behaviours.js) before the click lands */
function tap(el) {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, pointerType: 'touch' }));
  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch' }));
  el.click();
}

export function aTapOpensTheFoodsCardAndAnotherClosesIt() {
  return inAPhone((open) => {
    const view = open(scene('cupboard'));
    const card = () => view.el.querySelector('.pp-food-card');
    tap(button(view, 'fam-rice'));
    assert(card(), 'open');
    equal(cookPicks.list().length, 0, 'looking is not picking');
    tap(button(view, 'fam-rice'));
    equal(card(), null, 'closed, not opened again');
    tap(button(view, 'fam-rice'));
    assert(card(), 'and open again');
    tap(document.body);
    equal(card(), null, 'a tap elsewhere closes it');
    view.showKitchen([], scene('cupboard', { showCards: false }));
    tap(button(view, 'fam-rice'));
    deepEqual([card(), cookPicks.list()], [null, ['fam-rice']], 'food cards off: a tap picks');
  });
}

export function theCardsButtonsActOnTheFood() {
  const calls = [];
  const controller = { eatPortion: (id) => calls.push(['eat', id]), removeBatch: (id) => calls.push(['bin', id]) };
  return inAPhone((open) => {
    const view = open(scene('cupboard', { tiles: [tile('fam-rice', 'loc-shelf1', { count: 2, batchIds: ['urgent', 'later'] })] }));
    const press = (n) => {
      tap(button(view, 'fam-rice'));
      const { textContent } = action(view, n);
      tap(action(view, n));
      equal(view.el.querySelector('.pp-food-card'), null, 'done, so it closes');
      return textContent;
    };
    deepEqual([press(0), cookPicks.list()], ['Cook with this', ['fam-rice']]);
    deepEqual([press(0), cookPicks.list()], ["Don't cook with this", []]);
    deepEqual([press(1), press(2)], ['Eat 100 ml', 'Bin 1 of 2']);
    deepEqual(calls, [['eat', 'urgent'], ['bin', 'urgent']]);
  }, controller);
}

export function picksAreSharedByEveryKitchenScreen() {
  return inAPhone((open) => {
    const fridge = open(scene('fridge'));
    const cupboard = open(scene('cupboard'));
    const heard = [];
    const stop = on('inventory:picks-changed', (payload) => heard.push(payload.familyIds));
    button(cupboard, 'fam-rice').click();
    action(cupboard, 0).click();
    stop();
    deepEqual(heard, [['fam-rice']]);
    deepEqual(fridge.pickedFamilyIds, ['fam-rice']);
    equal(cupboard.el.querySelectorAll('.pp-pick-tick').length, 2, 'both places rice is kept get a tick');
    assert(fridge.el.querySelector('.pp-pickbar'), 'the other screen has the pick bar too');
    fridge.el.querySelector('.pp-pickbar-icon').click();
    equal(cupboard.el.querySelector('.pp-pickbar'), null, 'unpicked from the bar, gone everywhere');
    equal(button(cupboard, 'fam-rice').getAttribute('aria-pressed'), 'false');
  });
}

export function foodNoLongerInStockLeavesThePickBar() {
  return inAPhone((open) => {
    const view = open(scene('cupboard'));
    cookPicks.toggle('fam-milk');
    cookPicks.toggle('fam-rice');
    equal(view.el.querySelectorAll('.pp-pickbar-icon').length, 2);
    const all = scene('cupboard');
    view.showKitchen([], { ...all, families: all.families.slice(0, 1) });
    equal(view.el.querySelectorAll('.pp-pickbar-icon').length, 1);
  });
}

export function aRedrawKeepsTheScreenAndTheFocus() {
  return inAPhone((open) => {
    const view = open(scene('cupboard'));
    const zoom = view.el.querySelector('.pp-zoom');
    button(view, 'fam-rice').focus();
    view.showKitchen([], scene('cupboard'));
    equal(view.el.querySelector('.pp-zoom'), zoom, 'the same element, so it does not zoom again');
    equal(document.activeElement, button(view, 'fam-rice'));
  });
}

export function theFoodCardFollowsThePreferences() {
  return inAPhone((open) => {
    const view = open(scene('fridge'));
    view.selectedLocationId = 'loc-door';
    view.showFoodCard({ familyId: 'fam-milk' });
    const text = view.el.querySelector('.pp-food-card').textContent;
    assert(text.includes('Fridge door') && text.includes('Protein'), text);
    view.showKitchen([], scene('fridge', { showMacros: false }));
    equal(view.el.querySelector('.pp-food-card'), null, 'a redraw closes it');
    view.selectedLocationId = 'loc-door';
    view.showFoodCard({ familyId: 'fam-milk' });
    equal(view.el.querySelector('.pp-food-card').textContent.includes('Protein'), false, 'macro tracking off');
    view.showKitchen([], scene('fridge', { showCards: false }));
    view.selectedLocationId = 'loc-door';
    view.showFoodCard({ familyId: 'fam-milk' });
    equal(view.el.querySelector('.pp-food-card'), null, 'food cards off');
  });
}

export function theCupboardDoorCountsWhatIsInside() {
  return inAPhone((open) => {
    const view = open(scene('kitchen'));
    equal(view.el.querySelector('.pp-kitchen-cupboard-door').getAttribute('aria-label'), 'Open the cupboard, 2 foods inside');
    equal(view.el.querySelector('.pp-kitchen-unit-badge').textContent, 'Tap to open');
    const deep = Array.from({ length: 3 }, (_, i) => tile('fam-x' + i, CUPBOARD_SHELVES[5]));
    view.showKitchen([], scene('kitchen', { tiles: deep }));
    equal(view.el.querySelector('.pp-kitchen-unit-badge').textContent, '3 more inside');
  });
}

export function placesReadAsOnTheFoodCard() {
  const places = { 'loc-shelf1': 'Dry food', 'loc-shelf2': '', 'loc-f1': 'Fridge, shelf 1', 'loc-open1': 'Open shelf, left', 'loc-counter': 'Fruit bowl' };
  deepEqual(Object.keys(places).map((id) => placeText(id, places)), ['Cupboard, Dry food', 'Cupboard', 'Fridge, shelf 1', 'Open shelf', 'Fruit bowl']);
}

export function theSceneFitsThePhone() {
  const se = sceneGeometry(375, 667);
  deepEqual([se.top, se.bottom, se.floor, se.fridgeOrigin, se.cupboardOrigin], [78, 0, 82, '299px 451px', '203px 183px']);
  const tall = sceneGeometry(390, 844);
  deepEqual([tall.top, tall.bottom, tall.fridgeOrigin, tall.cupboardOrigin], [96, 97, '307px 531px', '211px 201px']);
}
