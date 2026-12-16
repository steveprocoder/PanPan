/* Helper, not on class diagram · tests for How to cook and Cook with phone on a page (they need one): AR faded, and a whole recipe from step 1 to "Enjoy!" with its timers */
import { h } from '../../../../core/dom.js';
import { CookingView } from '../../modes/phone/views/CookingView.js';
import { CookModeView } from '../views/CookModeView.js';
import { aTick, cookingKit } from './cooking-kit.js';
import { assert, deepEqual, equal, throws } from '../../../../tools/assert.js';

async function onScreen(View, test, { params = {}, start = true } = {}) {
  const kit = await cookingKit();
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const controller = kit.controller();
  const recipe = await kit.recipe();
  if (start) await controller.startPhoneCooking(recipe, 2);
  const view = new View(controller);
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
    await test({ ...kit, view, el: view.el, controller, press, recipe });
  } finally {
    view.destroy();
    phone.remove();
    kit.done();
  }
}
const cook = (test) => onScreen(CookingView, test, { params: { screen: 'steps' } });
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

export async function aRecipeFromStepOneToEnjoy() {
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
    equal(text('h2'), 'Enjoy!');
    equal(document.activeElement.textContent, 'Home');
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

export async function mealDoneAndVideosComeLater() {
  await cook(async ({ view }) => {
    throws(() => view.showLogMealPrompt({}), 'Phase 6');
    throws(() => view.showSourceReference('', 0), 'Phase 7');
  });
}
