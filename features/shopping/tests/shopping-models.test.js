/* Helper, not on class diagram · tests for the shopping models: one entry per food, packs and amounts, the basket, groups, ending a list, suggestions, and a new datapoint being one schema line */
import { ReplenishmentSuggestion } from '../models/ReplenishmentSuggestion.js';
import { ShoppingList } from '../models/ShoppingList.js';
import { ShoppingListEntry } from '../models/ShoppingListEntry.js';
import { ShoppingListEntrySchema } from '../schema/shopping-list-entry.schema.js';
import { FoodItem } from '../../../shared/catalogue/models/FoodItem.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../core/feature-registry.js';
import { deepEqual, equal, throws } from '../../../tools/assert.js';

const food = (itemId, familyId, usualPackSize = 500, measure = 'g') => new FoodItem({ itemId, itemName: itemId, familyId, measure, usualPackSize, gramsPerUnit: 1 });
const PENNE = food('item-penne', 'fam-pasta');
const FUSILLI = food('item-fusilli', 'fam-pasta');
const EGGS = food('item-eggs', 'fam-eggs', 6, 'unit');

function entryOf(entryId, item, more = {}) {
  const entry = new ShoppingListEntry({ entryId, displayName: entryId, itemId: item?.itemId ?? null, ...more });
  entry.item = item;
  entry.updatePackCount(more.packCount ?? 1);
  return entry;
}

export function aNewListIsADraftWithNothingOnIt() {
  const list = new ShoppingList({ listId: 'l1' });
  equal(list.status, 'draft');
  equal(list.entries.length, 0);
  deepEqual(list.validate(), []);
}

export function oneEntryPerFamilyKeepsTheLargerPackCount() {
  const list = new ShoppingList({ listId: 'l1' });
  list.addOrMerge(entryOf('a', PENNE, { packCount: 2 }));
  list.addOrMerge(entryOf('b', FUSILLI, { packCount: 1 }));
  deepEqual(list.entries.map((e) => [e.entryId, e.packCount, e.amount]), [['a', 2, 1000]], 'the same family: the first entry stays');
  list.addOrMerge(entryOf('c', FUSILLI, { packCount: 4 }));
  deepEqual(list.entries.map((e) => [e.entryId, e.packCount, e.amount]), [['a', 4, 2000]], 'with the larger pack count');
  equal(list.entries[0].listId, 'l1', 'an entry belongs to its list');
}

export function typedFoodIsTheSameByItsName() {
  const list = new ShoppingList({ listId: 'l1' });
  list.addOrMerge(entryOf('a', null, { displayName: 'Candles' }));
  list.addOrMerge(entryOf('b', null, { displayName: 'candles ' }));
  list.addOrMerge(entryOf('c', null, { displayName: 'Foil' }));
  deepEqual(list.entries.map((e) => e.entryId), ['a', 'c']);
}

export function removeEntryTakesOneOffAndSaysIfItWasThere() {
  const list = new ShoppingList({ listId: 'l1' });
  list.addOrMerge(entryOf('a', PENNE));
  equal(list.removeEntry('nope'), false);
  equal(list.removeEntry('a'), true);
  equal(list.entries.length, 0);
}

export function groupsComeInTheOrderTheyFirstAppear() {
  const list = new ShoppingList({ listId: 'l1' });
  list.addOrMerge(entryOf('a', PENNE, { category: 'Dry food' }));
  list.addOrMerge(entryOf('b', EGGS, { category: 'Dairy' }));
  list.addOrMerge(entryOf('c', null, { displayName: 'Foil', category: null }));
  list.addOrMerge(entryOf('d', food('item-rice', 'fam-rice'), { category: 'Dry food' }));
  deepEqual([...list.getGroupedEntries()].map(([name, entries]) => [name, entries.map((e) => e.entryId)]), [['Dry food', ['a', 'd']], ['Dairy', ['b']], ['Other', ['c']]]);
}

export function theBasketIsTheTickedEntries() {
  const list = new ShoppingList({ listId: 'l1' });
  list.addOrMerge(entryOf('a', PENNE));
  list.addOrMerge(entryOf('b', EGGS));
  list.entries[1].markBought(true);
  deepEqual(list.getBoughtEntries().map((e) => e.entryId), ['b']);
  list.entries[1].markBought(false);
  equal(list.getBoughtEntries().length, 0);
}

export function completeEndsTheList() {
  const list = new ShoppingList({ listId: 'l1', status: 'active' });
  list.complete();
  equal(list.status, 'done');
  equal(typeof list.lastUpdated, 'string');
  deepEqual(list.validate(), []);
}

export function packsGoFrom1To99AndCarryTheAmount() {
  const eggs = entryOf('a', EGGS);
  deepEqual([eggs.packCount, eggs.amount, eggs.unit], [1, 6, 'unit']);
  eggs.updatePackCount(99);
  equal(eggs.amount, 594);
  for (const bad of [0, 100, 1.5, '2', null]) throws(() => eggs.updatePackCount(bad), `${bad} packs`);
  equal(eggs.packCount, 99, 'a refused change changes nothing');
  const typed = entryOf('b', null, { displayName: 'Foil', packCount: 3 });
  deepEqual([typed.amount, typed.unit], [3, 'unit'], 'typed food counts packs');
}

export function anAmountBecomesThePacksThatHoldIt() {
  const pasta = entryOf('a', PENNE);
  pasta.updateAmount(1200);
  deepEqual([pasta.amount, pasta.packCount], [1200, 3]);
  throws(() => pasta.updateAmount(0));
  throws(() => pasta.updateAmount(NaN));
}

export function aSuggestionIsAcceptedOrDismissed() {
  const suggestion = new ReplenishmentSuggestion({ suggestionId: 'sug-ran-out-fam-honey', familyId: 'fam-honey', reason: 'ran-out', suggestedAmount: 340 });
  equal(suggestion.accepted, false);
  suggestion.accept();
  equal(suggestion.accepted, true);
  suggestion.dismiss();
  equal(suggestion.accepted, false);
  deepEqual(suggestion.validate(), []);
}

/* A new datapoint is one line (CLAUDE.md rule 7): a test-only entry whose schema gains one line, note. Nothing else changes. */
class TestEntry extends ShoppingListEntry {
  static schema = { ...ShoppingListEntrySchema, note: { type: 'text', default: 'none' } }; // the one new line
}

export async function aNewDatapointIsOneSchemaLine() {
  const list = { listId: 'list-1', status: 'draft' };
  const rows = [{ entryId: 'a', listId: 'list-1', displayName: 'Honey', note: 'the runny one' }, { entryId: 'b', listId: 'list-1', displayName: 'Foil' }];
  const mine = { ...collections, shoppingLists: { model: ShoppingList, seed: async () => ({ default: [list] }) }, shoppingListEntries: { model: TestEntry, seed: async () => ({ default: rows }) } };
  const source = new HardcodedDataSource({ collections: mine });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections: mine });
  const loaded = await repository.loadShoppingList();
  deepEqual(loaded.entries.map((entry) => entry.note), ['the runny one', 'none']);
  loaded.entries[1].note = 'the long roll';
  await repository.saveShoppingList(loaded);
  equal((await repository.loadShoppingList()).entries[1].note, 'the long roll');
}
