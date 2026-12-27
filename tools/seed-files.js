/* Helper, not on class diagram · what backend/seed/ must hold, worked out from the frontend's seed files. tools/export-seeds.mjs writes it; seed-files.test.js checks that it was run */
import { collections, features } from '../core/feature-registry.js';
import { recordId } from '../core/data/record-id.js';

/** The same for everyone. The recipes and nutrition values join these: a feature exports them as sharedSeeds */
const SHARED = ['foodFamilies', 'foodItems'];
/** What a new account starts with: an empty kitchen. The demo's food, lists, receipts and saved recipes are left out */
const STARTER = ['userProfiles', 'inventoryStores', 'storageLocations', 'cookwareItems'];

/** { 'shared.json': text, 'starter.json': text }, each { collection: { id: record } }, one record a line */
export async function seedFiles() {
  const more = {};
  for (const { sharedSeeds = {} } of Object.values(features)) for (const [name, rows] of Object.entries(sharedSeeds)) more[name] = await rows();
  return {
    'shared.json': toText({ ...await rowsOf(SHARED), ...more }),
    'starter.json': toText(await rowsOf(STARTER)),
  };
}

/** Whole records, as the models save them, so the app's first save changes nothing it shouldn't */
async function rowsOf(names) {
  const out = {};
  for (const name of names) {
    const { model, seed } = collections[name];
    out[name] = Object.fromEntries((await seed()).default.map((row) => [recordId(collections, name, row), model.fromJSON(row).toJSON()]));
  }
  return out;
}

function toText(data) {
  const lines = (records) => Object.entries(records).map(([id, record]) => `    ${JSON.stringify(id)}: ${JSON.stringify(record)}`).join(',\n');
  return `{\n${Object.entries(data).map(([name, records]) => `  ${JSON.stringify(name)}: {\n${lines(records)}\n  }`).join(',\n')}\n}\n`;
}
