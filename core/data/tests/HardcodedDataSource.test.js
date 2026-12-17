/* Helper, not on class diagram · tests for core/data/sources/HardcodedDataSource.js: seeds load, records round-trip as copies, unknown ids and collections */
import { HardcodedDataSource } from '../sources/HardcodedDataSource.js';
import { Model } from '../../base/Model.js';
import { assert, equal, deepEqual, rejects } from '../../../tools/assert.js';

class Jar extends Model {
  static schema = { jarId: { type: 'id' }, label: { type: 'text' }, tags: { type: 'list', of: 'text' } };
  static collection = 'jars';
}
const ROWS = [{ jarId: 'jar-1', label: 'Jam', tags: ['sweet'] }, { jarId: 'jar-2', label: 'Honey', tags: [] }];

async function source() {
  const s = new HardcodedDataSource({ collections: { jars: { model: Jar, seed: async () => ({ default: ROWS }) } } });
  await s.loadSeeds();
  return s;
}

export async function loadsTheSeedRows() {
  const s = await source();
  equal((await s.list('jars')).length, 2);
  deepEqual(await s.get('jars', 'jar-1'), ROWS[0]);
  deepEqual(Object.keys(s.seedData), ['jars']);
}

export async function savesAndReadsBack() {
  const s = await source();
  equal(await s.save('jars', { jarId: 'jar-3', label: 'Marmite', tags: [] }), true);
  deepEqual(await s.get('jars', 'jar-3'), { jarId: 'jar-3', label: 'Marmite', tags: [] });
  await s.save('jars', { jarId: 'jar-1', label: 'Strawberry jam', tags: ['sweet'] });
  equal((await s.get('jars', 'jar-1')).label, 'Strawberry jam', 'save replaces the record with that id');
  equal((await s.list('jars')).length, 3);
}

export async function storedRecordsCannotBeChangedFromOutside() {
  const s = await source();
  const got = await s.get('jars', 'jar-1');
  got.label = 'Changed';
  got.tags.push('sour');
  deepEqual(await s.get('jars', 'jar-1'), ROWS[0], 'changing a returned record changes nothing stored');
  const mine = { jarId: 'jar-9', label: 'Mine', tags: [] };
  await s.save('jars', mine);
  mine.label = 'Changed after saving';
  equal((await s.get('jars', 'jar-9')).label, 'Mine', 'changing a saved object changes nothing stored');
  (await s.list('jars'))[0].label = 'Changed';
  equal((await s.get('jars', 'jar-1')).label, 'Jam', 'list hands out copies too');
  equal(ROWS[0].label, 'Jam', 'the seed rows are never changed');
}

export async function anUnknownIdIsNull() {
  const s = await source();
  equal(await s.get('jars', 'jar-404'), null);
  equal(await s.remove('jars', 'jar-404'), false);
}

export async function removesARecord() {
  const s = await source();
  equal(await s.remove('jars', 'jar-2'), true);
  equal(await s.get('jars', 'jar-2'), null);
}

export async function refusesAnUnknownCollectionOrAMissingId() {
  const s = await source();
  await rejects(() => s.list('pickles'), 'expected an unknown collection to throw');
  await rejects(() => s.save('jars', { label: 'No id' }), 'expected a record without an id to be refused');
}

export async function loadingSeedsAgainResetsTheData() {
  const s = await source();
  await s.save('jars', { jarId: 'jar-3', label: 'Marmite', tags: [] });
  await s.loadSeeds();
  equal((await s.list('jars')).length, 2, 'like a reload');
}

export async function needsLoadSeedsFirst() {
  const s = new HardcodedDataSource({ collections: {} });
  await rejects(() => s.list('jars'));
  assert(s instanceof HardcodedDataSource);
}
