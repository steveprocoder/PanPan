/* Helper, not on class diagram · tests for ShoppingListController: the current list, suggestions from the kitchen, adding, editing, making, deleting and ticking, and what each screen is given */
import { ShoppingListController } from '../controllers/ShoppingListController.js';
import { ShoppingListEntry } from '../models/ShoppingListEntry.js';
import { InventoryController } from '../../inventory/index.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { on } from '../../../core/event-bus.js';
import { collections } from '../../../core/feature-registry.js';
import { addDays, today } from '../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

async function setup() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const shown = {};
  const view = {
    showSuggestions: (items, scene) => { shown.suggestions = items; shown.scene = scene; },
    showList: (list, scene) => { shown.list = list; shown.scene = scene; shown.empty = false; },
    showGroupedEntries: (groups) => { shown.groups = groups; },
    showBasketProgress: (bought, total) => { shown.progress = [bought, total]; },
    showEmptyMessage: () => { shown.empty = true; },
  };
  const controller = new ShoppingListController({ repository });
  const names = async () => (await controller.loadList()).entries.map((entry) => entry.displayName);
  return { repository, controller, view, shown, names };
}

/** The reasons of every 'shopping:changed' while work runs */
async function reasonsDuring(work) {
  const reasons = [];
  const stop = on('shopping:changed', ({ reason }) => reasons.push(reason));
  try {
    await work();
  } finally {
    stop();
  }
  return reasons;
}
const typed = (displayName) => new ShoppingListEntry({ displayName });
const food = (itemId) => new ShoppingListEntry({ itemId });
const off = (entry) => new ShoppingListEntry({ ...entry.toJSON(), packCount: 0 });

export async function loadListGivesTheDraftOrMakesANewOne() {
  const { controller, repository } = await setup();
  const list = await controller.loadList();
  equal(list.listId, 'list-1');
  list.complete();
  await repository.saveShoppingList(list);
  const [one, two] = await Promise.all([controller.loadList(), controller.loadList()]);
  deepEqual([one.status, one.entries.length], ['draft', 0]);
  equal(one.listId, two.listId, 'two screens loading at once share one new draft');
}

export async function suggestionsComeFromTheKitchen() {
  const { controller } = await setup();
  const items = await controller.generateSuggestions();
  const row = (reason) => items.filter((s) => s.reason === reason);
  deepEqual(row('ran-out').map((s) => [s.suggestionId, s.suggestedAmount, s.accepted]), [['sug-ran-out-fam-honey', 340, true], ['sug-ran-out-fam-lemon', 1, true]]);
  deepEqual(row('running-low').map((s) => s.familyId).sort(), ['fam-butter', 'fam-rice', 'fam-salt']);
  equal(row('going-off').length, 5);
  equal(items.every((s) => s.validate().length === 0), true);
  equal(new Set(items.map((s) => s.suggestionId)).size, items.length, 'one per family and reason');
}

export async function theLastFoodToRunOutComesLast() {
  const { controller, repository } = await setup();
  const inventory = new InventoryController({ repository });
  const store = await repository.loadInventory();
  for (const familyId of ['fam-rice', 'fam-salt']) for (const batch of store.getBatchesByFamily(familyId)) await inventory.removeBatch(batch.batchId);
  const ranOut = (await controller.generateSuggestions()).filter((s) => s.reason === 'ran-out').map((s) => s.familyId);
  deepEqual(ranOut, ['fam-honey', 'fam-lemon', 'fam-rice', 'fam-salt']);
}

export async function aSuggestionGoesOnTheListAndComesOff() {
  const { controller, names } = await setup();
  deepEqual(await reasonsDuring(() => controller.respondToSuggestion('sug-running-low-fam-rice', true)), ['add']);
  const list = await controller.loadList();
  deepEqual([list.entries[2].displayName.startsWith('Rice'), list.entries[2].entrySource, list.entries[2].packCount], [true, 'suggestion', 1]);
  deepEqual(await reasonsDuring(() => controller.respondToSuggestion('sug-running-low-fam-rice', true)), [], 'twice changes nothing');
  await controller.respondToSuggestion('sug-ran-out-fam-honey', false);
  deepEqual((await names())[0], 'Lemon');
  deepEqual(await reasonsDuring(() => controller.respondToSuggestion('sug-ran-out-fam-nothing', true)), [], 'an unknown food is ignored');
}

export async function aFoodInTwoRowsIsPickedInBoth() {
  const { controller, repository } = await setup();
  // Rice is running low; put its date tomorrow so it is going off too
  const store = await repository.loadInventory();
  const [batch] = store.getBatchesByFamily('fam-rice');
  batch.bestBeforeDate = addDays(today(), 1);
  await repository.saveInventory(store);
  await controller.respondToSuggestion('sug-going-off-fam-rice', true);
  const rice = (await controller.generateSuggestions()).filter((s) => s.familyId === 'fam-rice');
  deepEqual(rice.map((s) => [s.reason, s.accepted]), [['running-low', true], ['going-off', true]]);
}

export async function addingFoodTypedTextAndDuplicates() {
  const { controller } = await setup();
  await controller.addManualEntry(food('item-chicken-breast'));
  await controller.addManualEntry(typed('  kitchen foil '));
  const { entries } = await controller.loadList();
  const [chicken, foil] = entries.slice(2);
  deepEqual([chicken.displayName, chicken.entrySource, chicken.packCount, chicken.amount], ['Chicken (breast)', 'manual', 1, chicken.item.usualPackSize]);
  equal(chicken.category, 'Meat');
  deepEqual([foil.displayName, foil.itemId, foil.category, foil.unit], ['Kitchen foil', null, 'Other', 'unit']);
  const again = await reasonsDuring(async () => {
    await controller.addManualEntry(typed('KITCHEN FOIL'));
    await controller.addManualEntry(food('item-honey'));
    await controller.addManualEntry(typed('   '));
  });
  deepEqual(again, [], 'duplicates and nothing are ignored');
  equal((await controller.loadList()).entries.length, 4);
}

export async function packsChangeAndZeroTakesItOff() {
  const { controller, names } = await setup();
  const [honey] = (await controller.loadList()).entries;
  honey.updatePackCount(3);
  await controller.editEntry(honey);
  deepEqual((await controller.loadList()).entries.map((e) => [e.packCount, e.amount]), [[3, 1020], [1, 1]]);
  deepEqual(await reasonsDuring(() => controller.editEntry(off(honey))), ['remove']);
  deepEqual(await names(), ['Lemon']);
  deepEqual(await reasonsDuring(() => controller.editEntry(off(honey))), [], 'it is off already');
}

export async function makingAListTakesTheDraftsPicks() {
  const { controller, view, shown } = await setup();
  controller.attach(view);
  deepEqual(await reasonsDuring(() => controller.enter({ screen: 'list', make: true })), ['made']);
  equal(shown.list.status, 'active');
  deepEqual(shown.progress, [0, 2]);
  deepEqual([...shown.groups.keys()], ['Cupboard staple', 'Fruit']);
  const { listId } = shown.list;
  deepEqual(await reasonsDuring(() => controller.enter({ screen: 'list', make: true })), [], 'making it twice changes nothing');
  equal(shown.list.listId, listId);
}

export async function makingAListWithNoPicksDoesNothing() {
  const { controller, view, shown } = await setup();
  for (const entry of (await controller.loadList()).entries) await controller.editEntry(off(entry));
  controller.attach(view);
  await controller.enter({ screen: 'list', make: true });
  equal(shown.empty, true);
  equal((await controller.loadList()).status, 'draft');
}

export async function aDraftIsNotMyListYet() {
  const { controller, view, shown } = await setup();
  controller.attach(view);
  await controller.enter({ screen: 'list' });
  equal(shown.empty, true);
}

export async function deletingTheListEndsItAndStartsANewDraft() {
  const { controller, repository, view, shown } = await setup();
  controller.attach(view);
  await controller.enter({ screen: 'list', make: true });
  deepEqual(await reasonsDuring(() => shown.scene.actions.deleteList()), ['remove', 'completed']);
  const now = await controller.loadList();
  deepEqual([now.status, now.entries.length], ['draft', 0]);
  equal((await repository.source.get('shoppingLists', 'list-1')).status, 'done');
  equal(shown.empty, true);
}

export async function tickingCountsTheBasket() {
  const { controller, view, shown } = await setup();
  controller.attach(view);
  await controller.enter({ screen: 'list', make: true });
  deepEqual(await reasonsDuring(() => controller.markBought('entry-1', true)), ['bought']);
  await controller.loadList();
  deepEqual(shown.progress, [1, 2]);
  equal(shown.scene.rows['entry-1'].bought, true);
  await controller.markBought('entry-1', false);
  await controller.loadList();
  deepEqual(shown.progress, [0, 2]);
}

export async function quickTapsOnTheStepperAddUpAndStayFrom1To99() {
  const { controller, view, shown } = await setup();
  controller.attach(view);
  await controller.enter({ screen: 'list', make: true });
  const { less, more } = shown.scene.actions;
  await Promise.all([more('entry-1'), more('entry-1'), more('entry-1')]);
  equal((await controller.loadList()).entries[0].packCount, 4);
  for (let i = 0; i < 6; i += 1) await less('entry-1');
  equal((await controller.loadList()).entries[0].packCount, 1);
  await Promise.all(Array.from({ length: 120 }, () => more('entry-1')));
  equal((await controller.loadList()).entries[0].packCount, 99);
}

export async function rowsHaveAKcalTagOnlyWhenMacrosAreTracked() {
  const { controller, repository, view, shown } = await setup();
  await controller.addManualEntry(typed('foil'));
  const foil = (await controller.loadList()).entries[2].entryId;
  controller.attach(view);
  await controller.enter({ screen: 'list', make: true });
  equal(shown.scene.rows['entry-1'].tag, '~304 kcal');
  deepEqual([shown.scene.rows[foil].icon, shown.scene.rows[foil].tag], ['list', null], 'typed food has no macros');
  const profile = await repository.loadUserProfile('user-1');
  profile.updatePreference('macroTrackingEnabled', false);
  await repository.saveUserProfile(profile);
  await controller.resume();
  equal(shown.scene.rows['entry-1'].tag, null);
}

export async function shoppingDayGetsTilesChipsAndTheSearch() {
  const { controller, view, shown } = await setup();
  controller.attach(view);
  await controller.enter({ screen: 'day' });
  const { scene } = shown;
  deepEqual([scene.locked, scene.count, scene.chips.length], [false, 2, 0]);
  const honey = scene.tiles['sug-ran-out-fam-honey'];
  deepEqual([honey.label, honey.icon, honey.card.qty, honey.goingOff], ['Honey, on the list', 'honey', 'Run out', false]);
  const going = shown.suggestions.find((s) => s.reason === 'going-off');
  assert(scene.tiles[going.suggestionId].goingOff && scene.tiles[going.suggestionId].card, 'food in the kitchen has its glow and its card');
  equal(scene.search('mil')[0].label, 'Milk');
  assert(scene.search('a').length <= 4);
  await scene.actions.addFood('item-milk');
  await scene.actions.addTyped('foil');
  await controller.loadList();
  deepEqual(shown.scene.chips.map((chip) => [chip.label, chip.icon]), [['Milk', 'milk'], ['Foil', 'list']]);
  await shown.scene.actions.takeOff(shown.scene.chips[0].entryId);
  await controller.loadList();
  deepEqual(shown.scene.chips.map((chip) => chip.label), ['Foil']);
}

export async function foodWithNoTileShowsAsAChipSoItIsNeverHidden() {
  const { controller, view, shown } = await setup();
  await controller.addManualEntry(new ShoppingListEntry({ itemId: 'item-eggs', entrySource: 'binned' }));
  controller.attach(view);
  await controller.enter({ screen: 'day' });
  const hasTile = shown.suggestions.some((s) => s.familyId === 'fam-eggs');
  equal(shown.scene.chips.some((chip) => chip.label === 'Eggs'), !hasTile);
}

export async function shoppingDayIsLockedWhileAListIsActive() {
  const { controller, view, shown } = await setup();
  controller.attach(view);
  await controller.enter({ screen: 'list', make: true });
  await controller.enter({ screen: 'day' });
  deepEqual([shown.scene.locked, shown.scene.chips.length], [true, 0]);
  equal(shown.suggestions.some((s) => s.accepted), false, 'the picks went onto the list');
  deepEqual(await reasonsDuring(() => controller.respondToSuggestion('sug-running-low-fam-rice', true)), [], 'and tapping a tile does nothing');
}
