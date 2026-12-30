/* Helper, not on class diagram · tests for "Make something up" on a page (they need one): the button while it works, the three picks, the error messages and Try again, leaving the screen, and the Generated chip on the Recipe page */
import { ApiError } from '../../../../core/data/api.js';
import { cookPicks } from '../../../inventory/index.js';
import { RecipeDetailView } from '../views/RecipeDetailView.js';
import { RecipeSuggestionView } from '../views/RecipeSuggestionView.js';
import { AIRecipeService } from '../services/AIRecipeService.js';
import { recipeSession } from '../services/recipe-session.js';
import { onRecipeScreen, settle } from './recipe-screen-setup.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

const onIdeas = (test, options = {}) => onRecipeScreen({ params: { screen: 'ideas' }, makeView: (controller) => new RecipeSuggestionView(controller), ...options }, async (kit) => {
  const part = (selector) => kit.el.querySelector(selector);
  const button = (words) => [...kit.el.querySelectorAll('button')].find((b) => b.textContent === words) ?? null;
  await test({ ...kit, part, button, names: () => [...kit.el.querySelectorAll('.pp-recipe-name')].map((name) => name.textContent), why: () => part('.pp-ideas-why').textContent });
});

/** An AI that waits for the test */
function slowAI() {
  const waiting = [];
  return { waiting, ai: new AIRecipeService({ api: () => new Promise((resolve, reject) => { waiting.push({ resolve, reject }); }) }) };
}

export async function theDemoShowsThreeToPickFrom() {
  await onIdeas(async ({ el, press, button, names, part }) => {
    equal(part('.pp-ideas-make .pp-mock').textContent, 'Mock');
    const before = names();
    await press('Make something up');
    deepEqual(names(), ['Eggs skillet', 'Eggs stir-fry', 'Eggs hash']);
    deepEqual([part('.pp-ideas-note').textContent, part('.pp-screen-title').textContent], ['Pick one', 'Try these']);
    deepEqual([...el.querySelectorAll('.pp-recipe-spot')].map((spot) => [...spot.querySelectorAll('.pp-recipe-notes .pp-chip')].map((chip) => chip.textContent)),
      [['⏱ 20 min', 'Generated'], ['⏱ 15 min', 'Generated'], ['⏱ 25 min', 'Generated']]);
    await press('PanPan’s recipes');
    deepEqual([names(), button('PanPan’s recipes'), part('.pp-ideas-note').textContent], [before, null, '']);
  }, { prepare: () => cookPicks.toggle('fam-eggs') });
}

export async function theButtonSaysThatItWorksAndAsksOnce() {
  const { ai, waiting } = slowAI();
  await onIdeas(async ({ button, part, inventory, repository }) => {
    const make = button('Make something up');
    const before = part('.pp-recipe-list').textContent;
    make.focus();
    make.click();
    make.click();
    await settle();
    deepEqual([waiting.length, make.disabled, make.getAttribute('aria-busy'), make.textContent], [1, true, 'true', 'Making something up…']);
    equal(getComputedStyle(make.firstElementChild).animationName, 'none', 'no pulse when motion is reduced');
    const [batch] = (await repository.loadInventory()).getBatchesByFamily('fam-sugar');
    await inventory.removeBatch(batch.batchId);
    await settle(100);
    deepEqual([button('Making something up…') === make, make.isConnected], [true, true], 'the same button when the kitchen changes');
    waiting[0].reject(new ApiError('x', 502));
    await settle();
    equal(part('.pp-recipe-list').textContent, before, 'the ideas stay');
  }, { ai });
}

export async function eachErrorSaysWhatToDo() {
  const { ai, waiting } = slowAI();
  await onIdeas(async ({ press, button, why }) => {
    const general = 'PanPan couldn’t make one up just now. Try one of these instead.';
    await press('Make something up');
    for (const error of [new ApiError('PanPan is busy', 503), new ApiError('x', 0), new ApiError('x', 502)]) {
      waiting.at(-1).reject(error);
      await settle();
      equal(why(), `${general}Try again`);
      deepEqual([button('Make something up'), document.activeElement], [null, button('Try again')], 'one button at a time, with the focus');
      await press('Try again');
      deepEqual([why(), button('Making something up…')?.disabled], ['', true]);
    }
    waiting.at(-1).reject(new ApiError('PanPan has made up enough for today. Try again tomorrow', 429));
    await settle();
    deepEqual([why(), button('Try again'), waiting.length], ['PanPan has made up enough for today. Try again tomorrow', null, 4]);
    deepEqual([button('Make something up').disabled, document.activeElement], [false, button('Make something up')]);
  }, { ai });
}

export async function withNoCardsItDoesNotPointAtThem() {
  await onIdeas(async ({ view, el, why }) => {
    const scene = { screen: 'ideas', cards: {}, actions: {} };
    view.showFilters({ maxPreparationMinutes: null }, scene);
    view.showMatches([], scene);
    assert(el.querySelector('.pp-ideas-make button'), 'the button is there without ideas too');
    view.showAIUnavailableMessage(new ApiError('x', 502));
    equal(why(), 'PanPan couldn’t make one up just now.Try again');
  });
}

export async function leavingWhileItWorksOpensNothing() {
  const { ai, waiting } = slowAI();
  await onIdeas(async ({ view, press }) => {
    await press('Make something up');
    view.destroy();
    waiting[0].reject(new ApiError('x', 502));
    await settle();
    deepEqual([view.el, recipeSession.running], [null, null]);
  }, { ai });
}

export async function theRecipePageSaysThatItWasMadeUp() {
  const chips = (el) => [...el.querySelectorAll('.pp-recipe-made, .pp-recipe-top .pp-mock')].map((chip) => chip.textContent);
  await onRecipeScreen({ params: { recipeId: 'rec-banana-pancakes' }, makeView: (controller) => new RecipeDetailView(controller) }, async ({ el, controller }) => {
    deepEqual([chips(el), el.textContent.includes('Made up by AI')], [[], false]);
    const [recipe] = await controller.generateAIRecipe(['fam-eggs']);
    await controller.enter({ recipeId: recipe.recipeId });
    deepEqual(chips(el), ['Generated', 'Mock']);
    assert(el.textContent.includes('Made up by AI. Check it before you cook, above all for allergies.'));
    assert(![...el.querySelectorAll('button')].some((button) => button.textContent === 'Edit'), 'it isn’t yours to edit');
  });
}
