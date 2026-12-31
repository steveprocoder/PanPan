/* Helper, not on class diagram · tests for MacroController without a page: logging on the chosen day, search, portions, goals, recipes with an unknown amount, one log for a cooked meal, and a new account */
import { repositoryFor } from './macros-kit.js';
import { MacroController } from '../controllers/MacroController.js';
import { MacroValues } from '../models/MacroValues.js';
import { localTime } from '../services/daily-totals.js';
import { mealTypeAt } from '../services/meal-type.js';
import { emit, on } from '../../../core/event-bus.js';
import { addDays, today } from '../../../core/util/dates.js';
import { deepEqual, equal } from '../../../tools/assert.js';

/** A view that only remembers what it was last told */
function listener() {
  const told = {};
  const tell = (name) => (value, scene) => { told[name] = { value, scene }; };
  return {
    told, showDailySummary: (value, scene) => { told.notice = false; told.day = { value, scene }; }, showGoalProgress: (value, targets, scene) => { told.progress = { value, scene }; }, showWeeklyTrend: tell('week'),
    showIncompleteTotalsNotice: () => { told.notice = true; },
    mealLog: { showEntryEditor: (value, scene) => { Object.assign(told, { log: { value, scene }, about: null, prompt: null }); }, showPortionPicker: tell('about'), showMacroPreview: tell('preview'), showMissingNutritionPrompt: tell('prompt') },
  };
}

async function onMyMacros(test, options) {
  const repository = await repositoryFor(options);
  const controller = new MacroController({ repository });
  const view = listener();
  controller.attach(view);
  await controller.enter();
  try {
    await test({ controller, repository, told: view.told, actions: () => view.told.log.scene.actions, names: () => view.told.log.scene.rows.map((row) => row.name) });
  } finally {
    controller.leave();
  }
}
const settle = () => new Promise((resolve) => { setTimeout(resolve, 20); });

export async function theDayAndTheWeekReadAsInThePrototype() {
  await onMyMacros(async ({ told }) => {
    const { kcal, goal, left, over, rows } = told.progress.scene;
    deepEqual([kcal, goal, left, over, told.progress.scene.share], [330, 2000, '1670 left', false, 17]);
    deepEqual(rows.map((row) => row.text), ['13 / 130 g', '60 / 230 g', '5 / 70 g']);
    deepEqual([told.week.scene.average, told.week.scene.days.length, told.week.scene.days.map((day) => day.height)], ['Average 1414 kcal a day', 7, [30, 38, 35, 33, 36, 40, 7]]);
    deepEqual([told.day.scene.day, told.day.scene.canBack, told.day.scene.canForward, told.notice], ['Today', true, false, false]);
    const [row] = told.log.scene.rows;
    deepEqual([row.icon, row.name, row.meta, row.kcal, row.time], ['cereal', 'Cereal and milk', '1 bowl · P 13 C 60 F 5', '330 kcal', '08:10']);
  });
}

export async function theDayStepperStopsAtTodayAndSixDaysAgo() {
  await onMyMacros(async ({ told, names }) => {
    told.day.scene.earlier();
    deepEqual([told.day.scene.day, told.log.scene.addTo, told.week.scene.chosen], ['Yesterday', 'yesterday', 1]);
    deepEqual(names(), ['Cereal and milk', 'Chicken sandwich', 'Biscuits', 'Steak and chips'], 'earliest first');
    for (let i = 0; i < 9; i += 1) told.day.scene.earlier();
    deepEqual([told.week.scene.chosen, told.day.scene.canBack], [6, false]);
    equal(told.day.scene.day, new Date(`${addDays(today(), -6)}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }));
    told.week.scene.open(0);
    told.day.scene.later();
    equal(told.day.scene.day, 'Today');
  });
}

export async function aSearchedFoodIsAddedWithItsPortions() {
  await onMyMacros(async ({ told, actions, names, repository }) => {
    deepEqual(actions().search('bana').map(({ icon, label }) => [icon, label])[0], ['banana', 'Banana']);
    equal(actions().search('a').length, 4, 'at most four');
    actions().pick('item-banana');
    deepEqual([told.about.scene.per, told.about.scene.amount, told.about.scene.total], ['~107 kcal each', '×1', '107 kcal · P 1 g · C 24 g · F 0 g']);
    actions().moreOfIt();
    deepEqual([told.about.scene.amount, told.preview.value.getKnownValues().energyKcal], ['×1½', 160.5]);
    for (let i = 0; i < 30; i += 1) actions().moreOfIt();
    equal(told.about.scene.amount, '×10', 'at most ten');
    for (let i = 0; i < 30; i += 1) actions().lessOfIt();
    deepEqual([told.about.scene.amount, told.about.scene.canLess], ['×½', false]);
    actions().moreOfIt();
    await Promise.all([actions().add(), actions().add()]);
    equal(names().filter((name) => name === 'Banana').length, 1, 'two taps add it once');
    deepEqual([told.day.scene.message.icon, told.day.scene.message.text, told.day.scene.message.sub], ['banana', 'Added banana to your calories for today', '×1 · 107 kcal']);
    equal(told.about, null, 'the card closes');
    const [entry] = (await repository.loadNutritionLog('user-1')).entries.slice(-1);
    deepEqual([entry.itemId, entry.entrySource, entry.estimateStatus, entry.eatenAt.slice(0, 10), entry.mealType], ['item-banana', 'food', 'complete', today(), mealTypeAt(new Date())]);
    await told.day.scene.message.onUndo();
    await settle();
    deepEqual(names(), ['Cereal and milk'], 'undone');
  });
}

export async function aWeighedFoodIsPer100() {
  await onMyMacros(async ({ told, actions }) => {
    actions().pick('item-milk');
    deepEqual([told.about.scene.per, told.about.scene.amount], ['~50 kcal per 100 ml', '100 ml']);
    actions().drop();
    equal(told.about, null);
  });
}

export async function foodForAnEarlierDayIsLoggedAtNoon() {
  await onMyMacros(async ({ told, controller, repository }) => {
    told.day.scene.earlier();
    const entry = await controller.logFood('item-apple', 180);
    deepEqual([entry.eatenAt, entry.mealType, told.day.scene.message.text], [`${addDays(today(), -1)}T12:00:00`, 'lunch', 'Added apple to yesterday’s calories']);
    told.day.scene.earlier();
    await controller.logFood('item-apple', 180, 'breakfast');
    equal(told.day.scene.message.text, 'Added apple to that day’s calories');
    equal((await repository.loadNutritionLog('user-1')).entries.at(-1).mealType, 'breakfast', 'the caller can say which meal');
  });
}

export async function typedFoodNeedsANameAndCaloriesAndTakesAComma() {
  await onMyMacros(async ({ actions, told }) => {
    const read = (more) => actions().read({ name: ' toast ', energyKcal: '210,5', proteinGrams: '6.5', carbohydrateGrams: '', fatGrams: '', ...more });
    deepEqual(read(), { description: 'Toast', values: { energyKcal: 210.5, proteinGrams: 6.5, carbohydrateGrams: 0, fatGrams: 0 }, ready: true });
    deepEqual([read({ name: '  ' }).ready, read({ energyKcal: '0' }).ready, read({ energyKcal: '-5' }).ready, read({ fatGrams: 'x' }).ready], [false, false, false, false]);
    const kcal = (typed) => read({ energyKcal: typed }).values.energyKcal;
    deepEqual(['1,500', '1,500.5', '0,125', '1.500', '1500', ' 80 '].map(kcal), [1500, 1500.5, 0.125, 1.5, 1500, 80], 'a comma before three digits marks thousands');
    deepEqual(['12abc', '1.5.5', '1,50,0'].map(kcal), [null, null, null]);
    equal(read({ energyKcal: '99999' }).ready, false, 'more than anyone eats');
    await actions().type(read());
    const row = told.log.scene.rows.find(({ name }) => name === 'Toast');
    deepEqual([row.icon, row.amount, row.kcal], ['list', '1 portion', '211 kcal']);
  });
}

export async function howMuchWasEatenChangesItsMacros() {
  await onMyMacros(async ({ told, actions, repository }) => {
    const id = 'meal-seed-0-0';
    equal(told.log.value, null, 'no row is open');
    actions().toggle(id);
    equal(told.log.value.entryId, id);
    await Promise.all([actions().more(id), actions().more(id), actions().more(id)]);
    deepEqual([told.log.scene.rows[0].meta, told.log.scene.rows[0].kcal, told.progress.scene.kcal], ['2½ bowls · P 33 C 150 F 13', '825 kcal', 825], 'three quick taps all count');
    const [saved] = (await repository.loadNutritionLog('user-1')).entries;
    deepEqual([saved.portionAmount, saved.getMacroSnapshot().energyKcal], [2.5, 825]);
    for (let i = 0; i < 8; i += 1) await actions().less(id);
    deepEqual([told.log.scene.rows[0].amount, told.log.scene.rows[0].kcal, told.log.scene.rows[0].canLess], ['½ bowl', '165 kcal', false]);
    await actions().remove(id);
    deepEqual([told.log.scene.rows.length, told.progress.scene.kcal], [0, 0]);
  });
}

export async function overTheGoalSaysByHowMuch() {
  await onMyMacros(async ({ controller, told }) => {
    const goal = await controller.loadGoal();
    goal.dailyEnergyKcal = 800;
    equal(await controller.setGoal(goal), true);
    await controller.logManualEntry(new MacroValues({ energyKcal: 590, proteinGrams: 0, carbohydrateGrams: 0, fatGrams: 0 }), 'Cake');
    deepEqual([told.progress.scene.left, told.progress.scene.over, told.progress.scene.share], ['120 over', true, 100]);
    equal(told.week.scene.days.at(-1).over, true);
    goal.dailyEnergyKcal = 50;
    equal(await controller.setGoal(goal), false, 'too low');
    equal((await controller.loadGoal()).dailyEnergyKcal, 800);
  });
}

const recipeOf = (ingredients, more) => ({ recipeId: 'recipe-made-up', title: 'Beans and pasta', baseServings: 2, sourceType: 'generated', getIngredients: () => ingredients, ...more });
const pasta = { itemId: 'item-pasta-penne', gramsKnown: true, baseGrams: 200 };

export async function aCookedMealIsLoggedOnceAndStandsOnItsOwn() {
  const repository = await repositoryFor();
  const controller = new MacroController({ repository });
  const session = { sessionId: 'session-1', recipe: recipeOf([{ itemId: null, gramsKnown: false, baseGrams: null }, { ...pasta }]) };
  const entry = await controller.logCookedPortion(session, 1.5);
  equal(await controller.logCookedPortion(session, 1), null, 'a second time does nothing');
  const saved = (await repository.loadNutritionLog('user-1')).entries.filter((other) => other.sessionId === 'session-1');
  deepEqual([saved.length, saved[0].description, saved[0].portionAmount, saved[0].portionUnit, saved[0].itemId, saved[0].recipeId], [1, 'Beans and pasta', 1.5, 'portion', 'item-pasta-penne', 'recipe-made-up']);
  deepEqual([saved[0].estimateStatus, saved[0].getMacroSnapshot().energyKcal], ['incomplete', 556.5], 'what is known counts, and it says the rest is missing');
  deepEqual([controller.message.id, controller.message.sub], [entry.entryId, '1½ portions · 557 kcal']);
  equal((await repository.loadSavedRecipes()).some((recipe) => recipe.recipeId === 'recipe-made-up'), false, 'the recipe is not saved');
  equal((await controller.loadDay(today())).hasIncompleteEntries(), true);
  equal((await controller.logRecipePortion(session.recipe, 1)).entrySource, 'recipe');
}

export async function anIncompleteDayShowsTheNotice() {
  await onMyMacros(async ({ controller, told }) => {
    await controller.logRecipePortion(recipeOf([{ itemId: null, gramsKnown: false }, { ...pasta }]), 1);
    equal(told.notice, true);
    told.day.scene.earlier();
    equal(told.notice, false, 'only on that day');
  });
}

export async function aNewAccountStartsWithTheUsualGoalsAndItsFirstEntry() {
  await onMyMacros(async ({ controller, repository, told }) => {
    deepEqual([await repository.loadNutritionLog('user-1'), await repository.loadMacroGoal('user-1')], [null, null]);
    deepEqual([told.progress.scene.kcal, told.progress.scene.goal, told.log.scene.rows.length, told.week.scene.average], [0, 2000, 0, 'Average 0 kcal a day']);
    await Promise.all([controller.logFood('item-banana', 120), controller.logFood('item-apple', 180)]);
    equal((await repository.source.list('nutritionLogs')).length, 1, 'one log, however quick the taps');
    equal((await repository.loadNutritionLog('user-1')).entries.length, 2);
  }, { fresh: true });
}

export async function aChangeSomewhereElseIsShown() {
  await onMyMacros(async ({ repository, names }) => {
    let heard = 0;
    const stop = on('macros:changed', () => { heard += 1; });
    await new MacroController({ repository }).logFood('item-banana', 120);
    await settle();
    stop();
    deepEqual([heard, names().includes('Banana')], [1, true]);
    emit('macros:changed', {});
  });
}

export function theTimeOfDaySaysWhichMeal() {
  deepEqual([8, 13, 16, 19].map((hour) => mealTypeAt(new Date(2026, 0, 1, hour))), ['breakfast', 'lunch', 'snack', 'dinner']);
  equal(localTime(new Date(2026, 0, 1, 8, 5, 9)), '2026-01-01T08:05:09');
}
