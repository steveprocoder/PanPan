/* Helper, not on class diagram · tests for RecipeController: ideas with and without the database, the time filter, opening, scaling, swapping and saving a recipe, and what it hands each screen */
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { on } from '../../../../core/event-bus.js';
import { collections } from '../../../../core/feature-registry.js';
import { addDays, today } from '../../../../core/util/dates.js';
import { FoodBatch, cookPicks } from '../../../inventory/index.js';
import { ShoppingListController } from '../../../shopping/index.js';
import { RecipeDatabase } from '../../sources/database/services/RecipeDatabase.js';
import { SampleRecipeSource } from '../../sources/database/services/SampleRecipeSource.js';
import { RecipeController } from '../controllers/RecipeController.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { AIRecipeService } from '../services/AIRecipeService.js';
import { recipeSession } from '../services/recipe-session.js';
import { assert, deepEqual, equal, rejects } from '../../../../tools/assert.js';

const PASTA = 'rec-chicken-tomato-pasta';
const PANCAKES = 'rec-banana-pancakes';

/** The database source on its own sample source, so a test can switch it off */
function databaseSource({ search = '', broken = false } = {}) {
  const database = new RecipeDatabase(new SampleRecipeSource({ search }));
  return {
    id: 'database', icon: 'list', isAvailable: () => database.isAvailable(),
    listRecipes: async (filter) => {
      if (broken) throw new Error('No connection');
      return (await database.getAllRecipes()).filter((recipe) => filter.matches(recipe));
    },
    getRecipe: (id) => database.getRecipe(id),
  };
}

async function setup(options) {
  recipeSession.reset();
  cookPicks.clear();
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const sources = [databaseSource(options)];
  const open = async (params) => {
    const controller = new RecipeController({ repository, sources, ai: new AIRecipeService({ demoWait: 0 }) });
    const shown = {};
    controller.attach(Object.fromEntries(['showFilters', 'showMatches', 'showClosestMatches', 'showRecipe', 'showAvailability', 'showCookwareStatus', 'showScaledIngredients', 'showMissingActions']
      .map((name) => [name, (...args) => { shown[name] = args; shown.last = name; }])));
    await controller.enter(params);
    return { controller, shown };
  };
  const store = await repository.loadInventory();
  const binAll = async (familyId) => {
    const now = await repository.loadInventory();
    now.getBatchesByFamily(familyId).forEach((batch) => batch.consume(batch.amount));
    await repository.saveInventory(now);
  };
  return { repository, open, store, binAll, controller: new RecipeController({ repository, sources, ai: new AIRecipeService({ demoWait: 0 }) }) };
}
const titles = (matches) => matches.map((match) => match.recipe.title);

export async function ideasAreEveryRecipeRankedAgainstTheKitchen() {
  const { controller } = await setup();
  const matches = await controller.suggestRecipes(new RecipeFilter());
  equal(matches.length, 9, 'one per recipe, saved or not');
  equal(matches[0].recipe.title, 'Creamy mushroom pasta');
  equal(matches.find((match) => match.recipeId === PASTA).recipe.saved, true, 'the saved copy is the one used');
  assert(matches.every((match) => match.availabilities.length === match.recipe.getIngredients().length));
}

export async function ideasReadThePicksEachTime() {
  const { controller } = await setup();
  const filter = new RecipeFilter({ prioritisedFamilyIds: ['fam-beef'] });
  cookPicks.toggle('fam-fish');
  equal(titles(await controller.suggestRecipes(filter))[0], 'Fish with crispy potatoes');
  deepEqual(filter.prioritisedFamilyIds, ['fam-fish']);
  cookPicks.clear();
}

export async function withoutTheDatabaseOnlySavedRecipesAreRanked() {
  for (const options of [{ search: '?recipes=offline' }, { broken: true }]) {
    const { controller, open } = await setup(options);
    deepEqual(titles(await controller.suggestRecipes(new RecipeFilter())), ['Chicken tomato pasta', 'Banana pancakes']);
    const { shown } = await open({ screen: 'ideas' });
    equal(shown.showMatches[1].onlySaved, true);
  }
  const { open } = await setup();
  equal((await open({ screen: 'ideas' })).shown.showMatches[1].onlySaved, false);
}

export async function ideasShowTheBestThreeAndTheTimeFilter() {
  const { open } = await setup();
  const { shown } = await open({ screen: 'ideas' });
  deepEqual(titles(shown.showMatches[0]), ['Creamy mushroom pasta', 'Big crunchy salad', 'Chicken tomato pasta']);
  await shown.showMatches[1].actions.limitTime(15);
  equal(shown.showFilters[0].maxPreparationMinutes, 15);
  deepEqual(titles(shown.showMatches[0]), ['Big crunchy salad', 'BLT sandwich', 'Veggie omelette']);
  const again = await open({ screen: 'ideas' });
  deepEqual(titles(again.shown.showMatches[0]), titles(shown.showMatches[0]), 'the filter lasts for the session');
  await again.shown.showMatches[1].actions.clearFilters();
  equal(again.shown.showMatches[0][0].recipe.title, 'Creamy mushroom pasta');
}

export async function nothingFullyAvailableShowsTheClosest() {
  const { open, repository } = await setup();
  const store = await repository.loadInventory();
  for (const batch of store.getActiveBatches()) if (store.catalogue.findItem(batch.itemId).familyId !== 'fam-pasta') batch.consume(batch.amount);
  await repository.saveInventory(store);
  const { shown } = await open({ screen: 'ideas' });
  equal(shown.last, 'showClosestMatches');
  equal(shown.showClosestMatches[0].length, 3);
}

export async function cardsSayWhatIsMissing() {
  const { open } = await setup();
  cookPicks.toggle('fam-banana');
  cookPicks.toggle('fam-eggs');
  const { shown } = await open({ screen: 'ideas' });
  const [matches, { cards }] = shown.showMatches;
  deepEqual(cards[matches[1].matchId], {
    recipeId: PANCAKES, name: 'Banana pancakes', icons: ['banana', 'eggs', 'milk', 'honey'], short: 1, ready: false,
    missing: [{ icon: 'blender', name: 'blender' }], unfinished: false, notes: [], label: 'Banana pancakes, 1 missing, needs blender', missingLabel: 'You don’t have: blender',
  });
  equal(cards[matches[0].matchId].label, 'Veggie omelette, you have everything');
  cookPicks.clear();
}

export async function theTilesAreTheFoodYouCanStillUse() {
  const { open, repository } = await setup();
  const store = await repository.loadInventory();
  store.addBatch(new FoodBatch({ batchId: 'batch-old', itemId: 'item-honey', locationId: 'fridge-1', inventoryId: store.inventoryId, amount: 100, bestBeforeDate: addDays(today(), -1) }));
  await repository.saveInventory(store);
  const { shown } = await open({ screen: 'pick' });
  const { tiles } = shown.showFilters[1];
  equal(new Set(tiles.map((tile) => tile.familyId)).size, tiles.length, 'one per family');
  assert(!tiles.some((tile) => tile.familyId === 'fam-honey'), 'expired food is left out');
  assert(!tiles.some((tile) => store.catalogue.findFamily(tile.familyId).foodType === 'Meal prep'), 'and meal prep');
  deepEqual(tiles.map((tile) => tile.days), tiles.map((tile) => tile.days).sort((a, b) => a - b), 'soonest first');
  const offs = tiles.filter((tile) => tile.goingOff);
  assert(offs.length && offs.every((tile) => tile.urgency === 'is-urgent' && tile.days <= 2));
  for (const tile of tiles) equal(tile.daysText, tile.days > 30 ? '30+' : String(tile.days));
  assert(/, 1 day left$/.test(tiles.find((tile) => tile.days === 1).label));
}

export async function savedRecipesComeNewestFirstWithTheirBadges() {
  const { open } = await setup();
  const { shown } = await open({ screen: 'saved' });
  await shown.showMatches[1].actions.openTab('saved');
  const [matches, { cards }] = shown.showMatches;
  deepEqual(titles(matches), ['Chicken tomato pasta', 'Banana pancakes']);
  deepEqual(matches.map((match) => cards[match.matchId].short), [0, 1]);
}

export async function selectingPrefersTheSavedCopy() {
  const { controller, repository } = await setup();
  const [saved] = await repository.loadSavedRecipes();
  saved.preparationMinutes = 1;
  await repository.saveRecipe(saved);
  const recipe = await controller.selectRecipe(PASTA);
  deepEqual([recipe.preparationMinutes, recipe.saved], [1, true]);
  equal(recipe.getIngredients()[0].item.itemId, recipe.getIngredients()[0].itemId, 'with its food');
  deepEqual(recipe.getCookware().map((item) => item.cookwareId), recipe.cookwareIds, 'and cookware');
  equal((await controller.selectRecipe('rec-veggie-omelette')).saved, false);
  equal(await controller.selectRecipe('rec-nobody'), null);
  equal(await controller.selectRecipe(undefined), null);
}

export async function servingsGoFromOneToTwelve() {
  const { controller } = await setup();
  equal(await controller.changeServings(3), null, 'nothing is open yet');
  await controller.selectRecipe(PASTA);
  deepEqual([(await controller.changeServings(0)).requestedServings, (await controller.changeServings(13)).requestedServings], [1, 12]);
  const match = await controller.changeServings(4);
  deepEqual([match.matchId, match.maxServings, match.isFullyAvailable()], [`match-${PASTA}-4`, 2, false]);
}

export async function quickStepsEndOnTheLastOne() {
  const { open } = await setup();
  const { controller, shown } = await open({ recipeId: PASTA });
  await Promise.all([3, 4, 5].map((servings) => controller.changeServings(servings)));
  deepEqual([shown.showRecipe[1].servings, shown.showAvailability[0].requestedServings], [5, 5]);
}

export async function swappingUsesAnotherItemOfTheFamily() {
  const { open } = await setup();
  const { controller, shown } = await open({ recipeId: PASTA });
  await controller.swapIngredient(`${PASTA}-i2`, 'item-chicken-diced');
  equal(shown.showRecipe[1].rows[`${PASTA}-i2`].label, 'Chicken (diced)');
  equal(shown.showRecipe[1].match.availabilities[1].pool[0].itemId, 'item-chicken-diced');
  await rejects(() => controller.swapIngredient(`${PASTA}-i2`, 'item-honey'), 'another family is not a substitute');
}

export async function theHeartSavesAFullCopyAndTakesItOutAgain() {
  const { open, repository } = await setup();
  const heard = [];
  const stop = on('recipes:saved', (event) => heard.push(event));
  const { controller, shown } = await open({ recipeId: 'rec-veggie-omelette' });
  await Promise.all([controller.saveRecipe('rec-veggie-omelette'), controller.saveRecipe('rec-veggie-omelette')]);
  equal(shown.showRecipe[0].saved, true);
  const [newest] = await repository.loadSavedRecipes();
  deepEqual([newest.recipeId, newest.ingredients.length > 0, newest.steps.length > 0], ['rec-veggie-omelette', true, true]);
  await controller.saveRecipe('rec-veggie-omelette');
  equal((await repository.loadSavedRecipes()).length, 2);
  stop();
  deepEqual(heard, [{ recipeId: 'rec-veggie-omelette', saved: true }, { recipeId: 'rec-veggie-omelette', saved: false }], 'a double tap counts once');
}

export async function thePageSaysWhereEachFoodIs() {
  const { open, binAll } = await setup();
  const page = async (recipeId) => (await open({ recipeId })).shown.showRecipe[1];
  const pasta = await page(PASTA);
  deepEqual([pasta.time, pasta.ready, pasta.total, pasta.servings, pasta.leftToBuy, pasta.allListed], ['30 min', 6, 6, 2, null, false]);
  const chicken = pasta.rows[`${PASTA}-i2`];
  deepEqual([chicken.label, chicken.amount, chicken.tone, chicken.missing], ['Chicken (breast)', '×2 · 300 g', '', false]);
  const mushroom = await page('rec-creamy-mushroom-pasta');
  assert(Object.values(mushroom.rows).some((row) => /^using mozzarella · /i.test(row.where)), 'a stand-in is named');
  await binAll('fam-chicken');
  const without = (await page(PASTA)).rows[`${PASTA}-i2`];
  deepEqual([without.where, without.tone, without.missing, without.tile.card], ['none in the kitchen', 'is-missing', true, null]);
}

export async function aShortRowSaysHowMuchThereIs() {
  const { open } = await setup();
  const { controller, shown } = await open({ recipeId: PASTA });
  await controller.changeServings(4);
  const row = shown.showRecipe[1].rows[`${PASTA}-i2`];
  assert(row.where.startsWith('only 300 g · '), row.where);
  deepEqual([row.tone, row.amount], ['is-short', '×4 · 600 g']);
}

export async function onTheListMeansAnActiveList() {
  const { open, repository } = await setup();
  const page = async () => (await open({ recipeId: PANCAKES })).shown.showRecipe[1];
  const shopping = new ShoppingListController({ repository });
  const before = await page();
  deepEqual([before.allListed, before.leftToBuy], [false, null]);
  equal(before.rows[`${PANCAKES}-i4`].onList, false, 'honey is on the draft, but picks on Shopping Day are not a list yet');
  await shopping.enter({ make: true });
  const after = await page();
  deepEqual([after.allListed, after.leftToBuy, after.rows[`${PANCAKES}-i4`].onList], [true, 2, true]);
}

export async function aiRecipesGoToTheIdeasWithoutBeingSaved() {
  const { controller, repository } = await setup();
  const recipes = await controller.generateAIRecipe(['fam-banana']);
  deepEqual([recipes.length, recipes.every((recipe) => recipe.sourceType === 'generated' && !recipe.saved && !recipe.isMine)], [3, true]);
  equal((await repository.loadSavedRecipes()).some((recipe) => recipe.sourceType === 'generated'), false);
}

/** S2.9 allows 5 seconds for ideas */
export async function ideasAreFast() {
  const { controller } = await setup();
  const start = performance.now();
  await controller.suggestRecipes(new RecipeFilter());
  const ms = performance.now() - start;
  assert(ms < 1000, `took ${Math.round(ms)} ms`);
}
