/* Helper, not on class diagram · tests for the Settings screen on a page (they need one): the switches, the daily goals, the stepper's ends, the watch, recipe requests, Forget, and Reset demo asking first */
import { SettingsController } from '../controllers/SettingsController.js';
import { SettingsView } from '../views/SettingsView.js';
import { MacroController, MacroGoalView } from '../../macros/index.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { h } from '../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const settle = (ms = 60) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function onSettings(test, { name = 'mock', account = null, logIn = null } = {}) {
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  let found;
  const engine = { name, notify: async () => true, pair: () => new Promise((resolve) => { found = resolve; }) };
  const controller = new SettingsController({ repository, engine, account, logIn });
  let restarts = 0;
  const view = new SettingsView(controller, { restart: () => { restarts += 1; }, goals: new MacroGoalView(new MacroController({ repository })) });
  controller.attach(view);
  phone.append(view.render());
  const byLabel = (label) => view.el.querySelector(`[aria-label="${label}"]`);
  try {
    await controller.enter();
    await test({
      el: view.el, controller, repository, byLabel, restarts: () => restarts, find: () => found(true), profile: () => repository.loadUserProfile('user-1'),
      press: async (label) => { byLabel(label).click(); await settle(); },
    });
  } finally {
    view.destroy();
    phone.remove();
  }
}

export async function everySwitchShowsAndSavesItsSetting() {
  await onSettings(async ({ byLabel, press, profile }) => {
    const on = (label) => byLabel(label).getAttribute('aria-checked');
    const rows = [['Animations', 'reducedMotion'], ['Food cards', 'foodCardsEnabled'], ['Undo pop-up', 'undoPromptEnabled'], ['Macro tracking', 'macroTrackingEnabled'], ['Use-soon notifications', 'notificationsEnabled']];
    for (const [label, key] of rows) {
      const before = (await profile())[key];
      equal(on(label), String(key === 'reducedMotion' ? !before : before), label);
      await press(label);
      equal((await profile())[key], !before, label);
      equal(on(label), String(key === 'reducedMotion' ? before : !before), `${label} after`);
    }
  });
}

export async function theStepperStopsAtOneAndSeven() {
  await onSettings(async ({ el, byLabel, press }) => {
    const text = () => el.querySelector('[aria-label="Alert period"] .pp-step-val').textContent;
    equal(text(), '3 days');
    for (let i = 0; i < 2; i += 1) await press('Fewer days');
    deepEqual([text(), byLabel('Fewer days').disabled], ['1 day', true]);
    for (let i = 0; i < 6; i += 1) await press('More days');
    deepEqual([text(), byLabel('More days').disabled, byLabel('Fewer days').disabled], ['7 days', true, false]);
  });
}

export async function theDailyGoalsAreThereWhileMacroTrackingIsOn() {
  await onSettings(async ({ el, byLabel, press, repository }) => {
    await settle();
    const box = el.querySelector('.pp-set-goals').parentElement;
    const values = () => [...el.querySelectorAll('.pp-set-goals .pp-step-val')].map((value) => value.textContent);
    const saved = async () => (await repository.loadMacroGoal('user-1')).getTargets().toJSON();
    deepEqual([box.hidden, values(), el.querySelector('.pp-set-goals').lastChild.textContent], [false, ['2000 kcal', '130 g', '230 g', '70 g'], 'Open My Macros']);
    byLabel('Calories goal up').focus();
    byLabel('Calories goal up').click();
    byLabel('Calories goal up').click();
    equal(document.activeElement, byLabel('Calories goal up'));
    await press('Protein goal down');
    await press('Carbs goal up');
    await press('Fat goal down');
    deepEqual(values(), ['2100 kcal', '125 g', '235 g', '65 g']);
    deepEqual(await saved(), { energyKcal: 2100, proteinGrams: 125, carbohydrateGrams: 235, fatGrams: 65 });
    for (let i = 0; i < 30; i += 1) byLabel('Calories goal down').click();
    for (let i = 0; i < 40; i += 1) byLabel('Fat goal up').click();
    await settle();
    deepEqual([values()[0], values()[3], (await saved()).energyKcal], ['800 kcal', '250 g', 800], 'no lower and no higher');
    await press('Macro tracking');
    equal(box.hidden, true);
  });
}

export async function theWatchSaysPairingThenShowsItsFace() {
  await onSettings(async ({ el, find }) => {
    const button = el.querySelector('.pp-set-pair');
    button.click();
    deepEqual([button.textContent, button.disabled], ['Pairing…', true]);
    find();
    await settle();
    deepEqual([button.textContent, button.disabled], ['Unpair watch', false]);
    assert(el.querySelector('.pp-watch').getAttribute('aria-label').startsWith('Watch alert: '));
    button.click();
    await settle();
    equal(button.textContent, 'Pair smartwatch');
    equal(el.querySelector('.pp-watch'), null);
  });
}

export async function pairingHidesWithNotificationsOffAndTheBadgeIsForTheMock() {
  await onSettings(async ({ el, press }) => {
    equal(el.querySelector('.pp-set-pairing .pp-mock').hidden, false);
    equal(el.querySelector('.pp-set-alerts').hidden, false);
    await press('Use-soon notifications');
    equal(el.querySelector('.pp-set-alerts').hidden, true);
    assert(el.querySelector('[aria-label="Alert period"]'), 'the period stays');
  });
  await onSettings(async ({ el }) => equal(el.querySelector('.pp-set-pairing .pp-mock').hidden, true), { name: 'browser' });
}

export async function theAccountCardIsThereWithAnAccountOnly() {
  await onSettings(async ({ el }) => equal([...el.querySelectorAll('.pp-set-card')].filter((card) => !card.hidden && card.textContent.includes('Log out')).length, 0));
  let fails = true;
  const account = { email: 'a@b.co', logOut: async () => { if (fails) throw new Error('No connection'); } };
  await onSettings(async ({ el, byLabel, restarts }) => {
    const card = [...el.querySelectorAll('.pp-set-card')].find((other) => other.textContent.includes('Log out'));
    deepEqual([card.hidden, card.textContent.includes('a@b.co')], [false, true]);
    assert(byLabel('Start again') && !byLabel('Reset demo'), 'real data is not a demo');
    card.querySelector('button').click();
    await settle();
    deepEqual([restarts(), card.textContent.includes('No connection')], [0, true], 'still logged in, and it says why');
    fails = false;
    card.querySelector('button').click();
    await settle();
    equal(restarts(), 1);
  }, { account });
}

export async function exploringOffersToLogIn() {
  let left = 0;
  await onSettings(async ({ el, byLabel, restarts }) => {
    const [card] = el.querySelectorAll('.pp-set-card');
    equal(card.hidden, false);
    assert(byLabel('Reset demo'), 'still the demo');
    const button = card.querySelector('button');
    equal(button.textContent, 'Log in');
    button.click();
    deepEqual([left, restarts()], [1, 1]);
  }, { logIn: () => { left += 1; } });
}

export async function resetAsksFirst() {
  await onSettings(async ({ el, press, profile, restarts }) => {
    await press('More days');
    await press('Reset demo');
    assert(el.querySelector('[role="dialog"][data-pp-popup]'));
    await press('Cancel');
    equal(el.querySelector('[role="dialog"]'), null);
    deepEqual([restarts(), (await profile()).expiryAlertDays], [0, 4]);
    await press('Reset demo');
    await press('Yes, reset');
    deepEqual([restarts(), (await profile()).expiryAlertDays], [1, 3]);
  });
}

export async function recipeRequestsAreAddedAndRemoved() {
  await onSettings(async ({ el, press, profile }) => {
    const box = el.querySelector('.pp-set-add input');
    const add = el.querySelector('.pp-set-add button');
    const rows = () => [...el.querySelectorAll('.pp-set-ask > span')].map((row) => row.textContent);
    equal(box.placeholder, 'Don’t mix fish and cheese');
    box.value = 'No mushrooms';
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await settle();
    box.value = '<b>Quick</b> meals';
    add.click();
    await settle();
    deepEqual([rows(), box.value, document.activeElement], [['No mushrooms', '<b>Quick</b> meals'], '', box], 'shown as text');
    await press('Remove No mushrooms');
    deepEqual([rows(), (await profile()).recipeRequests, document.activeElement], [['<b>Quick</b> meals'], ['<b>Quick</b> meals'], box]);
    for (let i = 0; i < 9; i += 1) { box.value = `Request ${i}`; add.click(); }
    await settle(200);
    deepEqual([rows().length, box.disabled, add.disabled, el.textContent.includes('That’s the most. Remove one first.')], [10, true, true, true]);
    await press('Remove Request 3');
    deepEqual([box.disabled, add.disabled, el.textContent.includes('That’s the most')], [false, false, false]);
  });
}

export async function whatPanPanHasLearnedCanBeForgotten() {
  await onSettings(async ({ el, press, byLabel, profile, controller, repository }) => {
    const says = (words) => assert(el.textContent.includes(`What PanPan has learned${words}Forget`), words);
    says('Nothing yet');
    equal(byLabel('Forget the recipes you turned down').disabled, true);
    const row = { title: 'Fish hash', familyIds: [], minutes: 25, reason: 'mix', at: '2026-01-01T10:00:00.000Z' };
    for (const [count, words] of [[1, '1 recipe you turned down'], [6, '6 recipes you turned down']]) {
      const mine = await profile();
      mine.recipeTurnedDown = Array(count).fill(row);
      await repository.saveUserProfile(mine);
      await controller.resume();
      says(words);
    }
    await press('Forget the recipes you turned down');
    says('Nothing yet');
    equal((await profile()).recipeTurnedDown.length, 0);
  });
}
