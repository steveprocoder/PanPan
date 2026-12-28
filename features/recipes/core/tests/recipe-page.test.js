/* Helper, not on class diagram · tests for the Recipe page on a page (they need one): its rows, servings and warning, cookware, the heart, the ticks, Add missing, the list bubble and what each button does */
import { ShoppingListController } from '../../../shopping/index.js';
import { RecipeController } from '../controllers/RecipeController.js';
import { RecipeDetailView } from '../views/RecipeDetailView.js';
import { onRecipeScreen, settle } from './recipe-screen-setup.js';
import { assert, deepEqual, equal, throws } from '../../../../tools/assert.js';

const PASTA = 'rec-chicken-tomato-pasta';
const PANCAKES = 'rec-banana-pancakes';
const on = (recipeId, test, prepare) => onRecipeScreen({
  params: { recipeId }, prepare, makeView: (controller, repository) => new RecipeDetailView(controller, { shopping: new ShoppingListController({ repository }) }),
}, test);
const buttons = (el) => [...el.querySelectorAll('.pp-ing-actions button')].map((button) => button.textContent);
const rowOf = (el, label) => [...el.querySelectorAll('.pp-ing-row')].find((row) => row.querySelector('.body').textContent === label);

export async function aRecipeYouCanMake() {
  await on(PASTA, async ({ el }) => {
    equal(el.querySelector('h1').textContent, 'Chicken tomato pasta');
    equal(el.querySelectorAll('.pp-hero-icons .pp-emoji').length, 4);
    equal(el.querySelector('.pp-recipe-ready.is-all').textContent, 'You have everything');
    deepEqual(buttons(el), ['Cook this']);
    equal(el.querySelectorAll('.pp-ing-row').length, 6);
    equal(el.querySelector('.pp-recipe-warn').childElementCount, 0);
    equal(el.querySelector('.pp-list-bubble'), null, 'no list yet');
    const cheese = rowOf(el, 'Cheese (parmesan)');
    assert(/using mozzarella/.test(cheese.textContent) && cheese.querySelector('.pp-ing-soon'), 'the stand-in is going off');
  });
}

export async function moreThanThereIsWarnsAndMakeItPutsItRight() {
  await on(PASTA, async ({ el, press, view }) => {
    const more = el.querySelector('[aria-label="One person more"]');
    more.focus();
    more.click();
    more.click();
    equal(view.selectedServings, 4, 'two quick taps');
    equal(el.querySelector('.pp-step-val').textContent, '4');
    await settle();
    equal(document.activeElement, more, 'the stepper keeps its focus');
    assert(/Only enough for 2 people/.test(el.querySelector('.pp-recipe-warn').textContent));
    const chicken = rowOf(el, 'Chicken (breast)');
    assert(/×4 · 600 g · only 300 g/.test(chicken.textContent), chicken.textContent);
    assert(chicken.querySelector('.pp-ing-where.is-short') && chicken.querySelector('[role="checkbox"]'), 'short, but there is some to prepare');
    deepEqual(buttons(el), ['Add missing to list', 'Cook anyway']);
    await press('Make it for 2');
    equal(view.selectedServings, 2);
    equal(el.querySelector('.pp-recipe-warn').childElementCount, 0);
    deepEqual(buttons(el), ['Cook this']);
  });
}

export async function servingsStopAtOneAndTwelve() {
  await on(PASTA, async ({ el, controller }) => {
    const [fewer, more] = el.querySelectorAll('.pp-step-btn');
    await controller.changeServings(1);
    deepEqual([fewer.disabled, more.disabled], [true, false]);
    await controller.changeServings(12);
    deepEqual([fewer.disabled, more.disabled], [false, true]);
  });
}

export async function missingFoodAndCookwareShow() {
  await on(PANCAKES, async ({ el }) => {
    equal(el.querySelector('.pp-recipe-ready').textContent, 'You have 3 of 4 ingredients');
    const honey = rowOf(el, 'Honey');
    assert(/none in the kitchen/.test(honey.textContent));
    deepEqual([honey.querySelector('.pp-ing-need').textContent, honey.querySelector('[role="checkbox"]')], ['Need', null]);
    const kit = [...el.querySelectorAll('.pp-recipe-kit')];
    deepEqual(kit.filter((chip) => chip.classList.contains('is-missing')).map((chip) => chip.textContent), ['Blender']);
  });
}

export async function addMissingPutsItOnTheList() {
  await on(PANCAKES, async ({ el, press, repository }) => {
    await press('Add missing to list');
    const list = await repository.loadShoppingList();
    deepEqual([list.status, list.entries.some((entry) => entry.itemId === 'item-honey')], ['active', true]);
    equal(rowOf(el, 'Honey').querySelector('.pp-ing-need').textContent, 'On list');
    const add = el.querySelector('.pp-ing-actions .pp-button');
    deepEqual([add.textContent, add.disabled], ['On your shopping list', true]);
    equal(el.querySelector('.pp-list-bubble').getAttribute('aria-label'), 'Shopping list in progress, 2 left to buy');
  });
}

export async function foodPanPanDoesNotKnowGoesOnTheListAsTyped() {
  await on(PANCAKES, async ({ el, press, repository }) => {
    assert(rowOf(el, '250 ml milk').querySelector('.pp-food-tile') && !/can’t check|none in/.test(rowOf(el, '250 ml milk').textContent), 'words that name a food are looked up');
    assert(/PanPan can’t check this one/.test(rowOf(el, 'Unicorn dust').textContent));
    equal(el.querySelector('.pp-recipe-ready').textContent, 'You have 2 of 4 ingredients');
    await press('Add missing to list');
    assert((await repository.loadShoppingList()).entries.some((entry) => entry.displayName === 'Unicorn dust' && !entry.itemId));
    assert(/on your shopping list/.test(rowOf(el, 'Unicorn dust').textContent));
    equal(el.querySelector('.pp-ing-actions .pp-button').disabled, true);
  }, async ({ repository }) => {
    const recipe = await new RecipeController({ repository }).selectRecipe(PANCAKES);
    for (const [i, displayText] of [[0, 'unicorn dust'], [2, '250 ml milk']]) {
      Object.assign(recipe.ingredients[i], { displayText, familyId: null, itemId: null });
      recipe.ingredients[i].setQuantity(null, null);
    }
    recipe.setSaved(true);
    await repository.saveRecipe(recipe);
  });
}

export async function thePageFollowsTheKitchen() {
  await on(PASTA, async ({ el, binAll }) => {
    await binAll('fam-garlic');
    await settle();
    assert(rowOf(el, 'Garlic').querySelector('.pp-ing-need'));
    deepEqual(buttons(el), ['Add missing to list', 'Cook anyway']);
  });
}

export async function tickingWhatIsPreparedStaysOnTheScreen() {
  await on(PASTA, async ({ el, controller }) => {
    const box = () => el.querySelector('[aria-label="Garlic prepared"]');
    equal(box().getAttribute('aria-checked'), 'false');
    box().focus();
    box().click();
    equal(box().getAttribute('aria-checked'), 'true');
    await controller.changeServings(1);
    deepEqual([box().getAttribute('aria-checked'), document.activeElement === box()], ['true', true], 'after the rows are drawn again');
    box().click();
    equal(box().getAttribute('aria-checked'), 'false');
  });
}

export async function theHeartGoesOnAndOff() {
  await on('rec-veggie-omelette', async ({ el, press, repository }) => {
    const heart = el.querySelector('.pp-recipe-heart');
    equal(heart.getAttribute('aria-pressed'), 'false');
    await press('Save this recipe');
    deepEqual([heart.getAttribute('aria-pressed'), heart.classList.contains('is-new')], ['true', true]);
    equal((await repository.loadSavedRecipes()).length, 3);
    await press('Save this recipe');
    deepEqual([heart.getAttribute('aria-pressed'), heart.classList.contains('is-new')], ['false', false]);
  });
  await on(PASTA, async ({ el }) => equal(el.querySelector('.pp-recipe-heart').classList.contains('is-new'), false, 'no beat when a saved recipe opens'));
}

export async function aTapOnATileOpensItsFoodCard() {
  await on(PANCAKES, async ({ el }) => {
    const tap = (label) => rowOf(el, label).querySelector('.pp-food-tile').click();
    tap('Milk');
    assert(el.querySelector('.pp-food-card'));
    tap('Milk');
    equal(el.querySelector('.pp-food-card'), null, 'tapped again');
    tap('Honey');
    equal(el.querySelector('.pp-food-card'), null, 'nothing to say about food you don’t have');
  });
}

export async function macrosWaitForPhase6() {
  await on(PASTA, async ({ view }) => throws(() => view.showMacrosPerServing({})));
}
