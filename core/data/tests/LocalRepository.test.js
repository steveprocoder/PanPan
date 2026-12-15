/* Helper, not on class diagram · tests for core/data/LocalRepository.js: the user profile and the kitchen go from seed to model and back, invalid models are refused, and a new datapoint is one schema line */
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
  equal(profile.expiryAlertDays, 2);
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
