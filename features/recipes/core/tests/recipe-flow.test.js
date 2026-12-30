/* Helper, not on class diagram · tests for "What do I cook?" asking the AI at once (they need a page): the loading picture while it works, one request at a time, nothing asked twice, other foods, failing, Back, and the foods in the air */
import { ApiError } from '../../../../core/data/api.js';
import { PanPan } from '../../../../design-system/components/index.js';
import { cookPicks } from '../../../inventory/index.js';
import { AIRecipeService } from '../services/AIRecipeService.js';
import { RecipeSuggestionView } from '../views/RecipeSuggestionView.js';
import { onRecipeScreen, settle } from './recipe-screen-setup.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

/** The params "What do I cook?" opens Recipe ideas with */
const MAKE = { screen: 'ideas', make: true };
/** What the backend answers with (backend/recipe_idea.py) */
const FOUND = {
  title: 'Mushroom omelette', baseServings: 2, preparationMinutes: 5, cookingMinutes: 10, cookwareIds: ['cw-hob'],
  ingredients: [{ displayText: 'Eggs', itemId: 'item-eggs', familyId: 'fam-eggs', quantity: 4, unit: 'unit', grams: 240, optional: false }],
  steps: [{ instruction: 'Fry the eggs.', uses: [0], timerSeconds: 300, videoTimestampSeconds: null }],
};
const found = (...titles) => ({ recipes: titles.map((title) => ({ ...FOUND, title })) });
const src = (name) => PanPan.Emoji({ name }).src;

/** An AI that waits for the test; each request's body is kept */
function slowAI() {
  const waiting = [];
  return { waiting, ai: new AIRecipeService({ api: (method, path, body) => new Promise((resolve, reject) => { waiting.push({ body, resolve, reject }); }) }) };
}

/** Recipe ideas opened by "What do I cook?" with these foods picked */
const onFlow = (test, { picks = ['fam-eggs'], ai, params = MAKE } = {}) => onRecipeScreen({
  params, ai, prepare: () => { for (const familyId of picks) cookPicks.toggle(familyId); }, makeView: (controller) => new RecipeSuggestionView(controller),
}, test);

/** What one screen shows */
function seen(el) {
  return {
    making: el.querySelector('.pp-making'),
    scene: el.querySelector('.pp-toss-scene'),
    inert: el.querySelector('.pp-screen-body').inert,
    names: [...el.querySelectorAll('.pp-recipe-name')].map((name) => name.textContent),
    tossed: [...el.querySelectorAll('.pp-toss-food img')].map((img) => img.src),
    why: el.querySelector('.pp-ideas-why').textContent,
    note: el.querySelector('.pp-ideas-note').textContent,
  };
}

export async function theScreenOpensBeforeTheAIAnswersWithThePictureAndOneRequest() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ el }) => {
    await settle();
    const { making, scene, inert } = seen(el);
    deepEqual([waiting.length, waiting[0].body.familyIds, making.hidden, scene.dataset.state, inert], [1, ['fam-eggs'], false, 'loading', true]);
  }, { ai });
}

export async function theSamePictureWhenTheKitchenChanges() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ el, binAll }) => {
    await settle();
    const { scene } = seen(el);
    await binAll('fam-sugar');
    await settle(100);
    deepEqual([seen(el).scene === scene, scene.isConnected, waiting.length], [true, true, 1]);
  }, { ai });
}

export async function theCardsShowAfterTheAnswer() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ el }) => {
    await settle();
    waiting[0].resolve(found('One', 'Two', 'Three'));
    await settle();
    const { names, inert, note, scene } = seen(el);
    deepEqual([names, inert, note, scene.dataset.state], [['One', 'Two', 'Three'], false, 'Pick one', 'ready'], 'PanPan catches the food over the cards');
    await settle(700);
    equal(seen(el).making.hidden, true);
  }, { ai });
}

export async function openedAgainWithTheSameFoodsAsksNothing() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ view, open }) => {
    await settle();
    waiting[0].resolve(found('One', 'Two', 'Three'));
    await settle();
    view.destroy(); // Back, then "What do I cook?" again
    const again = await open(MAKE);
    await settle();
    deepEqual([waiting.length, seen(again.el).names, seen(again.el).making.hidden], [1, ['One', 'Two', 'Three'], true]);
  }, { ai });
}

export async function withOtherFoodsItAsksAgain() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ view, open }) => {
    await settle();
    waiting[0].resolve(found('One'));
    await settle();
    view.destroy();
    cookPicks.toggle('fam-banana');
    const again = await open(MAKE);
    await settle();
    deepEqual([waiting.length, [...waiting[1].body.familyIds].sort(), seen(again.el).making.hidden], [2, ['fam-banana', 'fam-eggs'], false]);
  }, { ai });
}

export async function otherFoodsWhileTheFirstRunsWaitForItAndNeverSeeItsError() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ view, open }) => {
    await settle();
    view.destroy();
    cookPicks.toggle('fam-banana');
    const second = await open(MAKE);
    await settle();
    deepEqual([waiting.length, seen(second.el).making.hidden], [1, false], 'it waits for the first, which can’t be stopped');
    waiting[0].reject(new ApiError('x', 502));
    await settle();
    deepEqual([waiting.length, seen(second.el).why, seen(second.el).making.hidden], [2, '', false], 'the first one’s error never shows');
    waiting[1].resolve(found('Banana omelette'));
    await settle();
    deepEqual([seen(second.el).names, [...waiting[1].body.familyIds].sort()], [['Banana omelette'], ['fam-banana', 'fam-eggs']]);
  }, { ai });
}

export async function theOneInBetweenIsSkipped() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ view, open }) => {
    await settle();
    view.destroy();
    cookPicks.toggle('fam-banana');
    const second = await open(MAKE);
    second.view.destroy();
    cookPicks.toggle('fam-cheese');
    const third = await open(MAKE);
    waiting[0].resolve(found('Eggs only'));
    await settle();
    deepEqual([waiting.length, [...waiting[1].body.familyIds].sort()], [2, ['fam-banana', 'fam-cheese', 'fam-eggs']]);
    waiting[1].resolve(found('All three'));
    await settle();
    deepEqual([seen(third.el).names, waiting.length], [['All three'], 2]);
  }, { ai });
}

export async function recipeIdeasWithoutMakeAsksNothing() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ el }) => {
    await settle();
    deepEqual([waiting.length, seen(el).making.hidden, seen(el).names.length], [0, true, 3]);
  }, { ai, params: { screen: 'ideas' } });
}

export async function resumeAsksNothing() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ el, controller }) => {
    await settle();
    waiting[0].resolve(found('One', 'Two', 'Three'));
    await settle();
    await controller.resume(); // back from a recipe
    await settle();
    deepEqual([waiting.length, seen(el).names], [1, ['One', 'Two', 'Three']]);
  }, { ai });
}

export async function aFailureHidesThePictureAndShowsTheMessageWithThreeIdeas() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ el }) => {
    await settle();
    waiting[0].reject(new ApiError('x', 502));
    await settle();
    const { making, inert, why, names } = seen(el);
    deepEqual([making.hidden, inert, why, names.length], [true, false, 'PanPan couldn’t make one up just now. Try one of these instead.Try again', 3]);
  }, { ai });
}

export async function backWhileItWorksThenTheThreeAreThere() {
  const { ai, waiting } = slowAI();
  await onFlow(async ({ view, open }) => {
    await settle();
    view.destroy(); // Back doesn't stop it
    await settle(80);
    const again = await open(MAKE); // opened again while it still works: the same request, and the bar goes on where it was
    await settle();
    const gone = parseFloat(seen(again.el).scene.style.getPropertyValue('--pp-toss-gone'));
    assert(waiting.length === 1 && gone <= -80, `${waiting.length} requests, --pp-toss-gone ${gone}`);
    again.view.destroy();
    waiting[0].resolve(found('One', 'Two', 'Three'));
    await settle();
    const last = await open(MAKE);
    await settle();
    deepEqual([waiting.length, seen(last.el).names, seen(last.el).making.hidden], [1, ['One', 'Two', 'Three'], true]);
  }, { ai });
}

export async function theFoodsInTheAirAreTheOnesSent() {
  for (const [picks, shown] of [
    [['fam-eggs', 'fam-banana', 'fam-cheese', 'fam-tomato', 'fam-milk'], ['eggs', 'banana', 'cheese', 'tomato']],
    [['fam-eggs'], ['eggs', 'tomato', 'mushroom']],
    [['fam-tomato'], ['tomato', 'mushroom', 'carrot']],
  ]) {
    const { ai, waiting } = slowAI();
    await onFlow(async ({ el }) => {
      await settle();
      deepEqual([seen(el).tossed, waiting[0].body.familyIds], [shown.map(src), picks.slice(0, 4)], picks.join(', '));
    }, { ai, picks });
  }
}
