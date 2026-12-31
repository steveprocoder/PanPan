/* Helper, not on class diagram · tests for the Home screen on a page (they need one): the chips, the list bubble, the macros button, and a new summary on each event until Home closes */
import { HomeView } from '../views/HomeView.js';
import { emit } from '../../../core/event-bus.js';
import { h } from '../../../core/dom.js';
import { deepEqual, equal } from '../../../tools/assert.js';

function onHome(test) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  let refreshes = 0;
  const view = new HomeView({ refreshSummary: () => { refreshes += 1; } });
  phone.append(view.render());
  try {
    test({ view, el: view.el, refreshes: () => refreshes, labels: () => [...view.el.querySelectorAll('.pp-home-btn')].map((button) => button.textContent) });
  } finally {
    view.destroy();
    phone.remove();
  }
}
const food = (count) => [Array.from({ length: count }, (_, i) => ({ batchId: `b${i}` })), { days: count === 1 ? 1 : 3, icons: Array(count).fill('milk') }];

export function theChipShowsThreeFoodsAndTheCount() {
  onHome(({ view, el }) => {
    equal(el.querySelector('.pp-home-strip').childElementCount, 0, 'hidden until there is food');
    view.showExpiringItems(...food(14));
    const chip = el.querySelector('.pp-home-soon');
    deepEqual([chip.getAttribute('aria-label'), chip.querySelectorAll('.pp-emoji').length, chip.querySelector('.pp-badge').textContent], ['14 foods go off within 3 days', 3, '14']);
    view.showExpiringItems(...food(1));
    equal(el.querySelector('.pp-home-soon'), chip, 'the same chip, so it keeps the focus');
    equal(chip.getAttribute('aria-label'), '1 food goes off within 1 day');
    view.showExpiringItems([]);
    equal(el.querySelector('.pp-home-strip').childElementCount, 0);
  });
}

export function theBubbleShowsForAListInProgressEvenWithNothingLeft() {
  onHome(({ view, el }) => {
    const label = () => el.querySelector('.pp-home-bubble')?.getAttribute('aria-label') ?? null;
    equal(label(), null);
    view.showActiveListIndicator(2);
    equal(label(), 'Shopping list in progress, 2 left to buy');
    view.showActiveListIndicator(0);
    equal(label(), 'Shopping list in progress, 0 left to buy');
    view.showActiveListIndicator(null);
    equal(label(), null);
  });
}

export function myMacrosHidesWhenTrackingIsOff() {
  onHome(({ view, labels }) => {
    equal(labels().length, 5);
    view.showNavigation({ macrosOn: false });
    deepEqual(labels(), ['My Kitchen', 'What Do I Cook?', 'Shopping Day', 'My Inventory']);
    view.showNavigation({ macrosOn: true });
    equal(labels().length, 5);
  });
}

export function todaysCaloriesAreTheFirstChip() {
  onHome(({ view, el }) => {
    view.showExpiringItems(...food(2));
    view.showMacroSummary({}, { kcal: 330, goal: 2000, share: 17, over: false });
    const chip = el.querySelector('.pp-home-strip').firstChild;
    deepEqual([chip.textContent, chip.getAttribute('aria-label')], ['330 / 2000', 'Today 330 of 2000 kcal. Open My Macros']);
    const bar = () => chip.querySelector('.pp-home-meter > span').style;
    deepEqual([bar().width, bar().background], ['17%', 'var(--caramel)']);
    view.showMacroSummary({}, { kcal: 2120, goal: 2000, share: 100, over: true });
    equal(el.querySelector('.pp-home-strip').firstChild, chip, 'the same chip, so it keeps the focus');
    deepEqual([bar().width, bar().background], ['100%', 'var(--tomato)']);
    view.showMacroSummary(null, null);
    equal(el.querySelector('.pp-home-strip').childElementCount, 1, 'only the food to use soon');
  });
}

export function eachChangeAsksForANewSummaryUntilHomeCloses() {
  onHome(({ view, refreshes }) => {
    for (const name of ['inventory:changed', 'shopping:changed', 'macros:changed', 'settings:changed']) emit(name, {});
    equal(refreshes(), 4);
    view.destroy();
    emit('inventory:changed', {});
    equal(refreshes(), 4);
  });
}
