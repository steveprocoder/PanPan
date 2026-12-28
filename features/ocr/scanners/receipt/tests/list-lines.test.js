/* Helper, not on class diagram · tests for the mock receipt that prints the shopping list: every line reads back as its food with its amount, every third one unsure, and never an old list */
import { listLines } from '../data/list-lines.js';
import { printReceipt, receiptSamples } from '../data/mock-receipts.js';
import { ReceiptParser } from '../services/ReceiptParser.js';
import { UNSURE_BELOW } from '../models/ReceiptLine.js';
import { MockEngine } from '../../../core/engines/MockEngine.js';
import { FoodMatchingService } from '../../../../../shared/catalogue/services/FoodMatchingService.js';
import { LocalRepository, repository as appRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { newId } from '../../../../../core/util/ids.js';
import { emptyTheAppsList } from './no-list.js';
import { assert, deepEqual, equal } from '../../../../../tools/assert.js';

const ShoppingListEntry = collections.shoppingListEntries.model;
const learned = new Map();
/** Too short to read back once the mock has taken their vowels out: PEAS prints as PS, TEA as T, and SALSA as SLS, as near to salt (a limit of the mock's rule) */
const TOO_SHORT = ['item-peas', 'item-ice-cream', 'item-oats', 'item-oil', 'item-tea', 'item-salsa'];

async function setup() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  return new LocalRepository({ source, collections });
}

/** Put these on the current list: [itemId, packs] */
async function list(repository, foods, more = []) {
  const catalogue = await repository.loadCatalogue();
  const current = await repository.loadShoppingList();
  current.entries = [];
  for (const [itemId, packs] of foods) {
    const entry = new ShoppingListEntry({ entryId: newId('entry'), displayName: itemId, itemId, listId: current.listId });
    entry.item = catalogue.findItem(itemId);
    entry.updatePackCount(packs);
    current.entries.push(entry);
  }
  for (const name of more) current.entries.push(new ShoppingListEntry({ entryId: newId('entry'), displayName: name, listId: current.listId }));
  await repository.saveShoppingList(current);
  return catalogue;
}

/** Print lines, parse the receipt, and match each line */
function readBack(lines, catalogue) {
  const matcher = new FoodMatchingService(catalogue, { learned });
  const receipt = new ReceiptParser().parse(printReceipt(lines));
  return receipt.lines.slice(0, lines.length).map((line) => {
    const item = matcher.matchLine(line);
    if (item) line.assignItem(item);
    return line;
  });
}

export async function theSeededListPrintsAndReadsBack() {
  const repository = await setup();
  const lines = await listLines({ repository, learned });
  deepEqual(lines, [{ name: 'HONEY', qty: '340G' }, { name: 'LEMON', qty: '×1' }]);
  const [honey, lemon] = readBack(lines, await repository.loadCatalogue());
  deepEqual([honey.itemId, honey.quantity, honey.confidence >= UNSURE_BELOW], ['item-honey', 340, true]);
  deepEqual([lemon.itemId, lemon.quantity, lemon.confidence < UNSURE_BELOW], ['item-lemon', 1, true], 'the second line is garbled, so amber');
}

export async function everyFoodReadsBackWithItsAmountAndEveryThirdLineIsAmber() {
  const repository = await setup();
  const foods = await repository.loadCatalogue();
  const items = (await repository.source.list('foodItems')).map((item) => item.itemId)
    .filter((itemId) => foods.findFamily(foods.findItem(itemId).familyId).foodType !== 'Meal prep');
  const garbled = items.filter((itemId) => !TOO_SHORT.includes(itemId));
  // Sure in the first and third place, unsure in the second: every food gets a turn in each
  for (const itemId of items) {
    const second = garbled.find((other) => other !== itemId);
    const catalogue = await list(repository, [[itemId, 3], [second, 1]]);
    const [line] = readBack(await listLines({ repository, learned }), catalogue);
    deepEqual([line.itemId, line.quantity, line.confidence >= UNSURE_BELOW], [itemId, 3 * catalogue.findItem(itemId).usualPackSize, true], itemId);
  }
  for (const itemId of garbled) {
    const first = garbled.find((other) => other !== itemId);
    const catalogue = await list(repository, [[first, 1], [itemId, 2]]);
    const [, line] = readBack(await listLines({ repository, learned }), catalogue);
    deepEqual([line.itemId, line.quantity, line.confidence < UNSURE_BELOW], [itemId, 2 * catalogue.findItem(itemId).usualPackSize, true], itemId + ' garbled');
  }
}

export async function typedFoodIsLeftOutAndAnActiveListPrintsToo() {
  const repository = await setup();
  await list(repository, [['item-milk', 2]], ['Kitchen foil']);
  const current = await repository.loadShoppingList();
  current.status = 'active';
  await repository.saveShoppingList(current);
  deepEqual(await listLines({ repository, learned }), [{ name: 'MILK', qty: '2L' }]);
  await list(repository, [], ['Kitchen foil']);
  deepEqual(await listLines({ repository, learned }), [], 'nothing to eat on it');
}

export async function linesToPrintIsAwaitedOnEveryReading() {
  let name = 'MILK';
  const samples = receiptSamples({ linesToPrint: async () => (name ? [{ name, qty: '1L' }] : []) });
  assert((await samples.text('0')).includes('MILK  1L'));
  name = 'JUICE';
  assert((await samples.text('0')).includes('JUICE  1L'));
  name = null;
  assert((await samples.text('0')).includes('MILK') && (await samples.text('1')).includes('CHKN BREAST'), 'an empty list: the samples in turn');
}

export async function theEngineNeverPrintsAnOldList() {
  await emptyTheAppsList();
  const engine = new MockEngine();
  const sample = await engine.readText('mock:receipt/0');
  await list(appRepository, [['item-honey', 1]]);
  const first = await engine.readText('mock:receipt/1');
  assert(first.includes('HONEY') && first !== sample);
  await list(appRepository, [['item-milk', 1]]);
  const second = await engine.readText('mock:receipt/1');
  assert(second.includes('MILK') && !second.includes('HONEY'), 'the same engine, the list as it is now');
  await emptyTheAppsList();
  equal((await engine.readText('mock:receipt/0')).split('\n')[2], sample.split('\n')[2], 'and the samples again when it is empty');
}
