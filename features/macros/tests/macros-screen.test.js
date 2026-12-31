/* Helper, not on class diagram · tests for My Macros on a page (they need one): what it draws, the cards under Search and Type, the eaten list, the message with Undo, the focus, and nothing after it closes */
import { MacroController } from '../controllers/MacroController.js';
import { MacroDashboardView } from '../views/MacroDashboardView.js';
import { repositoryFor } from './macros-kit.js';
import { h } from '../../../core/dom.js';
import { deepEqual, equal } from '../../../tools/assert.js';

const settle = (ms = 40) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function onScreen(test, options) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const controller = new MacroController({ repository: await repositoryFor(options) });
  const view = new MacroDashboardView(controller);
  controller.attach(view);
  phone.append(view.render());
  const button = (label) => [...phone.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === label);
  const press = async (label) => {
    button(label).click();
    await settle();
  };
  const type = (label, text) => {
    const input = phone.querySelector(`[aria-label="${label}"]`);
    input.value = text;
    input.dispatchEvent(new Event('input'));
    return input;
  };
  try {
    await controller.enter();
    await test({ phone, controller, view, button, press, type, card: () => phone.querySelector('.pp-log-card') });
  } finally {
    controller.leave();
    view.destroy();
    phone.remove();
  }
}

export async function theCardsAreInTheOrderOfTheDesign() {
  await onScreen(async ({ phone }) => {
    deepEqual([...phone.querySelector('.pp-screen-body').children].map((el) => el.classList[el.classList.length - 1]), ['pp-day-step', 'pp-macro-card', 'pp-meal-log', 'pp-week-card']);
    equal(phone.querySelector('.pp-macro-kcal').textContent, '330 / 2000 kcal1670 left');
    deepEqual([...phone.querySelectorAll('.pp-meter > span')].map((bar) => [bar.style.width, bar.style.background]),
      [['17%', 'var(--caramel)'], ['10%', 'var(--strawberry)'], ['26%', 'var(--butter)'], ['7%', 'var(--leaf)']]);
    deepEqual([...phone.querySelectorAll('.pp-add-row button')].map((b) => [b.textContent, b.getAttribute('aria-label')]),
      [['Search', 'Search for a food'], ['Type', 'Type in a food and its macros'], ['Scan', 'Scan a food label']]);
    equal(phone.querySelectorAll('.pp-week-day[aria-pressed="true"]').length, 1);
  });
}

export async function searchAndTypeCloseEachOther() {
  await onScreen(async ({ press, card, button, type }) => {
    await press('Search for a food');
    deepEqual([card().getAttribute('aria-label'), button('Search for a food').getAttribute('aria-pressed'), document.activeElement.placeholder], ['Search for a food', 'true', 'Search food']);
    await press('Type in a food and its macros');
    deepEqual([card().getAttribute('aria-label'), button('Search for a food').getAttribute('aria-pressed')], ['Type in a food', 'false']);
    await press('Type in a food and its macros');
    equal(card(), null, 'a second tap closes it');
    await press('Search for a food');
    const input = type('Search food to log', 'bana');
    equal(card().querySelector('.pp-suggest').className, 'pp-suggest is-top');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    equal(card().getAttribute('aria-label'), 'Log Banana', 'Enter picks the first');
    await press('Type in a food and its macros');
    equal(card().getAttribute('aria-label'), 'Type in a food', 'the food about to be added goes');
    await press('Not now');
    equal(card(), null);
  });
}

export async function typedFoodIsAddedAndCanBeUndone() {
  await onScreen(async ({ phone, press, type, button }) => {
    await press('Type in a food and its macros');
    equal(button('Add to today').disabled, true);
    type('Food name', 'toast');
    equal(button('Add to today').disabled, true, 'no calories yet');
    type('Calories', '99,6');
    equal(button('Add to today').disabled, false);
    await press('Add to today');
    equal(phone.querySelector('.pp-toast-text').innerText.replace(/\s+/g, ' '), 'Added toast to your calories for today 1 portion · 100 kcal');
    equal(phone.querySelectorAll('.pp-meal-item').length, 2);
    await press('Undo: Added toast to your calories for today');
    deepEqual([phone.querySelectorAll('.pp-meal-item').length, phone.querySelector('.pp-toast')], [1, null]);
  });
}

export async function howMuchKeepsTheFocusAndTheXRemoves() {
  await onScreen(async ({ phone, press, button }) => {
    await press('Cereal and milk, 1 bowl. Change how much');
    button('More').focus();
    await press('More');
    deepEqual([document.activeElement.getAttribute('aria-label'), phone.querySelector('.pp-meal-names').textContent], ['More', 'Cereal and milk1½ bowls · P 20 C 90 F 8']);
    equal(phone.querySelector('.pp-meal-open').getAttribute('aria-expanded'), 'true');
    await press('Remove Cereal and milk');
    equal(phone.querySelector('.pp-eaten-none').textContent, 'Nothing yet. Search, type or scan a food, drag one onto the plate, or finish a recipe.');
  });
}

export async function aFoodNobodyKnowsSaysSo() {
  await onScreen(async ({ phone, view }) => {
    view.mealLog.showPortionPicker('100 g', { icon: 'list', name: 'Mystery', per: '', mock: true, amount: '100 g', canLess: true });
    view.mealLog.showMissingNutritionPrompt(['nutrition']);
    equal(phone.querySelector('.pp-log-per').textContent, 'PanPan doesn’t know its macros, so they won’t countMock');
    view.showIncompleteTotalsNotice();
    equal(phone.querySelector('.pp-macro-card').lastChild.textContent, 'Some values are missing, so the real total is higher.');
  });
}

export async function closingTheScreenStopsIt() {
  await onScreen(async ({ controller, view }) => {
    controller.leave();
    view.destroy();
    await controller.resume(); // the log was still loading
  });
}

export async function typedFoodThatCouldNotBeSavedIsStillThere() {
  await onScreen(async ({ press, card, type, controller, phone }) => {
    await press('Type in a food and its macros');
    type('Food name', 'Toast');
    type('Calories', '200');
    const log = controller.logManualEntry;
    controller.logManualEntry = async () => { throw new Error('No connection'); };
    const quiet = (event) => event.preventDefault();
    addEventListener('unhandledrejection', quiet);
    await press('Add to today');
    removeEventListener('unhandledrejection', quiet);
    equal(card().querySelector('[aria-label="Food name"]').value, 'Toast');
    controller.logManualEntry = log;
    await press('Add to today');
    deepEqual([card(), phone.querySelector('.pp-eaten').textContent.includes('Toast')], [null, true]);
  });
}
