/* Helper, not on class diagram · tests for What Do I Cook?, Recipe ideas and Saved on a page (they need one): picks and the button, badges and missing cookware, the closest recipes, the empty states, and following the kitchen */
import { cookPicks } from '../../../inventory/index.js';
import { RecipeSuggestionView } from '../views/RecipeSuggestionView.js';
import { onRecipeScreen, settle } from './recipe-screen-setup.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

const on = (screen, test, prepare) => onRecipeScreen({ params: { screen }, prepare, makeView: (controller) => new RecipeSuggestionView(controller) }, test);
const names = (el) => [...el.querySelectorAll('.pp-recipe-name')].map((name) => name.textContent);
const foods = (el) => [...el.querySelectorAll('.pp-food-spot')].map((spot) => spot.dataset.family);

export async function pickingFoodTicksItAndTheButtonWorksWithoutPicks() {
  await on('pick', async ({ el }) => {
    const cook = [...el.querySelectorAll('.pp-button')].find((button) => button.textContent === 'What do I cook?');
    equal(cook.disabled, false, 'nothing has to be picked');
    const banana = () => el.querySelector('[data-family="fam-banana"] button');
    banana().click();
    deepEqual([cook.disabled, banana().getAttribute('aria-pressed'), cookPicks.list()], [false, 'true', ['fam-banana']]);
    assert(el.querySelector('[data-family="fam-banana"] .pp-pick-tick'));
    banana().click();
    deepEqual([cook.disabled, cookPicks.list()], [false, []]);
    cookPicks.toggle('fam-eggs'); // picked somewhere else
    equal(el.querySelector('[data-family="fam-eggs"] button').getAttribute('aria-pressed'), 'true');
  });
}

export async function tilesShowTheirDaysAndTheScreenSaysWhatToDo() {
  await on('pick', async ({ el }) => {
    const first = el.querySelector('.pp-cook-food');
    assert(first.querySelector('.pp-food-tile').classList.contains('is-going-off'));
    assert(first.querySelector('.pp-cook-days').classList.contains('is-urgent'));
    equal(el.querySelectorAll('.pp-cook-soon').length, el.querySelectorAll('.pp-cook-days.is-soon').length, 'amber days, amber ring');
    equal(el.querySelector('h2').textContent, 'My ingredients');
    assert([...el.querySelectorAll('button')].some((button) => button.textContent === 'Browse recipes'));
  });
}

export async function foodThatRunsOutLeavesTheScreenAndThePicks() {
  await on('pick', async ({ el, binAll }) => {
    el.querySelector('[data-family="fam-banana"] button').click();
    await binAll('fam-banana');
    await settle();
    equal(foods(el).includes('fam-banana'), false);
    deepEqual(cookPicks.list(), []);
  });
}

export async function ideasShowBadgesAndMissingCookware() {
  await on('ideas', async ({ el }) => {
    deepEqual(names(el), ['Veggie omelette', 'Banana pancakes', 'Creamy mushroom pasta']);
    const [omelette, pancakes] = el.querySelectorAll('.pp-recipe-spot');
    assert(omelette.querySelector('.pp-recipe-badge').classList.contains('is-ready'));
    equal(omelette.querySelector('.pp-ideas-kit'), null);
    equal(pancakes.querySelector('.pp-recipe-badge').textContent, '1');
    equal(pancakes.querySelector('.pp-ideas-kit').getAttribute('aria-label'), 'You don’t have: blender');
    equal(el.querySelector('.pp-ideas-note').textContent, '');
  }, () => { for (const id of ['fam-banana', 'fam-eggs']) cookPicks.toggle(id); });
}

export async function aTimeChipTurnsOnAndOffAgain() {
  await on('ideas', async ({ el, press }) => {
    const chip = el.querySelector('[data-minutes="15"]');
    const before = names(el);
    chip.focus();
    await press('≤ 15 min');
    deepEqual([chip.getAttribute('aria-pressed'), chip.classList.contains('is-on'), document.activeElement === chip], ['true', true, true]);
    deepEqual(names(el), ['Big crunchy salad', 'BLT sandwich', 'Veggie omelette']);
    await press('≤ 15 min');
    equal(chip.getAttribute('aria-pressed'), 'false');
    deepEqual(names(el), before);
  });
}

export async function nothingReadySaysTheseAreClosest() {
  await on('ideas', async ({ el, binAll, repository }) => {
    const store = await repository.loadInventory();
    for (const familyId of new Set(store.getActiveBatches().map((batch) => store.catalogue.findItem(batch.itemId).familyId))) if (familyId !== 'fam-pasta') await binAll(familyId);
    await settle(150);
    equal(el.querySelector('.pp-ideas-note').textContent, 'Nothing you have everything for. These are closest.');
    equal(names(el).length, 3);
    equal(el.querySelectorAll('.is-ready').length, 0);
  });
}

export async function noRecipesLeftOffersToClearTheFilters() {
  await on('ideas', async ({ view, el }) => {
    const calls = [];
    const scene = { screen: 'ideas', cards: {}, onlySaved: true, actions: { limitTime: () => {}, clearFilters: () => calls.push('clear') } };
    view.showFilters({ maxPreparationMinutes: 15 }, scene);
    view.showMatches([], scene);
    equal(el.querySelector('.pp-ideas-note').textContent, 'Showing your saved recipes');
    el.querySelector('.pp-recipe-empty button').click();
    deepEqual(calls, ['clear']);
    view.showFilters({ maxPreparationMinutes: null }, scene);
    view.showMatches([], scene);
    equal(el.querySelector('.pp-recipe-empty button'), null, 'no filter to clear');
  });
}

export async function savedFollowsTheHeart() {
  await on('saved', async ({ el, controller, press }) => {
    await press('Saved');
    deepEqual(names(el), ['Chicken tomato pasta', 'Banana pancakes']);
    await controller.saveRecipe('rec-banana-pancakes');
    await settle();
    deepEqual(names(el), ['Chicken tomato pasta']);
    await controller.saveRecipe('rec-chicken-tomato-pasta');
    await settle();
    equal(el.querySelector('.pp-recipe-empty').textContent, 'Tap the heart on a recipe to keep it here.');
  });
}

export async function aClosedScreenIgnoresLateNews() {
  await on('ideas', async ({ view, controller }) => {
    const late = controller.resume();
    view.destroy();
    await late;
    equal(view.el, null);
    view.showAIUnavailableMessage(new Error('late')); // nor does it draw on it
    equal(view.el, null);
  });
}
