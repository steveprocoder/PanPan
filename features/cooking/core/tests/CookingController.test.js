/* Helper, not on class diagram · tests for CookingController: the modes, starting, reusing and ending a session, moving through the steps, step timers and their alert, and finishing */
import { cookingSession } from '../services/cooking-session.js';
import { modes } from '../modes.js';
import { aTick, cookingKit } from './cooking-kit.js';
import { assert, deepEqual, equal, rejects } from '../../../../tools/assert.js';

/** A controller on Cook with phone, with what its view was last shown */
async function cooking(kit, recipeId, servings = 2) {
  const controller = kit.controller();
  const shown = {};
  controller.attach(Object.fromEntries(['showStep', 'showProgress', 'showStepIngredients', 'showTimer', 'showLogMealPrompt'].map((name) => [name, (...args) => {
    if (name === 'showStep') delete shown.showTimer;
    shown[name] = args;
  }])));
  const recipe = await kit.recipe(recipeId);
  const session = await controller.startPhoneCooking(recipe, servings);
  await controller.enter({ screen: 'steps' });
  return { controller, shown, session, recipe };
}
/** Go to the first step that has a timer */
function toATimer({ controller, session }) {
  while (!session.getCurrentStep().hasTimer() && controller.nextStep());
  return session.getCurrentStep();
}

export async function onlyModesWithAScreenAreListed() {
  const kit = await cookingKit();
  deepEqual(kit.controller().listModes(), ['phone']);
  deepEqual(kit.controller({ hasRoute: () => true }).listModes(), ['phone', 'ar', 'headset'], 'in registry order');
  deepEqual(modes.map((mode) => mode.id), ['phone', 'ar', 'headset']);
  const calls = [];
  const controller = kit.controller();
  controller.attach({ showModes: (ids, scene) => calls.push([ids, scene.title, scene.meta, scene.hero.length]), showModeUnavailable: (id) => calls.push(id) });
  await controller.enter({ screen: 'modes', recipe: await kit.recipe(), servings: 3 });
  deepEqual(calls, [[['phone'], 'Chicken tomato pasta', 'Serves 3 · 30 min', 4], 'ar', 'headset']);
}

export async function startingMakesASessionAndOpensThePhoneMode() {
  const kit = await cookingKit();
  const recipe = await kit.recipe();
  const session = await kit.controller().startPhoneCooking(recipe, 4);
  deepEqual([session.recipeId, session.servings, session.currentStepIndex, session.guidanceMode, session.status], [recipe.recipeId, 4, 0, 'phone', 'active']);
  deepEqual(session.validate(), []);
  deepEqual(kit.opened, [session]);
  equal(cookingSession.current, session);
  kit.done();
}

export async function theSameRecipeGoesOnWithItsTimers() {
  const kit = await cookingKit();
  const first = await cooking(kit);
  toATimer(first);
  const timer = first.controller.startStepTimer();
  const again = await kit.controller().startPhoneCooking(await kit.recipe(), 3);
  equal(again, first.session);
  deepEqual([again.currentStepIndex, again.servings, timer.status, again.timers.length], [0, 3, 'running', 1]);
  const other = await kit.controller().startPhoneCooking(await kit.recipe('rec-banana-pancakes'), 2);
  assert(other !== first.session);
  deepEqual([timer.status, other.timers.length], ['cancelled', 0], 'another recipe ends it');
  kit.done();
}

export async function stepsMoveAndShow() {
  const kit = await cookingKit();
  const { controller, shown, recipe } = await cooking(kit);
  const total = recipe.getSteps().length;
  deepEqual(shown.showProgress, [1, total]);
  equal(controller.previousStep(), false);
  equal(controller.nextStep(), true);
  deepEqual(shown.showProgress, [2, total]);
  equal(shown.showStep[0].stepNumber, 2);
  shown.showStep[1].actions.goToStep(total);
  deepEqual(shown.showProgress, [total, total]);
  equal(controller.nextStep(), false, 'the last step');
  shown.showStep[1].actions.goToStep(1);
  deepEqual(shown.showProgress, [1, total]);
  kit.done();
}

export async function aStepsFoodIsScaled() {
  const kit = await cookingKit();
  const { controller, shown, session } = await cooking(kit, undefined, 4);
  while (!shown.showStepIngredients[0].some((ingredient) => ingredient.itemId === 'item-pasta-penne') && controller.nextStep());
  const [items] = shown.showStepIngredients;
  const pasta = items.find((ingredient) => ingredient.itemId === 'item-pasta-penne');
  deepEqual(shown.showStep[1].amounts[pasta.ingredientId], { icon: 'pasta', text: '400 g' });
  equal(session.servings, 4);
  kit.done();
}

export async function aStepTimerStartsPausesResumesAndCancels() {
  const kit = await cookingKit();
  const run = await cooking(kit);
  const { controller, shown, session } = run;
  const step = toATimer(run);
  const idle = shown.showTimer[0];
  deepEqual([idle.status, idle.remainingSeconds, session.timers.length], ['idle', step.timerSeconds, 0], 'shown before it is started, not kept');
  const timer = controller.startStepTimer();
  equal(controller.startStepTimer(), timer, 'a second tap keeps the one that runs');
  deepEqual([timer.status, timer.durationSeconds, timer.stepId, session.timers.length], ['running', step.timerSeconds, step.stepId, 1]);
  kit.clock.ms += 10000;
  const { actions } = shown.showStep[1];
  actions.pauseTimer();
  deepEqual([shown.showTimer[0], timer.status, timer.remainingSeconds], [timer, 'paused', step.timerSeconds - 10]);
  actions.resumeTimer();
  equal(timer.status, 'running');
  actions.cancelTimer();
  deepEqual([timer.status, session.timers.length, shown.showTimer[0].status], ['cancelled', 0, 'idle']);
  kit.done();
}

export async function aTimerOnAnotherStepIsListed() {
  const kit = await cookingKit();
  const run = await cooking(kit);
  const step = toATimer(run);
  const timer = run.controller.startStepTimer();
  deepEqual(run.shown.showStep[1].timers, [], 'not on its own step');
  run.controller.previousStep() || run.controller.nextStep();
  deepEqual(run.shown.showStep[1].timers, [{ timerId: timer.timerId, stepNumber: step.stepNumber, status: 'running', remainingSeconds: step.timerSeconds }]);
  kit.done();
}

export async function aStepWithNoTimeHasNoTimer() {
  const kit = await cookingKit();
  const { controller, shown, session } = await cooking(kit);
  while (session.getCurrentStep().hasTimer() && controller.nextStep());
  deepEqual([shown.showTimer, controller.startStepTimer(), session.timers.length], [undefined, null, 0]);
  kit.done();
}

export async function aTimerThatRunsOutAlertsAlsoWhenItsScreenHasClosed() {
  const kit = await cookingKit();
  const run = await cooking(kit);
  const step = toATimer(run);
  const timer = run.controller.startStepTimer();
  run.controller.leave();
  run.controller.attach(null);
  kit.clock.ms += step.timerSeconds * 1000;
  await aTick();
  equal(timer.status, 'done');
  deepEqual(kit.sent.map(({ kind, title }) => [kind, title]), [['timer', 'Time’s up']]);
  assert(kit.sent[0].text.startsWith(`Step ${step.stepNumber}: `));
  await aTick();
  equal(kit.sent.length, 1, 'once');
  kit.done();
}

export async function finishingTakesTheFoodOnceOrNotAtAll() {
  const kit = await cookingKit();
  const taken = [];
  const inventory = { consumeForRecipe: async (session) => { taken.push(session); return true; } };
  for (const [updateInventory, times] of [[true, 1], [false, 0]]) {
    taken.length = 0;
    const controller = kit.controller({ inventory });
    const shown = [];
    controller.attach({ showLogMealPrompt: (session) => shown.push(session) });
    const session = await controller.startPhoneCooking(await kit.recipe(), 2);
    while (!session.getCurrentStep().hasTimer() && session.nextStep());
    const timer = controller.startStepTimer();
    await Promise.all([controller.completeSession(updateInventory), controller.completeSession(updateInventory)]);
    deepEqual([taken.length, session.status, timer.status, shown.length], [times, 'done', 'cancelled', 1]);
    deepEqual([controller.nextStep(), controller.startStepTimer()], [false, null], 'it is over');
  }
  const next = await kit.controller().startPhoneCooking(await kit.recipe(), 2);
  equal(next.status, 'active', 'cooking it again is a new session');
  kit.done();
}

export async function doneCanBeTappedAgainWhenItCouldNotBeSaved() {
  const kit = await cookingKit();
  let fails = true;
  const inventory = { consumeForRecipe: async () => { if (fails) throw new Error('No connection'); return true; } };
  const controller = kit.controller({ inventory });
  const shown = [];
  controller.attach({ showLogMealPrompt: (...args) => shown.push(args) });
  const session = await controller.startPhoneCooking(await kit.recipe(), 2);
  while (!session.getCurrentStep().hasTimer() && session.nextStep());
  const timer = controller.startStepTimer();
  await rejects(() => controller.completeSession(true));
  deepEqual([session.status, timer.status, shown.length], ['active', 'running', 0], 'nothing has ended');
  fails = false;
  await controller.completeSession(true);
  deepEqual([session.status, timer.status, shown], ['done', 'cancelled', [[session, { tookFood: true }]]]);
  kit.done();
}

export async function openingTheRecipeAgainGoesOnAtItsStep() {
  const kit = await cookingKit();
  const { controller } = await cooking(kit);
  controller.nextStep();
  controller.nextStep();
  equal((await kit.controller().startPhoneCooking(await kit.recipe(), 2)).currentStepIndex, 2);
  equal((await kit.controller().startPhoneCooking(await kit.recipe('rec-banana-pancakes'), 2)).currentStepIndex, 0);
  kit.done();
}
