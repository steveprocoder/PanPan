/* Helper, not on class diagram · tests for RecipeRankingService: what an ingredient draws on, statuses, the score, stand-ins, servings, and the order changing with the kitchen, the picks, food going off and cookware (Sprint 2's T2.3) */
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { collections } from '../../../../core/feature-registry.js';
import { addDays, today } from '../../../../core/util/dates.js';
import { poolFor } from '../../../inventory/index.js';
import { RecipeDatabase } from '../../sources/database/services/RecipeDatabase.js';
import { SampleRecipeSource } from '../../sources/database/services/SampleRecipeSource.js';
import { RecipeFilter } from '../models/RecipeFilter.js';
import { RecipeRankingService } from '../services/RecipeRankingService.js';
import { assert, deepEqual, equal, throws } from '../../../../tools/assert.js';

async function setup() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const store = await new LocalRepository({ source, collections }).loadInventory();
  const recipes = await new RecipeDatabase(new SampleRecipeSource({ search: '' })).getAllRecipes();
  const service = new RecipeRankingService({ recipes });
  return {
    store, recipes, service,
    recipe: (title) => recipes.find((recipe) => recipe.title === title),
    batch: (id) => store.batches.find((batch) => batch.batchId === id),
    /** Use up every batch of a family, as binning all of it does */
    binAll: (familyId) => store.getBatchesByFamily(familyId).forEach((batch) => batch.consume(batch.amount)),
    ranked: (picks = [], limit = null) => service.rank(store, new RecipeFilter({ prioritisedFamilyIds: picks, maxPreparationMinutes: limit })),
  };
}
const titles = (matches) => matches.map((match) => match.recipe.title);
const scoreOf = (matches, title) => matches.find((match) => match.recipe.title === title).overallScore;
const availabilityOf = (match, itemId) => match.availabilities.find((availability) => availability.ingredient.itemId === itemId);

export async function theSeedKitchenRanksByWhatItHasAndWhatIsGoingOff() {
  const { ranked } = await setup();
  deepEqual(ranked().map((match) => [match.recipe.title, match.overallScore]), [
    ['Creamy mushroom pasta', 14], ['Big crunchy salad', 14],
    ['Chicken tomato pasta', 12], ['Chicken stir-fry', 12], ['BLT sandwich', 12],
    ['Veggie omelette', 10], ['Steak and chips', 10], ['Fish with crispy potatoes', 10],
    ['Banana pancakes', -3.5]], 'equal scores keep the order of the database');
}

export async function aMatchExplainsItsScore() {
  const { ranked } = await setup();
  const match = ranked(['fam-banana']).find(({ recipe }) => recipe.title === 'Banana pancakes');
  deepEqual([match.matchId, match.requestedServings, match.availabilityScore, match.expiryPriorityScore, match.cookwareScore, match.overallScore, match.maxServings],
    ['match-rec-banana-pancakes-2', 2, 0.75, 14, -15, 6.5, 0]);
  deepEqual(match.validate(), []);
  for (const availability of match.availabilities) deepEqual(availability.validate(), []);
}

/* Sprint 2's T2.3: recipes came in a fixed order, from the picks only, with nothing said about missing ingredients */

export async function theOrderChangesWhenTheKitchenChanges() {
  const { ranked, binAll } = await setup();
  const before = titles(ranked());
  binAll('fam-chicken');
  const after = titles(ranked());
  deepEqual(before.slice(2, 5), ['Chicken tomato pasta', 'Chicken stir-fry', 'BLT sandwich']);
  deepEqual(after.slice(2), ['BLT sandwich', 'Chicken tomato pasta', 'Veggie omelette', 'Steak and chips', 'Fish with crispy potatoes', 'Chicken stir-fry', 'Banana pancakes'],
    'both chicken recipes drop; the pasta less, as it still uses food going off');
  equal(after.length, before.length, 'the same recipes');
}

export async function aPickMovesItsRecipeToTheTop() {
  const { ranked } = await setup();
  equal(titles(ranked(['fam-fish']))[0], 'Fish with crispy potatoes');
  equal(titles(ranked(['fam-beef']))[0], 'Steak and chips');
  deepEqual(titles(ranked(['fam-banana', 'fam-eggs'])).slice(0, 2), ['Veggie omelette', 'Banana pancakes'], 'two picks outweigh a missing blender');
}

export async function foodGoingOffLiftsItsRecipe() {
  const { ranked, batch } = await setup();
  equal(scoreOf(ranked(), 'Steak and chips'), 10);
  batch('batch-005').bestBeforeDate = addDays(today(), 2);
  equal(scoreOf(ranked(), 'Steak and chips'), 12);
  batch('batch-005').bestBeforeDate = addDays(today(), 3);
  equal(scoreOf(ranked(), 'Steak and chips'), 10, '3 days is not going off yet');
}

export async function missingCookwareDropsARecipe() {
  const { ranked, store } = await setup();
  store.cookware.find((item) => item.cookwareId === 'cw-saucepan').setOwned(false);
  const matches = ranked();
  equal(scoreOf(matches, 'Creamy mushroom pasta'), -1);
  equal(titles(matches)[0], 'Big crunchy salad');
}

export async function everyMatchListsItsShortfalls() {
  const { ranked, binAll } = await setup();
  binAll('fam-chicken');
  const shortfalls = Object.fromEntries(ranked().map((match) => [match.recipe.title, match.getShortfalls().map(({ ingredient }) => ingredient.displayText)]));
  deepEqual(shortfalls['Chicken tomato pasta'], ['Chicken (breast)']);
  deepEqual(shortfalls['Chicken stir-fry'], ['Chicken (diced)']);
  deepEqual(shortfalls['Banana pancakes'], ['Honey']);
  deepEqual(shortfalls['Veggie omelette'], []);
}

export async function onlyRecipesTheFilterLetsThroughAreRanked() {
  const { ranked } = await setup();
  deepEqual(titles(ranked([], 15)), ['Big crunchy salad', 'BLT sandwich', 'Veggie omelette', 'Banana pancakes']);
}

export async function eachIngredientHasAStatusAndItsGrams() {
  const { service, store, recipe, batch } = await setup();
  const pasta = recipe('Chicken tomato pasta');
  const at = (servings) => service.matchRecipe(pasta, store, servings);
  const chicken = (match) => { const a = availabilityOf(match, 'item-chicken-breast'); return [a.status, a.requiredGrams, a.availableGrams, a.shortfallGrams]; };
  deepEqual(chicken(at(2)), ['HAVE', 300, 300, 0]);
  deepEqual(chicken(at(4)), ['PARTIAL', 600, 300, 300], 'the diced chicken is not counted: there is breast');
  batch('batch-001').consume(2);
  equal(chicken(at(2))[0], 'HAVE', 'now the rest of the family stands in');
  equal(availabilityOf(at(2), 'item-chicken-breast').substitute.itemId, 'item-chicken-diced', 'the one that expires soonest');
  const pancakes = service.matchRecipe(recipe('Banana pancakes'), store, 2);
  const honey = availabilityOf(pancakes, 'item-honey');
  deepEqual([honey.status, honey.availableGrams, honey.shortfallGrams, honey.pool.length], ['MISSING', 0, 30, 0]);
  equal(pancakes.isFullyAvailable(), false);
}

export async function almostEnoughIsEnough() {
  const { service, store, recipe, batch } = await setup();
  const status = (amount) => { batch('batch-032').amount = amount; return availabilityOf(service.matchRecipe(recipe('Creamy mushroom pasta'), store, 2), 'item-mushroom-chestnut').status; };
  deepEqual([status(245), status(244)], ['HAVE', 'PARTIAL'], '98% of 250 g');
}

export async function withNoAmountHavingSomeIsEnough() {
  const { service, store, recipe } = await setup();
  const pasta = recipe('Chicken tomato pasta');
  pasta.ingredients[0].setQuantity(null, 'some');
  const match = service.matchRecipe(pasta, store, 2);
  deepEqual([match.getUnverifiedIngredients().length, match.getShortfalls().length, match.isFullyAvailable()], [0, 0, true]);
  equal(match.maxServings, 2, 'the others decide');
  const [first] = pasta.ingredients;
  store.batches = store.batches.filter((other) => store.catalogue.findItem(other.itemId).familyId !== first.familyId);
  deepEqual(service.matchRecipe(pasta, store, 2).getShortfalls().map(({ ingredient, status }) => [ingredient, status]), [[first, 'MISSING']], 'with none of it, it can go on the list');
  Object.assign(first, { itemId: null, familyId: null });
  equal(service.matchRecipe(pasta, store, 2).getUnverifiedIngredients().length, 1, 'what isn’t in the catalogue can’t be checked');
}

export async function expiredFoodAndMealPrepAreNeverUsed() {
  const { store } = await setup();
  deepEqual(poolFor(store, { itemId: 'item-onion-spring', familyId: 'fam-onion' }).map((batch) => batch.itemId), ['item-onion-red', 'item-onion-brown'], 'the spring onion has expired; the others stand in, soonest first');
  deepEqual(poolFor(store, { itemId: 'item-beef-mince', familyId: 'fam-beef' }).map((batch) => batch.batchId), ['batch-005']);
  const prep = store.catalogue.findItem('item-prep-chicken-stir-fry');
  deepEqual(poolFor(store, prep), []);
}

export async function theStandInIsTheFamilysSoonest() {
  const { service, store, recipe } = await setup();
  const match = service.matchRecipe(recipe('Creamy mushroom pasta'), store, 2);
  deepEqual(match.getSubstitutions().map((item) => item.itemId), ['item-cheese-mozzarella']);
  const parmesan = match.recipe.ingredients.find((ingredient) => ingredient.itemId === 'item-cheese-parmesan');
  deepEqual(service.findSubstitutes(parmesan).map((item) => item.itemId), ['item-cheese-mozzarella', 'item-cheese-cheddar']);
}

export async function maxServingsIsTheScarcestIngredient() {
  const { service, store, recipe, binAll } = await setup();
  const most = (title) => service.matchRecipe(recipe(title), store, 1).maxServings;
  deepEqual([most('Chicken tomato pasta'), most('BLT sandwich'), most('Banana pancakes')], [2, 3, 0]);
  binAll('fam-bacon');
  equal(most('BLT sandwich'), 0);
}

export async function scoringNeedsAKitchenFirst() {
  const { service, store, recipe, recipes } = await setup();
  const pasta = recipe('Chicken tomato pasta');
  const fresh = new RecipeRankingService({ recipes });
  for (const method of ['scoreAvailability', 'scoreExpiryPriority', 'maxServings']) throws(() => fresh[method](pasta), method);
  throws(() => fresh.findSubstitutes(pasta.ingredients[0]));
  service.rank(store, new RecipeFilter({ prioritisedFamilyIds: ['fam-pasta'] }));
  deepEqual([service.scoreAvailability(pasta), service.scoreExpiryPriority(pasta), service.maxServings(pasta)], [1, 12, 2], 'at its own servings');
  service.matchRecipe(pasta, store, 4);
  equal(service.scoreAvailability(pasta), 5 / 6, 'at 4 servings, as asked last');
}
