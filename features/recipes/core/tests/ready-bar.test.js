/* Helper, not on class diagram · tests for "What have I got ingredients for?" on Recipes (Browse recipes; they need a page): only what you have everything for, on each tab, never an unfinished one, the closest three, the tab's own empty text, turning it off, the kitchen changing, picks, and cookware you don't own */
import { cookPicks } from '../../../inventory/index.js';
import { RecipeIngredient } from '../models/RecipeIngredient.js';
import { RecipeStep } from '../models/RecipeStep.js';
import { newPartId, newRecipe } from '../services/own-recipes.js';
import { RecipeSuggestionView } from '../views/RecipeSuggestionView.js';
import { onRecipeScreen, settle } from './recipe-screen-setup.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

const BAR = 'What have I got ingredients for?';
const CLOSEST = 'Nothing you have everything for. These are closest.';

/** One of your own recipes: one egg, in the cookware given; finished means it has a step too */
function eggs(title, { finished = true, cookwareIds = [] } = {}) {
  const recipe = Object.assign(newRecipe({ title }), { cookwareIds });
  recipe.ingredients = [new RecipeIngredient({
    ingredientId: newPartId(recipe), recipeId: recipe.recipeId, displayText: '1 egg', itemId: 'item-eggs', familyId: 'fam-eggs',
    sourceQuantity: 1, sourceUnit: 'unit', baseGrams: 60, quantityKnown: true, gramsKnown: true, optional: false,
  })];
  recipe.steps = finished ? [new RecipeStep({ stepId: newPartId(recipe), recipeId: recipe.recipeId, stepNumber: 1, instruction: 'Boil it' })] : [];
  return recipe;
}
const OWN = [eggs('Half an idea', { finished: false }), eggs('Blended eggs', { cookwareIds: ['cw-blender'] }), eggs('Boiled eggs', { cookwareIds: ['cw-hob'] })];

const onBrowse = (test, prepare) => onRecipeScreen({
  params: { screen: 'saved' }, makeView: (controller) => new RecipeSuggestionView(controller),
  prepare: async (kit) => {
    for (const recipe of OWN) await kit.repository.saveRecipe(recipe);
    await prepare?.(kit);
  },
}, async (kit) => {
  const bar = () => [...kit.el.querySelectorAll('button')].find((button) => button.textContent === BAR);
  await test({ ...kit, bar });
});
const names = (el) => [...el.querySelectorAll('.pp-recipe-name')].map((name) => name.textContent);
const allReady = (el) => [...el.querySelectorAll('.pp-recipe-spot')].every((spot) => spot.querySelector('.pp-recipe-badge.is-ready'));
const note = (el) => el.querySelector('.pp-ideas-note').textContent;

export async function onlyRecipesWithEverything() {
  await onBrowse(async ({ el, press, bar }) => {
    const before = names(el);
    equal(bar().getAttribute('aria-pressed'), 'false', 'off when the screen opens');
    await press(BAR);
    const ready = names(el);
    deepEqual([bar().getAttribute('aria-pressed'), allReady(el), note(el)], ['true', true, '']);
    assert(ready.length > 0 && ready.length < before.length && ready.every((name) => before.includes(name)), ready.join(', '));
  });
}

export async function itWorksOnEachTab() {
  await onBrowse(async ({ el, press }) => {
    await press(BAR);
    await press('Saved');
    deepEqual([names(el), allReady(el)], [['Chicken tomato pasta'], true], 'Banana pancakes is short of something');
    await press('Mine');
    deepEqual([names(el), allReady(el)], [['Boiled eggs', 'Blended eggs'], true]);
    await press('Everyone');
    equal(allReady(el), true);
  });
}

export async function anUnfinishedRecipeNeverAndMissingCookwareComesLower() {
  await onBrowse(async ({ el, press }) => {
    await press('Mine');
    deepEqual(names(el).sort(), ['Blended eggs', 'Boiled eggs', 'Half an idea']);
    await press(BAR);
    const [boiled, blended] = el.querySelectorAll('.pp-recipe-spot');
    deepEqual([names(el), boiled.querySelector('.pp-ideas-kit'), blended.querySelector('.pp-ideas-kit').getAttribute('aria-label')],
      [['Boiled eggs', 'Blended eggs'], null, 'You don’t have: blender']);
  });
}

export async function noneReadyGivesTheBestThreeAndTheLine() {
  await onBrowse(async ({ el, press }) => {
    await press(BAR);
    deepEqual([names(el).length, el.querySelectorAll('.pp-recipe-badge.is-ready').length, note(el)], [3, 0, CLOSEST]);
  }, async ({ repository, binAll }) => {
    const store = await repository.loadInventory();
    for (const familyId of new Set(store.getActiveBatches().map((batch) => store.catalogue.findItem(batch.itemId).familyId))) if (familyId !== 'fam-pasta') await binAll(familyId);
  });
}

export async function aTabWithNoRecipesSaysWhatItAlwaysSays() {
  await onBrowse(async ({ el, press, controller }) => {
    await controller.saveRecipe('rec-banana-pancakes');
    await controller.saveRecipe('rec-chicken-tomato-pasta');
    await press('Saved');
    await press(BAR);
    deepEqual([el.querySelector('.pp-recipe-empty').textContent, note(el)], ['Tap the heart on a recipe to keep it here.', '']);
  });
}

export async function turnedOffAgainItShowsEverything() {
  await onBrowse(async ({ el, press, bar }) => {
    const before = names(el);
    await press(BAR);
    await press(BAR);
    deepEqual([names(el), bar().getAttribute('aria-pressed'), note(el)], [before, 'false', '']);
  });
}

export async function itFollowsTheKitchenWhenFoodRunsOut() {
  await onBrowse(async ({ el, press, binAll }) => {
    await press('Saved');
    await press(BAR);
    equal(names(el).join(), 'Chicken tomato pasta');
    await binAll('fam-chicken');
    await settle(150);
    deepEqual([names(el).sort(), el.querySelectorAll('.pp-recipe-badge.is-ready').length, note(el)], [['Banana pancakes', 'Chicken tomato pasta'], 0, CLOSEST]);
  });
}

export async function pickedFoodsDoNotCount() {
  await onBrowse(async ({ el, press, controller }) => {
    await press(BAR);
    const before = names(el);
    for (const familyId of ['fam-banana', 'fam-flour', 'fam-milk']) cookPicks.toggle(familyId);
    await controller.resume();
    await settle();
    deepEqual(names(el), before);
  });
}
