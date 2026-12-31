/* Helper, not on class diagram · tests for "Make something up": what it is made from, the demo's canned recipes, what the backend is sent, two taps, errors, what is turned down, and what the ai-generated source offers */
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { ApiError } from '../../../../core/data/api.js';
import { collections } from '../../../../core/feature-registry.js';
import { InventoryController, cookPicks } from '../../../inventory/index.js';
import aiGenerated from '../../sources/ai-generated/source.js';
import { RecipeController } from '../controllers/RecipeController.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { AIRecipeService } from '../services/AIRecipeService.js';
import { pickTiles } from '../services/recipe-scenes.js';
import { recipeSession } from '../services/recipe-session.js';
import { today } from '../../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

/** What the backend answers with (backend/recipe_idea.py) */
const FOUND = {
  title: 'Mushroom omelette', baseServings: 2, preparationMinutes: 5, cookingMinutes: 10, cookwareIds: ['cw-hob'],
  ingredients: [{ displayText: 'Eggs', itemId: 'item-eggs', familyId: 'fam-eggs', quantity: 4, unit: 'unit', grams: 240, optional: false }],
  steps: [{ instruction: 'Fry the eggs.', uses: [0], timerSeconds: 300, videoTimestampSeconds: null }],
};
const found = (...titles) => ({ recipes: titles.map((title) => ({ ...FOUND, title })) });
const titles = (recipes) => recipes.map((recipe) => recipe.title);

async function setup({ ai } = {}) {
  recipeSession.reset();
  cookPicks.clear();
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const errors = [];
  const shown = [];
  const open = async (screen = 'ideas') => {
    const controller = new RecipeController({ repository, sources: [aiGenerated], ai: ai ?? new AIRecipeService({ demoWait: 0 }) });
    controller.attach({ showFilters: () => {}, showMatches: (matches, scene) => shown.push(scene), showClosestMatches: (matches, scene) => shown.push(scene), showAIUnavailableMessage: (why) => errors.push(why) });
    await controller.enter({ screen });
    return controller;
  };
  return { repository, open, errors, shown, scene: () => shown.at(-1) };
}

/** An AI whose answers the test gives, one by one */
function slowAI() {
  const waiting = [];
  const ai = new AIRecipeService({ api: (...sent) => new Promise((resolve, reject) => { waiting.push({ sent, resolve, reject }); }) });
  return { ai, waiting };
}
const tick = () => new Promise((resolve) => { setTimeout(resolve, 30); });

export async function theDemoMakesThreeFromThePickedFoodsWithoutTheInternet() {
  const { open } = await setup();
  const real = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('it asked the internet'); };
  try {
    const recipes = await (await open()).generateAIRecipe(['fam-eggs', 'fam-banana']);
    deepEqual(titles(recipes), ['Eggs and banana skillet', 'Eggs and banana stir-fry', 'Eggs and banana hash']);
    deepEqual(recipes.map((recipe) => recipe.preparationMinutes + recipe.cookingMinutes), [20, 15, 25]);
    const [first] = recipes;
    deepEqual([first.baseServings, first.cookwareIds, first.ingredients.map((ingredient) => ingredient.familyId)], [2, ['cw-frying-pan', 'cw-hob'], ['fam-eggs', 'fam-banana']]);
    deepEqual(first.steps.map((step) => step.instruction), ['Chop the eggs and banana into bite-size pieces.', 'Heat a little oil and fry the eggs for 6 minutes.', 'Add the rest and cook for 5 minutes, stirring.', 'Season, taste and serve.']);
    assert(first.recipeId.startsWith('ai-') && first.ingredients.every((ingredient) => ingredient.ingredientId.startsWith(first.recipeId)));
    deepEqual([first, ...first.ingredients, ...first.steps].flatMap((model) => model.validate()), []);
  } finally {
    globalThis.fetch = real;
  }
}

export async function withNothingPickedItUsesTheTwoThatGoOffSoonest() {
  const { open, repository } = await setup();
  const [recipe] = await (await open()).generateAIRecipe([]);
  const soonest = pickTiles(await repository.loadInventory(), {}, today()).slice(0, 2).map((tile) => tile.familyId);
  deepEqual(recipe.ingredients.map((ingredient) => ingredient.familyId), soonest);
}

export async function atMostFourPicksAndNeverFoodThatIsGone() {
  const { open, repository } = await setup();
  const families = pickTiles(await repository.loadInventory(), {}, today()).slice(0, 6).map((tile) => tile.familyId);
  const controller = await open();
  const [recipe] = await controller.generateAIRecipe(['fam-saffron', ...families]);
  deepEqual(recipe.ingredients.map((ingredient) => ingredient.familyId), families.slice(0, 4));
}

export async function aNameThatWasUsedGetsANumber() {
  const { open } = await setup();
  const controller = await open();
  await controller.generateAIRecipe(['fam-eggs']);
  deepEqual(titles(await controller.generateAIRecipe(['fam-eggs'])), ['Eggs skillet 2', 'Eggs stir-fry 2', 'Eggs hash 2']);
}

export async function theBackendIsSentIdsTheTimeLimitAndThePhonesTimeOnly() {
  const { ai, waiting } = slowAI();
  const { open } = await setup({ ai });
  recipeSession.filter.maxPreparationMinutes = 30;
  const made = (await open()).generateAIRecipe(['fam-eggs']);
  await tick();
  const [method, path, body] = waiting[0].sent;
  deepEqual([method, path, body.familyIds, body.maxMinutes, Object.keys(body)], ['POST', 'import/ideas', ['fam-eggs'], 30, ['familyIds', 'cookwareIds', 'maxMinutes', 'localTime']]);
  assert(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(body.localTime) && body.localTime.startsWith(today()), 'the phone’s own day and time, with no time zone');
  equal(body.cookwareIds.includes('cw-blender'), false, 'only what you own');
  waiting[0].resolve(found('Mushroom omelette'));
  const [recipe] = await made;
  const [ingredient] = recipe.ingredients;
  deepEqual([ingredient.sourceQuantity, ingredient.sourceUnit, ingredient.baseGrams, recipe.steps[0].ingredientIds, recipe.steps[0].timerSeconds], [4, 'unit', 240, [ingredient.ingredientId], 300]);
}

export async function theDemoWaitsBeforeItsRecipes() {
  const { repository } = await setup();
  const eggs = (await repository.loadInventory()).catalogue.findFamily('fam-eggs');
  const start = performance.now();
  const recipes = await new AIRecipeService({ api: null, demoWait: 80 }).generateRecipe([eggs], [], new RecipeFilter());
  const ms = performance.now() - start;
  assert(ms >= 75 && recipes.length === 3, `took ${Math.round(ms)} ms`);
}

export async function whileItWorksTheSceneHasTheFoodsThatWereSent() {
  const { ai, waiting } = slowAI();
  const { open, scene } = await setup({ ai });
  for (const familyId of ['fam-eggs', 'fam-banana']) cookPicks.toggle(familyId);
  const controller = await open();
  const before = Date.now();
  controller.generateAIRecipe(cookPicks.list());
  await tick();
  const { busy, picks, cards, actions, making } = scene();
  deepEqual([busy, picks, cards, actions, making.icons], [true, false, {}, {}, ['eggs', 'banana']]);
  assert(making.since >= before && making.since <= Date.now() && making.since === recipeSession.runningSince);
  waiting[0].resolve(found('One'));
  await tick();
  deepEqual([scene().busy, scene().making, recipeSession.running], [false, undefined, null]);
}

export async function twoTapsAskOnce() {
  const { ai, waiting } = slowAI();
  const { open, scene } = await setup({ ai });
  const controller = await open();
  const both = Promise.all([controller.generateAIRecipe([]), controller.generateAIRecipe([])]);
  await tick();
  deepEqual([waiting.length, scene().busy, scene().picks], [1, true, false]);
  waiting[0].resolve(found('One', 'Two', 'Three'));
  deepEqual((await both).map((recipes) => recipes.length), [3, 3]);
  deepEqual([scene().busy, scene().picks, Object.values(scene().cards).map((card) => card.name)], [false, true, ['One', 'Two', 'Three']]);
  deepEqual(Object.values(scene().cards)[0].notes, [{ text: '⏱ 15 min' }, { text: 'Generated' }]);
}

export async function aScreenOpenedAgainWaitsForTheSameOnes() {
  const { ai, waiting } = slowAI();
  const { open, scene, errors } = await setup({ ai });
  (await open()).generateAIRecipe([]);
  await open();
  equal(scene().busy, true);
  await tick();
  waiting[0].resolve(found('One'));
  await tick();
  deepEqual([waiting.length, scene().picks, errors.length], [1, true, 0]);
  await open();
  equal(scene().picks, true, 'and they are there later too');
}

export async function whenItFailsTheIdeasStayAndTheScreenSaysWhy() {
  const { ai, waiting } = slowAI();
  const { open, scene, errors } = await setup({ ai });
  const controller = await open();
  const made = controller.generateAIRecipe([]);
  await tick();
  waiting[0].reject(new ApiError('x', 502));
  deepEqual([await made, errors.map((why) => why.status), scene().picks, scene().busy], [[], [502], false, false]);
  controller.generateAIRecipe([]);
  await tick();
  equal(waiting.length, 2, 'it can be asked again');
}

export async function anEmptyKitchenIsNotAskedAbout() {
  const { ai, waiting } = slowAI();
  const { open, errors, repository } = await setup({ ai });
  const inventory = new InventoryController({ repository });
  for (const batch of (await repository.loadInventory()).getActiveBatches()) await inventory.removeBatch(batch.batchId);
  await (await open()).generateAIRecipe([]);
  deepEqual([waiting.length, errors[0].status, errors[0].message], [0, 422, 'There’s no food to cook with yet']);
}

export async function otherFoodsAnotherTimeOrGoingBackGivesTheIdeasAgain() {
  const { open, scene } = await setup();
  const controller = await open();
  for (const change of [() => scene().actions.limitTime(15), () => scene().actions.limitTime(null), () => scene().actions.backToIdeas(), async () => { cookPicks.toggle('fam-eggs'); await controller.resume(); }]) {
    await controller.generateAIRecipe([]);
    equal(scene().picks, true);
    await change();
    equal(scene().picks, false);
  }
}

export async function theDemoShowsItsThreeWhateverTheTime() {
  const { open, scene } = await setup();
  const controller = await open();
  await scene().actions.limitTime(15);
  await controller.generateAIRecipe([]);
  equal(Object.keys(scene().cards).length, 3);
}

export async function theSourceFindsEveryOneButOffersOnlyTheOpenedOnes() {
  const { open } = await setup();
  equal(await aiGenerated.isAvailable(), false);
  const [first, second, third] = await (await open()).generateAIRecipe(['fam-eggs']);
  const listed = async (minutes = null) => titles(await aiGenerated.listRecipes(new RecipeFilter({ maxPreparationMinutes: minutes })));
  deepEqual([await aiGenerated.isAvailable(), await listed(), (await aiGenerated.getRecipe(third.recipeId)).title, await aiGenerated.getRecipe('ai-x')], [true, [], third.title, null]);
  const page = await open('recipe');
  await page.selectRecipe(first.recipeId);
  await page.selectRecipe(second.recipeId);
  recipeSession.picks = null;
  deepEqual([await listed(), await listed(15), await aiGenerated.getRecipe(third.recipeId)], [['Eggs skillet', 'Eggs stir-fry'], ['Eggs stir-fry'], null]);
}

export async function theHeartKeepsAFullCopyAndTakingItOffShows() {
  const { open, repository } = await setup();
  const [recipe] = await (await open()).generateAIRecipe(['fam-eggs']);
  const page = await open('recipe');
  await page.selectRecipe(recipe.recipeId);
  await page.saveRecipe(recipe.recipeId);
  const saved = (await repository.loadSavedRecipes()).find((other) => other.recipeId === recipe.recipeId);
  deepEqual([saved.title, saved.isMine, saved.isPublic, saved.ingredients.length, saved.steps.length], ['Eggs skillet', false, false, 1, 3]);
  recipeSession.reset(); // the app was closed: the saved one still opens
  equal((await page.selectRecipe(recipe.recipeId)).saved, true);
  await page.saveRecipe(recipe.recipeId);
  equal(await page.selectRecipe(recipe.recipeId), null, 'without a heart it is gone');
}

export async function everyoneHasNothingTheAIMadeUp() {
  const { open, repository, scene } = await setup();
  const controller = await open('saved');
  const [recipe] = await controller.generateAIRecipe(['fam-eggs']);
  await (await open('recipe')).selectRecipe(recipe.recipeId);
  await controller.resume();
  deepEqual([scene().tab, Object.keys(scene().cards).length, (await repository.loadSavedRecipes()).length], ['everyone', 0, 2]);
}

export async function othersKeepsTheOnesThatWereNotOpenedWithTheReason() {
  const { open, repository, scene } = await setup();
  cookPicks.toggle('fam-eggs');
  const controller = await open();
  const turnedDown = async () => (await repository.loadUserProfile('user-1')).recipeTurnedDown;
  const [first] = await controller.generateAIRecipe(['fam-eggs']);
  await (await open('recipe')).selectRecipe(first.recipeId);
  const next = await scene().actions.others('mix');
  deepEqual(titles(next), ['Eggs skillet 2', 'Eggs stir-fry 2', 'Eggs hash 2']);
  const rows = await turnedDown();
  deepEqual(rows.map(({ at, ...row }) => row), [
    { title: 'Eggs stir-fry', familyIds: ['fam-eggs'], minutes: 15, reason: 'mix' }, { title: 'Eggs hash', familyIds: ['fam-eggs'], minutes: 25, reason: 'mix' }]);
  assert(rows[0].at === rows[1].at && !Number.isNaN(Date.parse(rows[0].at)), 'one refresh, one time');
  for (const reason of ['long', 'taste', null]) {
    await tick();
    await scene().actions.others(reason);
    deepEqual((await turnedDown()).slice(-3).map((row) => row.reason), [reason, reason, reason]);
  }
  equal(new Set((await turnedDown()).map((row) => row.at)).size, 4);
  deepEqual((await repository.loadUserProfile('user-1')).validate(), []);
}

export async function goingBackOrClosingTurnsNothingDown() {
  const { open, repository, scene } = await setup();
  const controller = await open();
  await controller.generateAIRecipe([]);
  await scene().actions.backToIdeas();
  await controller.generateAIRecipe([]);
  await scene().actions.limitTime(15);
  await controller.generateAIRecipe([]);
  await open();
  deepEqual((await repository.loadUserProfile('user-1')).recipeTurnedDown, []);
}

export async function onlyTheNewest20AreKept() {
  const { open, repository, scene } = await setup();
  await (await open()).generateAIRecipe([]);
  for (let i = 0; i < 8; i += 1) { await scene().actions.others(null); await tick(); }
  const rows = (await repository.loadUserProfile('user-1')).recipeTurnedDown;
  deepEqual([rows.length, rows.at(-1).title.endsWith(' 8'), rows[0].title.endsWith(' 2')], [20, true, true]);
}

export async function aFailedTryCountsOnceAndIsSavedBeforeAsking() {
  const { ai, waiting } = slowAI();
  const { open, repository, scene } = await setup({ ai });
  const turnedDown = async () => (await repository.loadUserProfile('user-1')).recipeTurnedDown.map((row) => `${row.title} ${row.reason}`);
  const made = (await open()).generateAIRecipe([]);
  await tick();
  waiting[0].resolve(found('One', 'Two', 'Three'));
  const [one] = await made;
  const others = scene().actions.others('mix');
  scene().actions.others('long'); // a second tap
  await tick();
  deepEqual([waiting.length, await turnedDown()], [2, ['One mix', 'Two mix', 'Three mix']], 'saved before the answer');
  waiting[1].reject(new ApiError('x', 502));
  await others;
  equal(scene().picks, true, 'the three stay');
  const again = scene().actions.others('mix');
  await tick();
  deepEqual(await turnedDown(), ['One mix', 'Two mix', 'Three mix']);
  waiting[2].reject(new ApiError('x', 502));
  await again;
  await (await open('recipe')).selectRecipe(one.recipeId);
  deepEqual(await turnedDown(), ['Two mix', 'Three mix'], 'opened after all');
}

export async function theThreeAreBackWhenTheTimeIsAsItWas() {
  const { open, scene } = await setup();
  const controller = await open();
  await controller.generateAIRecipe([]);
  equal(scene().picks, true);
  const ids = Object.values(scene().cards).map((card) => card.recipeId);
  await scene().actions.limitTime(20);
  equal(scene().picks, false, 'they were made for any time');
  await scene().actions.limitTime(null);
  deepEqual([scene().picks, Object.values(scene().cards).map((card) => card.recipeId)], [true, ids]);
}

export async function upToEightPicksAreSent() {
  const { repository } = await setup();
  const families = pickTiles(await repository.loadInventory(), {}, today()).slice(0, 10).map((tile) => tile.familyId);
  const sent = [];
  const ai = { generateRecipe: async (foods) => { sent.push(foods.map(({ familyId }) => familyId)); return []; } };
  await new RecipeController({ repository, ai }).generateAIRecipe(families);
  deepEqual(sent, [families.slice(0, 8)]);
}
