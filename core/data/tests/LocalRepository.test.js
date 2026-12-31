/* Helper, not on class diagram · tests for core/data/LocalRepository.js: the user profile, the kitchen, the receipts, the shopping list, the saved recipes, the food log and the daily goals go from seed to model and back, invalid models are refused, and a new datapoint is one schema line */
import { LocalRepository } from '../LocalRepository.js';
import { HardcodedDataSource } from '../sources/HardcodedDataSource.js';
import { UserProfile } from '../../../shared/user/models/UserProfile.js';
import { UserProfileSchema } from '../../../shared/user/schema/user-profile.schema.js';
import { collections as sharedCollections } from '../../../shared/collections.js';
import { collections as appCollections } from '../../feature-registry.js';
import { addDays, today } from '../../util/dates.js';
import { assert, deepEqual, equal, rejects } from '../../../tools/assert.js';

const FoodBatch = appCollections.foodBatches.model;
const InventoryTransaction = appCollections.inventoryTransactions.model;

async function repositoryWith(collections) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  return new LocalRepository({ source, collections });
}

export async function loadsTheSeededProfileAsAUserProfile() {
  const repo = await repositoryWith(sharedCollections);
  const profile = await repo.loadUserProfile('user-1');
  assert(profile instanceof UserProfile, 'a UserProfile model');
  equal(profile.expiryAlertDays, 3, 'the default alert period on the diagram');
  equal(profile.macroTrackingEnabled, true);
  equal(await repo.loadUserProfile('user-404'), null, 'an unknown user is null');
}

export async function savesAChangedProfile() {
  const repo = await repositoryWith(sharedCollections);
  const profile = await repo.loadUserProfile('user-1');
  profile.updatePreference('reducedMotion', true);
  equal(await repo.saveUserProfile(profile), true);
  profile.updatePreference('reducedMotion', false);
  equal((await repo.loadUserProfile('user-1')).reducedMotion, true, 'the saved value, not the later change');
}

export async function refusesAnInvalidProfile() {
  const repo = await repositoryWith(sharedCollections);
  const profile = await repo.loadUserProfile('user-1');
  profile.expiryAlertDays = 'soon';
  await rejects(() => repo.saveUserProfile(profile), 'expected validate() errors to stop the save');
}

export function theAppHasOneSharedRepository() {
  return import('../LocalRepository.js').then(({ repository }) => {
    assert(repository instanceof LocalRepository, 'repository is a LocalRepository');
    assert(repository.source instanceof HardcodedDataSource, "config.js says 'hardcoded'");
  });
}

/*
 * A new datapoint is one line (CLAUDE.md rule 7): a test-only profile model whose schema gains one line, favouriteFood.
 * Nothing else changes, yet the field comes in from the seed, through the source and the repository into the model,
 * and back out through save.
 */
class TestProfile extends UserProfile {
  static schema = {
    ...UserProfileSchema,
    favouriteFood: { type: 'text', default: 'toast' }, // the one new line
  };
}

export async function aNewDatapointIsOneSchemaLine() {
  const collections = {
    userProfiles: {
      model: TestProfile,
      seed: async () => ({ default: [{ userId: 'user-1', favouriteFood: 'cheese' }, { userId: 'user-2' }] }),
    },
  };
  const repo = await repositoryWith(collections);
  const profile = await repo.loadUserProfile('user-1');
  assert(profile instanceof TestProfile, 'the registered model is used');
  equal(profile.favouriteFood, 'cheese', 'from the seed into the model');
  equal((await repo.loadUserProfile('user-2')).favouriteFood, 'toast', 'a row without it gets the default');
  profile.favouriteFood = 'eggs';
  await repo.saveUserProfile(profile);
  equal((await repo.source.get('userProfiles', 'user-1')).favouriteFood, 'eggs', 'saved in the record');
  equal((await repo.loadUserProfile('user-1')).favouriteFood, 'eggs', 'and loaded back');
}

export async function loadsTheSeededKitchen() {
  const store = await (await repositoryWith(appCollections)).loadInventory();
  equal(store.inventoryId, 'inv-1');
  equal(store.batches.length, 47, 'used-up batches too, so undo can restore them');
  equal(store.getActiveBatches().length, 45);
  equal(store.cookware.length, 12);
  equal(store.transactions.length, 0);
  equal(store.catalogue.findItem('item-milk').familyId, 'fam-milk', 'with the catalogue');
}

export async function savesTheKitchenAndRemovesWhatLeftIt() {
  const repo = await repositoryWith(appCollections);
  const store = await repo.loadInventory();
  store.batches[0].updateAmount(1);
  store.removeBatch('batch-002');
  store.addBatch(new FoodBatch({ batchId: 'batch-new', itemId: 'item-milk', locationId: 'loc-door', inventoryId: 'inv-1', amount: 250 }));
  equal(await repo.saveInventory(store), true);
  const again = await repo.loadInventory();
  equal(again.batches[0].amount, 1);
  equal(again.batches.some((batch) => batch.batchId === 'batch-002'), false);
  equal(again.batches.at(-1).batchId, 'batch-new', 'new food goes last');
}

export async function savesNothingWhenOneBatchIsInvalid() {
  const repo = await repositoryWith(appCollections);
  const store = await repo.loadInventory();
  store.batches[0].updateAmount(1);
  store.batches[5].amount = -3;
  await rejects(() => repo.saveInventory(store));
  equal((await repo.loadInventory()).batches[0].amount, 2, 'the valid change was not saved either');
}

export async function transactionsComeBackNewestFirst() {
  const repo = await repositoryWith(appCollections);
  const row = (transactionId, occurredAt) => new InventoryTransaction({ transactionId, batchId: 'batch-001', inventoryId: 'inv-1', transactionType: 'bin', amount: 1, occurredAt });
  await repo.saveTransaction(row('tx-1', '2026-01-01T10:00:00.000Z'));
  await repo.saveTransaction(row('tx-2', '2026-01-02T10:00:00.000Z'));
  deepEqual((await repo.loadInventory()).transactions.map((t) => t.transactionId), ['tx-2', 'tx-1']);
}

export async function placesComeInOrderAndCanBeRenamed() {
  const repo = await repositoryWith(appCollections);
  const places = await repo.loadStorageLocations();
  equal(places.length, 16);
  equal(places[0].locationId, 'loc-shelf1');
  places[0].rename('Pasta');
  equal(await repo.saveStorageLocation(places[0]), true);
  equal((await repo.loadStorageLocations())[0].locationName, 'Pasta');
}

const Receipt = appCollections.receipts.model;
const ReceiptLine = appCollections.receiptLines.model;

export async function loadsTheSeededReceiptsNewestFirstWithTheirLines() {
  const receipts = await (await repositoryWith(appCollections)).loadReceipts();
  deepEqual(receipts.map((receipt) => receipt.receiptId), ['rcpt-3', 'rcpt-2', 'rcpt-1'], 'newest first');
  deepEqual(receipts.map((receipt) => receipt.lines.length), [7, 6, 10]);
  equal(receipts.every((receipt) => receipt.status === 'confirmed' && receipt.validate().length === 0), true);
  const bag = receipts[2].lines.find((line) => line.printedName === 'BAG FOR LIFE');
  deepEqual([bag.foodLine, bag.itemId], [false, null], 'the bag stays on the receipt, greyed');
  equal(receipts[2].lines[0].lineId, 'line-1-01');
  equal(receipts[2].totalPrice, 31.1);
}

export async function savesAReceiptWithItsLinesAndRemovesTheOnesTakenOff() {
  const repo = await repositoryWith(appCollections);
  const receipt = new Receipt({ receiptId: 'rcpt-new', purchaseDate: addDays(today(), 0), totalPrice: 4.7, status: 'draft' });
  const line = (lineId, itemId) => new ReceiptLine({ lineId, printedName: 'X', quantity: 1, unit: 'unit', itemId });
  for (const l of [line('a', 'item-milk'), line('b', 'item-eggs')]) receipt.addLine(l);
  equal(await repo.saveReceipt(receipt), true);
  let loaded = (await repo.loadReceipts())[0];
  deepEqual([loaded.receiptId, loaded.status, loaded.lines.map((l) => l.lineId)], ['rcpt-new', 'draft', ['a', 'b']], 'the new one is on top of its day');
  receipt.removeLine('a');
  receipt.addLine(line('c', 'item-butter'));
  receipt.confirm();
  await repo.saveReceipt(receipt);
  loaded = (await repo.loadReceipts())[0];
  deepEqual([loaded.status, loaded.lines.map((l) => l.lineId)], ['confirmed', ['b', 'c']], 'a was removed, c added');
  equal((await repo.loadReceipts()).length, 4);
  equal(await repo.source.get('receiptLines', 'a'), null, 'gone from the data source too');
  equal((await repo.source.get('receiptLines', 'line-1-01')).receiptId, 'rcpt-1', 'other receipts keep their lines');
}

export async function savesNothingWhenOneReceiptLineIsInvalid() {
  const repo = await repositoryWith(appCollections);
  const receipt = new Receipt({ receiptId: 'rcpt-bad', purchaseDate: today(), status: 'draft' });
  receipt.addLine(new ReceiptLine({ lineId: 'ok', printedName: 'X' }));
  receipt.addLine(new ReceiptLine({ lineId: 'bad', printedName: 'X', quantity: 'lots' }));
  await rejects(() => repo.saveReceipt(receipt));
  equal((await repo.loadReceipts()).length, 3, 'the receipt was not saved either');
  equal(await repo.source.get('receiptLines', 'ok'), null);
}

const ShoppingList = appCollections.shoppingLists.model;
const ShoppingListEntry = appCollections.shoppingListEntries.model;

export async function loadsTheSeededDraftListWithItsFoods() {
  const list = await (await repositoryWith(appCollections)).loadShoppingList();
  deepEqual([list.listId, list.status], ['list-1', 'draft']);
  deepEqual(list.entries.map((entry) => [entry.displayName, entry.packCount, entry.entrySource]), [['Honey', 1, 'ran-out'], ['Lemon', 1, 'ran-out']]);
  deepEqual(list.entries.map((entry) => entry.item?.familyId), ['fam-honey', 'fam-lemon'], 'each entry holds its food');
  equal(list.entries.every((entry) => entry.validate().length === 0), true);
}

export async function savesTheListWithEntriesAddedAndTakenOff() {
  const repo = await repositoryWith(appCollections);
  const list = await repo.loadShoppingList();
  list.removeEntry('entry-1');
  list.addOrMerge(new ShoppingListEntry({ entryId: 'entry-new', displayName: 'Foil' }));
  equal(await repo.saveShoppingList(list), true);
  const again = await repo.loadShoppingList();
  deepEqual(again.entries.map((entry) => entry.entryId), ['entry-2', 'entry-new']);
  equal(again.entries[1].item, null, 'typed food has no item');
  equal(await repo.source.get('shoppingListEntries', 'entry-1'), null, 'gone from the data source too');
}

export async function aDoneListIsSkippedAndTheNewestOtherIsCurrent() {
  const repo = await repositoryWith(appCollections);
  const list = await repo.loadShoppingList();
  list.complete();
  await repo.saveShoppingList(list);
  equal(await repo.loadShoppingList(), null, 'the only list is done');
  await repo.saveShoppingList(new ShoppingList({ listId: 'list-new', status: 'active', lastUpdated: '2026-02-02T10:00:00.000Z' }));
  await repo.saveShoppingList(new ShoppingList({ listId: 'list-old', lastUpdated: '2026-01-01T10:00:00.000Z' }));
  equal((await repo.loadShoppingList()).listId, 'list-new');
  equal((await repo.source.get('shoppingLists', 'list-1')).status, 'done', 'the done one is kept');
}

export async function savesNothingWhenOneEntryIsInvalid() {
  const repo = await repositoryWith(appCollections);
  const list = await repo.loadShoppingList();
  list.removeEntry('entry-1');
  list.entries[0].packCount = 0;
  await rejects(() => repo.saveShoppingList(list));
  equal((await repo.loadShoppingList()).entries.length, 2);
}

const Recipe = appCollections.recipes.model;
const RecipeIngredient = appCollections.recipeIngredients.model;
const RecipeStep = appCollections.recipeSteps.model;

export async function loadsTheSeededSavedRecipesWithTheirParts() {
  const recipes = await (await repositoryWith(appCollections)).loadSavedRecipes();
  deepEqual(recipes.map((recipe) => [recipe.title, recipe.ingredients.length, recipe.steps.length]), [['Chicken tomato pasta', 6, 4], ['Banana pancakes', 4, 4]], 'the last one added first');
  assert(recipes[0] instanceof Recipe && recipes[0].ingredients[0] instanceof RecipeIngredient && recipes[0].steps[0] instanceof RecipeStep, 'models');
  deepEqual(recipes[0].getSteps()[3].getIngredients().map((i) => i.displayText), ['Pasta (penne)', 'Cheese (parmesan)']);
}

export async function savesARecipeWithIngredientsAndStepsAddedAndTakenOff() {
  const repo = await repositoryWith(appCollections);
  const recipe = new Recipe({ recipeId: 'rec-toast', title: 'Toast', baseServings: 1, saved: true });
  const ingredient = (ingredientId) => new RecipeIngredient({ ingredientId, recipeId: 'rec-toast', itemId: 'item-bread' });
  const step = (stepId, stepNumber) => new RecipeStep({ stepId, stepNumber, recipeId: 'rec-toast', instruction: 'Toast it.' });
  recipe.ingredients = [ingredient('i1'), ingredient('i2')];
  recipe.steps = [step('s1', 1), step('s2', 2)];
  equal(await repo.saveRecipe(recipe), true);
  deepEqual((await repo.loadSavedRecipes()).map((r) => r.recipeId), ['rec-toast', 'rec-chicken-tomato-pasta', 'rec-banana-pancakes']);
  recipe.ingredients = [recipe.ingredients[1], ingredient('i3')];
  recipe.steps = [recipe.steps[0]];
  await repo.saveRecipe(recipe);
  const [again] = await repo.loadSavedRecipes();
  deepEqual([again.ingredients.map((i) => i.ingredientId), again.steps.map((s) => s.stepId)], [['i2', 'i3'], ['s1']]);
  deepEqual([await repo.source.get('recipeIngredients', 'i1'), await repo.source.get('recipeSteps', 's2')], [null, null], 'gone from the data source too');
  equal((await repo.source.get('recipeSteps', 'rec-banana-pancakes-s1')).stepNumber, 1, 'other recipes keep theirs');
}

export async function anUnsavedRecipeStaysButIsNotLoaded() {
  const repo = await repositoryWith(appCollections);
  const [recipe] = await repo.loadSavedRecipes();
  recipe.setSaved(false);
  await repo.saveRecipe(recipe);
  deepEqual((await repo.loadSavedRecipes()).map((r) => r.title), ['Banana pancakes']);
  equal((await repo.source.get('recipes', recipe.recipeId)).saved, false);
}

export async function savesNothingWhenOnePartOfARecipeIsInvalid() {
  const repo = await repositoryWith(appCollections);
  const [recipe] = await repo.loadSavedRecipes();
  recipe.title = 'Changed';
  recipe.steps[1].timerSeconds = 'ages';
  await rejects(() => repo.saveRecipe(recipe));
  equal((await repo.loadSavedRecipes())[0].title, 'Chicken tomato pasta');
}

const { nutritionLogs: { model: NutritionLog }, mealLogEntries: { model: MealLogEntry }, macroGoals: { model: MacroGoal } } = appCollections;

export async function theFoodLogComesBackWithItsEntries() {
  const repo = await repositoryWith(appCollections);
  const log = await repo.loadNutritionLog('user-1');
  assert(log instanceof NutritionLog && log.entries.every((entry) => entry instanceof MealLogEntry), 'models');
  deepEqual([log.entries.length, log.getDailySummary(today()).getTotals().energyKcal], [25, 330], 'the demo: breakfast today');
  equal(log.getDailySummary(addDays(today(), -1)).getTotals().energyKcal, 1800);
  equal(await repo.loadNutritionLog('user-404'), null, 'nobody else has one');
  log.removeEntry('meal-seed-0-0');
  await repo.saveNutritionLog('user-1', log);
  const again = await repo.loadNutritionLog('user-1');
  deepEqual([again.entries.length, again.getEntriesForDate(today()).length], [24, 0], 'the entry taken out is gone');
}

export async function anInvalidFoodLogIsNotSaved() {
  const repo = await repositoryWith(appCollections);
  const log = await repo.loadNutritionLog('user-1');
  log.removeEntry('meal-seed-1-0');
  log.addEntry(new MealLogEntry({ entryId: 'meal-new', description: 'Toast', eatenAt: 'this morning', macroSnapshot: { energyKcal: 1 } }));
  await rejects(() => repo.saveNutritionLog('user-1', log), 'a time that is no time');
  await rejects(() => repo.saveNutritionLog('user-2', log), 'someone else’s log');
  equal((await repo.loadNutritionLog('user-1')).entries.length, 25, 'nothing was saved, or removed');
}

export async function theDailyGoalsAreLoadedAndSaved() {
  const repo = await repositoryWith(appCollections);
  const goal = await repo.loadMacroGoal('user-1');
  deepEqual([goal instanceof MacroGoal, goal.dailyEnergyKcal, goal.dailyProteinGrams, goal.dailyCarbohydrateGrams, goal.dailyFatGrams], [true, 2000, 130, 230, 70]);
  equal(await repo.loadMacroGoal('user-2'), null, 'a new account has none');
  goal.dailyEnergyKcal = 2200;
  await repo.saveMacroGoal('user-1', goal);
  equal((await repo.loadMacroGoal('user-1')).dailyEnergyKcal, 2200);
  goal.dailyEnergyKcal = 100;
  await rejects(() => repo.saveMacroGoal('user-1', goal), 'too low');
  await rejects(() => repo.saveMacroGoal('user-2', goal), 'someone else’s');
}
