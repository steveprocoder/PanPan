/* Helper, not on class diagram · tests for How to cook and Cook with phone on a page (they need one): AR faded, and a whole recipe from step 1 to Meal done with its timers, and logging what you ate */
import { h } from '../../../../core/dom.js';
import { CookingView } from '../../modes/phone/views/CookingView.js';
import { CookModeView } from '../views/CookModeView.js';
import { MacroController } from '../../../macros/index.js';
import { today } from '../../../../core/util/dates.js';
import { aTick, cookingKit } from './cooking-kit.js';
import { assert, deepEqual, equal, throws } from '../../../../tools/assert.js';

async function onScreen(View, test, { params = {}, start = true, servings = 2, change = (recipe) => recipe, prepare = () => {} } = {}) {
  const kit = await cookingKit();
  await prepare(kit.repository);
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const controller = kit.controller();
  const recipe = change(await kit.recipe());
  if (start) await controller.startPhoneCooking(recipe, servings);
  const macros = new MacroController({ repository: kit.repository });
  const view = new View(controller, { macros });
  controller.attach(view);
  phone.append(view.render());
  const press = (label) => {
    const button = [...view.el.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === label || b.textContent === label);
    if (!button) throw new Error(`No button '${label}'`);
    button.focus();
    button.click();
  };
  try {
    await controller.enter({ ...params, ...(params.screen === 'modes' ? { recipe, servings: 3 } : {}) });
    await test({ ...kit, view, el: view.el, controller, press, recipe, phone });
  } finally {
    view.destroy();
    phone.remove();
    kit.done();
  }
}
const cook = (test, more) => onScreen(CookingView, test, { ...more, params: { screen: 'steps' } });
const settle = () => new Promise((resolve) => { setTimeout(resolve, 60); });

export async function arIsFadedAndThePhoneIsReady() {
  await onScreen(CookModeView, async ({ el, press, opened }) => {
    equal(el.querySelector('h1').textContent, 'Chicken tomato pasta');
    equal(el.querySelector('.pp-mode-meta').textContent, 'Serves 3 · 30 min');
    const [ar, phone] = el.querySelectorAll('.pp-mode-button');
    deepEqual([ar.textContent, ar.disabled, phone.textContent, phone.disabled], ['Cook with AR', true, 'Cook with phone', false]);
    equal(el.querySelector('#' + ar.getAttribute('aria-describedby')).textContent, 'AR isn’t ready on this phone. Cook with your phone instead.');
    equal(el.querySelectorAll('.pp-mode-note').length, 1, 'the headset has no button here');
    press('Cook with phone');
    await settle();
    deepEqual(opened.map((session) => session.servings), [3]);
  }, { params: { screen: 'modes' }, start: false });
}

export async function aRecipeFromStepOneToMealDone() {
  await cook(async ({ el, press, repository }) => {
    const text = (selector) => el.querySelector(selector).textContent;
    const buttons = () => [...el.querySelectorAll('.pp-receipt-actions button')].map((button) => [button.textContent, button.disabled]);
    deepEqual([text('.pp-steps-number'), text('.pp-steps-text')], ['1', 'Boil the pasta for 10 minutes.']);
    deepEqual(buttons(), [['Back', true], ['Next', false]]);
    deepEqual([...el.querySelectorAll('.pp-steps-chip')].map((chip) => chip.textContent), ['200 g']);
    const dots = () => [...el.querySelectorAll('.pp-steps-dot')].map((dot) => dot.className.split(' ')[1] ?? '');
    deepEqual(dots(), ['is-now', '', '', '']);
    press('Next');
    deepEqual([dots(), text('.pp-steps-number'), el.querySelector('.pp-timer')], [['is-done', 'is-now', '', ''], '2', null], 'no time in step 2');
    press('Back one step');
    equal(text('.pp-steps-number'), '1');
    for (let i = 0; i < 3; i += 1) press('Next');
    deepEqual(buttons(), [['Back', false], ['Done', false]]);
    press('Done');
    await settle();
    deepEqual(buttons(), [['Back', false], ['Done', false]], 'the second tap of a double tap on Next');
    await new Promise((resolve) => { setTimeout(resolve, 520); });
    press('Done');
    await settle();
    equal(text('.pp-meal-enjoy'), 'Enjoy!What you used has come out of your kitchen.');
    equal(document.activeElement.textContent, 'Log it');
    equal(el.querySelector('.pp-steps-card'), null);
    const { batches } = await repository.loadInventory();
    equal(batches.find((batch) => batch.batchId === 'batch-006').amount, 300, '200 g of the pasta has gone');
  });
}

export async function aTimersButtonsStayWhileItTicks() {
  await cook(async ({ el, press, clock }) => {
    const time = () => el.querySelector('.pp-timer-time').textContent;
    equal(time(), '10:00');
    equal(el.querySelector('.pp-timer').getAttribute('aria-label'), 'Timer for step 1');
    equal(el.querySelector('.pp-timer .pp-mock'), null, 'nothing is faked until it runs');
    press('Start the timer');
    const pause = el.querySelector('[aria-label="Pause the timer"]');
    equal(document.activeElement, pause, 'the focus moves to the button that takes its place');
    assert(el.querySelector('.pp-timer .pp-mock'));
    clock.ms += 60000;
    await aTick();
    deepEqual([time(), el.querySelector('.pp-timer-bar > span').style.width, el.querySelector('[aria-label="Pause the timer"]') === pause], ['9:00', '90%', true]);
    press('Pause the timer');
    clock.ms += 60000;
    await aTick();
    equal(time(), '9:00');
    press('Resume the timer');
    press('Cancel the timer');
    deepEqual([time(), el.querySelectorAll('.pp-timer [aria-label="Start the timer"]').length], ['10:00', 1]);
  });
}

export async function aTimerLeftRunningIsAChipThatGoesToItsStep() {
  await cook(async ({ el, press, clock }) => {
    press('Start the timer');
    press('Next');
    const chip = () => el.querySelector('.pp-steps-other');
    equal(chip().textContent, 'Step 1 · 10:00');
    clock.ms += 5000;
    await aTick();
    equal(chip().textContent, 'Step 1 · 9:55');
    clock.ms += 600000;
    await aTick();
    equal(chip().textContent, 'Step 1 · done');
    press('Go to step 1, its timer');
    deepEqual([el.querySelector('.pp-steps-number').textContent, chip(), el.querySelectorAll('.pp-timer.is-done').length], ['1', null, 1]);
    press('Clear the timer');
    equal(el.querySelectorAll('.pp-timer [aria-label="Start the timer"]').length, 1);
  });
}

export async function aTimerOnScreenTurnsDoneWhenItsTimeIsUp() {
  await cook(async ({ el, press, clock, sent }) => {
    press('Start the timer');
    clock.ms += 600000;
    await aTick();
    deepEqual([el.querySelector('.pp-timer-time').textContent, el.querySelectorAll('.pp-timer.is-done').length, sent.length], ['0:00', 1, 1]);
  });
}

/** Straight to Meal done */
const finish = async ({ controller }) => {
  await controller.completeSession(true);
  await settle();
};
const portion = (el) => [el.querySelector('.pp-step-label').textContent, el.querySelector('.pp-step-val').textContent, el.querySelector('.pp-meal-line')?.textContent ?? null, el.querySelector('.pp-meal-save').textContent];
const mealsOf = async (repository) => (await repository.loadNutritionLog('user-1')).entries.filter((entry) => entry.sessionId);

export async function mealDoneLogsWhatYouAteOnce() {
  await cook(async (kit) => {
    const { el, press, repository, phone, controller, recipe } = kit;
    await finish(kit);
    equal(el.dataset.screenLabel, 'Meal done');
    equal(el.querySelector('h1').textContent, 'Chicken tomato pasta');
    deepEqual(portion(el), ['You made 2 portions', '1 portion', '691 kcal · P 55 g · C 85 g · F 10 g', 'Log it']);
    press('More');
    await settle();
    deepEqual(portion(el).slice(1, 3), ['1½ portions', '1036 kcal · P 83 g · C 127 g · F 15 g']);
    press('More');
    press('More');
    equal(el.querySelector('[aria-label="More"]').disabled, true, 'no more than all of them');
    press('Less');
    press('Less');
    await settle();
    const before = (await repository.loadInventory()).batches.map((batch) => batch.amount);
    press('Log it');
    press('Log it');
    await settle();
    deepEqual((await repository.loadInventory()).batches.map((batch) => batch.amount), [...before, 1], 'nothing more leaves the kitchen, and the other portion is a tub');
    equal(el.querySelector('[role="status"]').textContent, 'Logged 1 portion on today’s macros. 1 tub of meal prep in the fridge, good for 3 days.');
    deepEqual([...el.querySelectorAll('.pp-receipt-actions button')].map((button) => button.textContent), ['Home', 'My Macros']);
    deepEqual([...el.querySelectorAll('.pp-step-btn')].map((button) => button.disabled), [true, true]);
    assert(phone.querySelector(':scope > .pp-toast').textContent.startsWith('Added chicken tomato pasta to your calories for today1 portion · 691 kcal'), 'on the phone, so it stays when My Macros opens');
    await controller.resume();
    equal(el.querySelectorAll('[role="status"].pp-meal-saved').length, 1, 'coming back changes nothing');
    const meals = await mealsOf(repository);
    deepEqual(meals.map((entry) => [entry.description, entry.recipeId, entry.eatenAt.slice(0, 10), entry.estimateStatus]), [['Chicken tomato pasta', recipe.recipeId, today(), 'complete']]);
  });
}

export async function eatingNoneLogsNothing() {
  await cook(async (kit) => {
    await finish(kit);
    const { el, press, repository } = kit;
    press('Less');
    press('Less');
    await settle();
    deepEqual([portion(el), el.querySelector('[aria-label="Less"]').disabled], [['You made 1 portion', 'None', null, 'Done'], true]);
    press('Don’t keep');
    press('Done');
    await settle();
    equal(el.querySelector('[role="status"]').textContent, 'All done.');
    equal((await mealsOf(repository)).length, 0);
  }, { servings: 1 });
}

export async function withMacroTrackingOffThereAreNoMacros() {
  const prepare = async (repository) => {
    const profile = await repository.loadUserProfile('user-1');
    profile.macroTrackingEnabled = false;
    await repository.saveUserProfile(profile);
  };
  await cook(async (kit) => {
    await finish(kit);
    const { el, press, repository } = kit;
    deepEqual(portion(el), ['You made 2 portions', '1 portion', null, 'Done']);
    press('Don’t keep');
    press('Done');
    await settle();
    equal(el.querySelector('[role="status"]').textContent, 'All done.');
    deepEqual([...el.querySelectorAll('.pp-receipt-actions button')].map((button) => button.textContent), ['Home']);
    equal((await mealsOf(repository)).length, 0);
  }, { prepare });
}

export async function anUnknownAmountIsSaidNotCountedAsZero() {
  const change = (recipe) => {
    Object.assign(recipe.ingredients[0], { gramsKnown: false, baseGrams: null });
    return recipe;
  };
  await cook(async (kit) => {
    await finish(kit);
    const { el, press, repository } = kit;
    equal(el.querySelector('.pp-meal-card').lastChild.textContent, 'Some values are missing, so the real total is higher.');
    press('Log it');
    await settle();
    equal((await mealsOf(repository))[0].estimateStatus, 'incomplete');
  }, { change });
}

export async function theRestIsKeptWhereYouSay() {
  await cook(async (kit) => {
    await finish(kit);
    const { el, press, repository } = kit;
    const prep = el.querySelector('.pp-meal-prep');
    const chosen = () => prep.querySelector('[aria-checked="true"]').textContent;
    deepEqual([prep.querySelector('.pp-meal-prep-head').textContent, chosen()], ['Meal prep3 portions left. Keep them as meal prep?', 'Fridge3 days']);
    press('Freezer1 month');
    equal(chosen(), 'Freezer1 month');
    for (let i = 0; i < 6; i += 1) press('More');
    equal(prep.hidden, true, 'all eaten');
    for (let i = 0; i < 4; i += 1) press('Less');
    await settle();
    equal(prep.hidden, false);
    press('Log it');
    await settle();
    equal(el.querySelector('[role="status"]').textContent, 'Logged 2 portions on today’s macros. 2 tubs of meal prep in the freezer, good for a month.');
    equal(el.querySelector('.pp-meal-prep'), null);
    equal((await repository.loadInventory()).getActiveBatches().filter((batch) => batch.itemId.startsWith('item-prep-cook')).length, 2);
  }, { servings: 4 });
}

export async function tubsThatCantBeSavedCanBeTriedAgainWithoutLoggingTwice() {
  await cook(async (kit) => {
    await finish(kit);
    const { el, press, repository } = kit;
    const { save } = repository.source;
    repository.source.save = function (collection, record) {
      if (collection === 'foodBatches') throw new Error('offline');
      return save.call(this, collection, record);
    };
    const quiet = (event) => event.preventDefault();
    window.addEventListener('unhandledrejection', quiet);
    press('Log it');
    await settle();
    repository.source.save = save;
    deepEqual([el.querySelector('.pp-meal-save').textContent, el.querySelector('[aria-label="Less"]').disabled, el.querySelector('[role="status"]')], ['Done', true, null]);
    press('Done');
    await settle();
    window.removeEventListener('unhandledrejection', quiet);
    equal(el.querySelector('[role="status"]').textContent, 'Logged 1 portion on today’s macros. 1 tub of meal prep in the fridge, good for 3 days.');
    equal((await mealsOf(repository)).length, 1);
  });
}

export async function videosComeLater() {
  await cook(async ({ view }) => throws(() => view.showSourceReference('', 0), 'Phase 7'));
}
