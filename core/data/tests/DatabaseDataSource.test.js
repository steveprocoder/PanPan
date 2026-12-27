/* Helper, not on class diagram · tests for core/data/sources/DatabaseDataSource.js with a pretend backend: it loads once, sends only what changed, keeps nothing the server didn't take, and says when a save failed */
import { DatabaseDataSource } from '../sources/DatabaseDataSource.js';
import { HardcodedDataSource } from '../sources/HardcodedDataSource.js';
import { LocalRepository } from '../LocalRepository.js';
import { ApiError } from '../api.js';
import { collections } from '../../feature-registry.js';
import { on } from '../../event-bus.js';
import { deepEqual, equal, rejects } from '../../../tools/assert.js';

/** A source on the demo's records, as the backend would send them, and every request it made after loading */
async function setUp() {
  const seeds = new HardcodedDataSource({ collections });
  await seeds.loadSeeds();
  const data = {};
  for (const [name, { model }] of Object.entries(collections)) data[name] = (await seeds.list(name)).map((record) => model.fromJSON(record).toJSON());
  const backend = { sent: [], fails: null };
  const api = async (method, path, body) => {
    if (method === 'GET') return structuredClone(data);
    backend.sent.push([method, path, body]);
    if (backend.fails) throw new ApiError('No', backend.fails);
    return {};
  };
  const source = new DatabaseDataSource({ collections, api });
  await source.load();
  return { source, backend, repository: new LocalRepository({ source, collections }) };
}

export async function onlyWhatChangedIsSent() {
  const { backend, repository } = await setUp();
  const store = await repository.loadInventory();
  await repository.saveInventory(store);
  deepEqual(backend.sent, [], 'nothing changed, nothing sent');
  store.batches[0].updateAmount(1);
  store.removeBatch('batch-002');
  await repository.saveInventory(store);
  deepEqual(backend.sent.map(([method, path]) => `${method} ${path}`), ['DELETE data/foodBatches/batch-002', 'PUT data/inventoryStores/inv-1', 'PUT data/foodBatches/batch-001'], 'the store has a new lastUpdated');
  equal(backend.sent[2][2].amount, 1);
  const again = await repository.loadInventory();
  deepEqual([again.batches[0].batchId, again.batches[0].amount, again.batches.length], ['batch-001', 1, store.batches.length]);
}

export async function aSaveThatFailsChangesNothingAndSaysSo() {
  const { source, backend } = await setUp();
  const told = [];
  const stops = ['data:not-saved', 'data:logged-out'].map((name) => on(name, () => told.push(name)));
  try {
    const profile = await source.get('userProfiles', 'user-1');
    for (const status of [0, 401]) {
      backend.fails = status || 500;
      await rejects(() => source.save('userProfiles', { ...profile, expiryAlertDays: 7 }));
      await rejects(() => source.remove('userProfiles', 'user-1'));
    }
    deepEqual(told, ['data:not-saved', 'data:not-saved', 'data:logged-out', 'data:logged-out']);
    equal((await source.get('userProfiles', 'user-1')).expiryAlertDays, profile.expiryAlertDays);
  } finally {
    for (const stop of stops) stop();
  }
}

export async function recordsAreCopiesAndUnknownNamesAreRefused() {
  const { source } = await setUp();
  (await source.get('userProfiles', 'user-1')).expiryAlertDays = 99;
  equal((await source.get('userProfiles', 'user-1')).expiryAlertDays, 3);
  equal(await source.get('userProfiles', 'user-404'), null);
  equal(await source.remove('userProfiles', 'user-404'), false);
  await rejects(() => source.list('nothing'));
  await rejects(() => source.save('userProfiles', {}), 'a record needs its id');
  await rejects(() => new DatabaseDataSource({ collections }).list('userProfiles'), 'load() comes first');
}
