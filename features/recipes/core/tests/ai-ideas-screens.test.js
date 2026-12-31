/* Helper, not on class diagram · tests for "Make something up" on a page (they need one): the picture while it works, the three picks, asking for others, the error messages and Try again, leaving the screen, and the Generated chip on the Recipe page */
import { ApiError } from '../../../../core/data/api.js';
import { cookPicks } from '../../../inventory/index.js';
import { MacroController } from '../../../macros/index.js';
import { ShoppingListController } from '../../../shopping/index.js';
import { RecipeDetailView } from '../views/RecipeDetailView.js';
import { RecipeSuggestionView } from '../views/RecipeSuggestionView.js';
import { AIRecipeService } from '../services/AIRecipeService.js';
import { recipeSession } from '../services/recipe-session.js';
import { onRecipeScreen, settle } from './recipe-screen-setup.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

/** The Recipe page with this test's kitchen, not the app's */
const recipePage = (controller, repository) => new RecipeDetailView(controller, { shopping: new ShoppingListController({ repository }), macros: new MacroController({ repository }) });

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

export async function thePictureShowsWhileItWorksAndItAsksOnce() {
  const { ai, waiting } = slowAI();
  await onIdeas(async ({ button, part, inventory, repository }) => {
    const make = button('Make something up');
    const before = part('.pp-recipe-list').textContent;
    make.focus();
    make.click();
    make.click();
    await settle();
    const picture = part('.pp-toss-scene');
    deepEqual([waiting.length, part('.pp-making').hidden, part('.pp-screen-body').inert, picture?.dataset.state, part('.pp-toss-line').textContent],
      [1, false, true, 'loading', 'Making something up…']);
    deepEqual([make.textContent, make.hasAttribute('aria-busy')], ['Make something up', false], 'the picture says it, not the button');
    const [batch] = (await repository.loadInventory()).getBatchesByFamily('fam-sugar');
    await inventory.removeBatch(batch.batchId);
    await settle(100);
    deepEqual([part('.pp-toss-scene') === picture, picture.isConnected, button('Make something up') === make], [true, true, true], 'the same picture and button when the kitchen changes');
    waiting[0].reject(new ApiError('x', 502));
    await settle();
    deepEqual([part('.pp-making').hidden, part('.pp-screen-body').inert, part('.pp-recipe-list').textContent], [true, false, before], 'the picture goes and the ideas stay');
  }, { ai });
}

export async function eachErrorSaysWhatToDo() {
  const { ai, waiting } = slowAI();
  await onIdeas(async ({ press, button, why, part }) => {
    const general = 'PanPan couldn’t make one up just now. Try one of these instead.';
    await press('Make something up');
    for (const error of [new ApiError('PanPan is busy', 503), new ApiError('x', 0), new ApiError('x', 502)]) {
      waiting.at(-1).reject(error);
      await settle();
      equal(why(), `${general}Try again`);
      deepEqual([button('Make something up'), document.activeElement], [null, button('Try again')], 'one button at a time, with the focus');
      await press('Try again');
      deepEqual([why(), part('.pp-making').hidden], ['', false], 'the picture shows again');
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
  await onRecipeScreen({ params: { recipeId: 'rec-banana-pancakes' }, makeView: recipePage }, async ({ el, controller }) => {
    deepEqual([chips(el), el.textContent.includes('Made up by AI')], [[], false]);
    const [recipe] = await controller.generateAIRecipe(['fam-eggs']);
    await controller.enter({ recipeId: recipe.recipeId });
    deepEqual(chips(el), ['Generated', 'Mock']);
    assert(el.textContent.includes('Made up by AI. Check it before you cook, above all for allergies.'));
    assert(![...el.querySelectorAll('button')].some((button) => button.textContent === 'Edit'), 'it isn’t yours to edit');
  });
}

export async function threeOthersAsksWhatPutYouOffFirst() {
  await onIdeas(async ({ press, button, part, names, repository }) => {
    const make = button('Make something up');
    make.focus();
    await press('Make something up');
    deepEqual([make.textContent, document.activeElement === make, part('.pp-ideas-off').hidden], ['Show me 3 others', true, true], 'the same button');
    await press('Show me 3 others');
    const chips = [...part('.pp-ideas-off').querySelectorAll('button')];
    deepEqual([chips.map((chip) => chip.textContent), document.activeElement === chips[0], make.getAttribute('aria-expanded')], [['Odd mix', 'Too long', 'Not my taste', 'Just show me others'], true, 'true']);
    await press('Show me 3 others');
    deepEqual([part('.pp-ideas-off').hidden, names()[0]], [true, 'Eggs skillet'], 'a second tap closes it');
    const reasons = [['Odd mix', 'mix'], ['Too long', 'long'], ['Not my taste', 'taste'], ['Just show me others', null]];
    for (const [i, [words, reason]] of reasons.entries()) {
      await press('Show me 3 others');
      await press(words);
      deepEqual([names()[0], part('.pp-ideas-off').hidden, document.activeElement === make], [`Eggs skillet ${i + 2}`, true, true]);
      equal((await repository.loadUserProfile('user-1')).recipeTurnedDown.at(-1).reason, reason);
    }
    await press('PanPan’s recipes');
    deepEqual([make.textContent, make.hasAttribute('aria-expanded')], ['Make something up', false]);
  }, { prepare: () => cookPicks.toggle('fam-eggs') });
}

export async function tryAgainKeepsTheReason() {
  const { ai, waiting } = slowAI();
  await onIdeas(async ({ press, button, repository }) => {
    const profile = await repository.loadUserProfile('user-1');
    equal(profile.recipeTurnedDown.length, 0);
    await press('Make something up');
    waiting[0].resolve({ recipes: [{ title: 'One', baseServings: 2, preparationMinutes: 5, cookingMinutes: 5, cookwareIds: [], ingredients: [], steps: [] }] });
    await settle();
    await press('Show me 3 others');
    await press('Too long');
    waiting[1].reject(new ApiError('x', 502));
    await settle();
    equal(button('Show me 3 others'), null);
    await press('Try again');
    const rows = (await repository.loadUserProfile('user-1')).recipeTurnedDown;
    deepEqual([waiting.length, rows.map((row) => row.reason)], [3, ['long']]);
  }, { ai });
}
