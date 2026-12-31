/* Helper, not on class diagram · tests for your own and other people's recipes on Saved, Recipe ideas and the Recipe page (they need a page) */
import { newPartId, newRecipe } from '../services/own-recipes.js';
import { RecipeIngredient } from '../models/RecipeIngredient.js';
import { RecipeStep } from '../models/RecipeStep.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { MacroController } from '../../../macros/index.js';
import { ShoppingListController } from '../../../shopping/index.js';
import { RecipeDetailView } from '../views/RecipeDetailView.js';
import { RecipeSuggestionView } from '../views/RecipeSuggestionView.js';
import { onRecipeScreen, settle } from './recipe-screen-setup.js';
import { assert, deepEqual, equal } from '../../../../tools/assert.js';

/** The Recipe page with this test's kitchen, not the app's */
const recipePage = (controller, repository) => new RecipeDetailView(controller, { shopping: new ShoppingListController({ repository }), macros: new MacroController({ repository }) });

function make(fields, { finished = true } = {}) {
  const recipe = Object.assign(newRecipe(fields), fields);
  if (!finished) return recipe;
  recipe.ingredients = [new RecipeIngredient({ ingredientId: newPartId(recipe), recipeId: recipe.recipeId, displayText: '1 tsp vanilla' })];
  recipe.steps = [new RecipeStep({ stepId: newPartId(recipe), recipeId: recipe.recipeId, stepNumber: 1, instruction: 'Stir' })];
  return recipe;
}
const mine = make({ title: 'My soup', isPublic: true, creatorName: 'Sam', sourceUrl: 'https://www.tiktok.com/@a/video/1' });
const idea = make({ title: null, sourceUrl: 'https://example.com/pie' }, { finished: false });
const prepare = async ({ repository }) => { for (const recipe of [mine, idea]) await repository.saveRecipe(recipe); };
const names = (el) => [...el.querySelectorAll('.pp-recipe-name')].map((name) => name.textContent);
const onSaved = (test) => onRecipeScreen({ params: { screen: 'saved' }, prepare, makeView: (controller) => new RecipeSuggestionView(controller) }, test);

export async function eachTabHasItsOwnRecipes() {
  await onSaved(async ({ el, press }) => {
    equal(names(el).length, 10, 'it opens on Everyone');
    await press('Saved');
    deepEqual(names(el), ['Chicken tomato pasta', 'Banana pancakes'], 'Saved: the ones with a heart');
    await press('Mine');
    deepEqual(names(el), ['No name yet', 'My soup']);
    const [unfinished, finished] = el.querySelectorAll('.pp-recipe-spot');
    deepEqual([unfinished, finished].map((spot) => [...spot.querySelectorAll('.pp-recipe-notes .pp-chip')].map((chip) => chip.textContent)), [['example.com', 'Not finished'], ['TikTok', 'Public']]);
    assert(!unfinished.querySelector('.pp-recipe-badge') && finished.querySelector('.pp-recipe-badge'));
    await press('Everyone');
    equal(names(el)[0], 'My soup');
    equal(names(el).length, 10, 'and the nine PanPan has');
  });
}

export async function withNothingKeptSavedSaysWhatToDo() {
  const forget = async ({ repository }) => {
    for (const recipe of await repository.loadSavedRecipes()) {
      recipe.setSaved(false);
      await repository.saveRecipe(recipe);
    }
  };
  await onRecipeScreen({ params: { screen: 'saved' }, prepare: forget, makeView: (controller) => new RecipeSuggestionView(controller) }, async ({ el, press }) => {
    equal(names(el).length, 9);
    await press('Saved');
    assert(el.querySelector('.pp-recipe-empty'));
  });
}

export async function theLinkBoxSaysWhatIsWrong() {
  await onSaved(async ({ el, press }) => {
    const panel = el.querySelector('.pp-add-recipe');
    assert(panel.hidden);
    await press('Add a recipe');
    await press('Video or post');
    assert(!panel.hidden && /a video or a post/.test(panel.textContent));
    await press('Add');
    equal(panel.querySelector('[role="alert"]').textContent, 'Paste a link first');
    panel.querySelector('input').value = 'lasagne';
    await press('Add');
    equal(panel.querySelector('[role="alert"]').textContent, 'That doesn’t look like a link');
    await press('Website');
    assert(/BBC Good Food/.test(panel.textContent) && panel.querySelectorAll('input').length === 1);
    await press('Website');
    equal(panel.querySelector('input'), null, 'it closes again');
  });
}

export async function anUnfinishedRecipeIsNeverSuggested() {
  await onRecipeScreen({ params: { screen: 'ideas' }, prepare, makeView: (controller) => new RecipeSuggestionView(controller) }, async ({ controller }) => {
    const ids = (await controller.suggestRecipes(new RecipeFilter())).map((match) => match.recipeId);
    assert(ids.includes(mine.recipeId) && !ids.includes(idea.recipeId));
  });
}

export async function yourOwnPageHasEditInsteadOfAHeart() {
  await onRecipeScreen({ params: { recipeId: mine.recipeId }, prepare, makeView: recipePage }, async ({ el, controller, repository }) => {
    assert(el.querySelector('[aria-label="Edit this recipe"]') && !el.querySelector('.pp-recipe-heart'));
    assert(/Public/.test(el.textContent) && /check you have it/.test(el.textContent));
    const link = el.querySelector('a');
    deepEqual([link.textContent, link.getAttribute('href'), link.rel], ['Open TikTok', mine.sourceUrl, 'noopener noreferrer']);
    await controller.saveRecipe(mine.recipeId);
    assert((await repository.loadSavedRecipes()).some((recipe) => recipe.recipeId === mine.recipeId), 'the heart can’t lose it');
    const changed = (await repository.loadSavedRecipes()).find((recipe) => recipe.recipeId === mine.recipeId);
    changed.title = 'Better soup';
    await repository.saveRecipe(changed);
    await controller.resume();
    await settle();
    equal(el.querySelector('h1').textContent, 'Better soup');
  });
}

export async function someoneElsesPageSaysWhoMadeItAndHidesABadLink() {
  const theirs = make({ title: 'Pie', isMine: false, creatorName: 'Alex', sourceUrl: 'javascript:alert(1)' });
  await onRecipeScreen({ params: { recipeId: theirs.recipeId }, prepare: ({ repository }) => repository.saveRecipe(theirs), makeView: recipePage }, async ({ el }) => {
    assert(/By Alex/.test(el.textContent) && el.querySelector('.pp-recipe-heart') && !el.querySelector('[aria-label="Edit this recipe"]'));
    equal(el.querySelector('a'), null);
  });
}
