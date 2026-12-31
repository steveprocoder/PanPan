/* Helper, not on class diagram · what backend/seed/ must hold, worked out from the frontend's seed files. tools/export-seeds.mjs writes it; seed-files.test.js checks that it was run */
import { collections, features } from '../core/feature-registry.js';
import { recordId } from '../core/data/record-id.js';
import { isISODate, today } from '../core/util/dates.js';

/** The same for everyone. The recipes and nutrition values join these: a feature exports them as sharedSeeds */
const SHARED = ['foodFamilies', 'foodItems'];
/** What a new account starts with: an empty kitchen. The demo's food, lists, receipts and saved recipes are left out */
const STARTER = ['userProfiles', 'inventoryStores', 'storageLocations', 'cookwareItems'];

/** { 'shared.json': text, 'starter.json': text, 'mock-test.json': text, 'mock-mia.json': text }, each { collection: { id: record } }, one record a line */
export async function seedFiles() {
  const more = {};
  for (const { sharedSeeds = {} } of Object.values(features)) for (const [name, rows] of Object.entries(sharedSeeds)) more[name] = await rows();
  const { testRecipes, miaRecipes } = await features.recipes.mockRecipes();
  return {
    'shared.json': toText({ ...await rowsOf(SHARED), ...more }),
    'starter.json': toText(await rowsOf(STARTER)),
    // The demo's whole kitchen, lists, receipts and saved recipes, and recipes of its own
    'mock-test.json': toText(withRecipes(await rowsOf(Object.keys(collections).filter((name) => !SHARED.includes(name))), testRecipes)),
    'mock-mia.json': toText(withRecipes({ userProfiles: { 'user-1': { ...(await rowsOf(['userProfiles'])).userProfiles['user-1'], displayName: 'Mia' } } }, miaRecipes)),
  };
}

/** Whole records, as the models save them, so the app's first save changes nothing it shouldn't */
async function rowsOf(names) {
  const out = {};
  for (const name of names) {
    const { model, seed } = collections[name];
    if (!seed) continue; // it starts empty
    out[name] = Object.fromEntries((await seed()).default.map((row) => [recordId(collections, name, row), model.fromJSON(row).toJSON()]));
  }
  return out;
}

function withRecipes(data, recipes) {
  const add = (name, models) => {
    data[name] = { ...data[name], ...Object.fromEntries(models.map((model) => [recordId(collections, name, model), model.toJSON()])) };
  };
  add('recipes', recipes);
  add('recipeIngredients', recipes.flatMap((recipe) => recipe.ingredients));
  add('recipeSteps', recipes.flatMap((recipe) => recipe.steps));
  return data;
}

/**
 * A date is written as how far it is from today, 'inDays(3)', and a date with a time keeps its time after it, 'inDays(-1)T08:10:00', so the
 * files are the same every day. backend/mock_accounts.py makes both dates again
 */
function asDays(key, value) {
  const [, day, time] = (typeof value === 'string' && /^(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}:\d{2})?$/.exec(value)) || [];
  return isISODate(day) ? `inDays(${Math.round((Date.parse(day) - Date.parse(today())) / 86_400_000)})${time ?? ''}` : value;
}

function toText(data) {
  const lines = (records) => Object.entries(records).map(([id, record]) => `    ${JSON.stringify(id)}: ${JSON.stringify(record, asDays)}`).join(',\n');
  return `{\n${Object.entries(data).map(([name, records]) => `  ${JSON.stringify(name)}: {\n${lines(records)}\n  }`).join(',\n')}\n}\n`;
}
