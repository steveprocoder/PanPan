/* Helper, not on class diagram · tests for the list following the kitchen: food that runs out goes on it, undo takes it off unless it is in the basket, and a confirmed receipt ends an active list only */
import { ShoppingListController } from '../controllers/ShoppingListController.js';
import { start } from '../services/list-listener.js';
import { InventoryController } from '../../inventory/index.js';
import { LocalRepository } from '../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../core/data/sources/HardcodedDataSource.js';
import { emit, on } from '../../../core/event-bus.js';
import { collections } from '../../../core/feature-registry.js';
import { deepEqual, equal } from '../../../tools/assert.js';

/** The kitchen and the list on one repository, with the listener on while test runs */
async function listening(test) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const shopping = new ShoppingListController({ repository });
  const kitchen = new InventoryController({ repository });
  const reasons = [];
  const stops = [start({ repository }), on('shopping:changed', ({ reason }) => reasons.push(reason))];
  try {
    await test({
      shopping, kitchen, repository, reasons,
      list: () => shopping.loadList(),
      names: async () => (await shopping.loadList()).entries.map((entry) => entry.displayName),
      /** Bin every batch of a family; the id of the last change */
      binAll: async (familyId) => {
        for (const batch of (await repository.loadInventory()).getBatchesByFamily(familyId)) await kitchen.removeBatch(batch.batchId);
        return (await repository.loadInventory()).transactions[0].transactionId;
      },
    });
  } finally {
    stops.forEach((stop) => stop());
  }
}

export async function foodThatRunsOutGoesOnTheListAndUndoTakesItOff() {
  await listening(async ({ binAll, kitchen, list, names, reasons }) => {
    const transactionId = await binAll('fam-salt');
    deepEqual(await names(), ['Honey', 'Lemon', 'Salt']);
    deepEqual([(await list()).entries[2].entrySource, (await list()).entries[2].packCount], ['ran-out', 1]);
    await kitchen.undo(transactionId);
    deepEqual(await names(), ['Honey', 'Lemon']);
    deepEqual(reasons, ['ran-out', 'undone']);
  });
}

export async function itGoesOnAnActiveListTooAndStaysOnceItIsInTheBasket() {
  await listening(async ({ shopping, binAll, kitchen, list, names }) => {
    await shopping.enter({ screen: 'list', make: true });
    const transactionId = await binAll('fam-salt');
    const { status, entries } = await list();
    deepEqual([status, entries.length], ['active', 3]);
    await shopping.markBought(entries[2].entryId, true);
    await kitchen.undo(transactionId);
    deepEqual(await names(), ['Honey', 'Lemon', 'Salt'], 'you have it in your hand: it stays');
  });
}

export async function foodAlreadyOnTheListIsNotAddedOrTakenOff() {
  await listening(async ({ shopping, binAll, kitchen, names, reasons }) => {
    await shopping.respondToSuggestion('sug-running-low-fam-salt', true);
    const transactionId = await binAll('fam-salt');
    deepEqual(await names(), ['Honey', 'Lemon', 'Salt']);
    await kitchen.undo(transactionId);
    deepEqual(await names(), ['Honey', 'Lemon', 'Salt'], 'you picked it yourself');
    deepEqual(reasons, ['add']);
  });
}

export async function aConfirmedReceiptEndsAnActiveListAndLeavesADraftAlone() {
  await listening(async ({ shopping, list, names, reasons, repository }) => {
    emit('ocr:receipt-confirmed', { receiptId: 'rcpt-1', batchCount: 3 });
    deepEqual(await names(), ['Honey', 'Lemon'], 'the draft keeps its picks');
    deepEqual(reasons, []);
    await shopping.enter({ screen: 'list', make: true });
    emit('ocr:receipt-confirmed', { receiptId: 'rcpt-1', batchCount: 3 });
    const now = await list();
    deepEqual([now.status, now.entries.length], ['draft', 0], 'a new empty draft');
    equal((await repository.source.get('shoppingLists', 'list-1')).status, 'done');
    deepEqual(reasons, ['made', 'completed']);
  });
}

export async function afterStoppingNothingHappens() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  start({ repository })();
  emit('inventory:ran-out', { familyId: 'fam-salt', transactionId: 'txn-x' });
  equal((await new ShoppingListController({ repository }).loadList()).entries.length, 2);
}
