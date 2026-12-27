/* Helper, not on class diagram · tests for shared/catalogue: gram conversions, packs, the search, aliases, and that every seeded food hangs together */
import { FoodItem } from '../models/FoodItem.js';
import { FoodFamily } from '../models/FoodFamily.js';
import { FoodCatalogue } from '../services/FoodCatalogue.js';
import { UnitConversionService } from '../services/UnitConversionService.js';
import { EMOJI } from '../../../design-system/icons/icons.js';
import families from '../data/foodFamilies.seed.js';
import items from '../data/foodItems.seed.js';
import { collections } from '../../../core/feature-registry.js';
import { NutritionService } from '../../../features/macros/index.js';
import { assert, deepEqual, equal, throws } from '../../../tools/assert.js';

const egg = () => new FoodItem({ itemId: 'item-eggs', itemName: 'eggs', measure: 'unit', gramsPerUnit: 60, usualPackSize: 6, familyId: 'fam-eggs' });
const rice = () => new FoodItem({ itemId: 'item-rice', itemName: 'rice', measure: 'g', gramsPerUnit: 1, usualPackSize: 1000, familyId: 'fam-rice', aliases: ['Long Grain Rice'] });

/** The seeded catalogue, as LocalRepository.loadCatalogue() builds it */
function seeded() {
  const models = new Map(families.map((row) => [row.familyId, new FoodFamily(row)]));
  for (const row of items) models.get(row.familyId).addItem(new FoodItem(row));
  return new FoodCatalogue([...models.values()]);
}
const ids = (list) => list.map((item) => item.itemId);

export function anItemConvertsToAndFromGrams() {
  equal(egg().toGrams(3), 180, 'three eggs');
  equal(egg().fromGrams(90), 1.5, '90 g of egg');
  equal(rice().toGrams(250), 250, 'grams stay grams');
  equal(new FoodItem({ itemId: 'm', itemName: 'milk', measure: 'ml' }).toGrams(500), 500, 'ml is stored like grams');
}

export function packsRoundUpAndAreNeverNone() {
  equal(egg().packsNeeded(6), 1);
  equal(egg().packsNeeded(7), 2);
  equal(egg().packsNeeded(0), 1, 'at least one');
  equal(rice().packsNeeded(2500), 3);
}

export function unitsConvertBothWays() {
  const convert = new UnitConversionService();
  equal(convert.convert(1.5, 'kg', 'g'), 1500);
  equal(convert.convert(250, 'ml', 'l'), 0.25);
  equal(convert.convert(2, 'unit', 'g', egg()), 120);
  equal(convert.convert(0.3, 'kg', 'unit', egg()), 5);
  equal(convert.canConvertToGrams('unit', egg()), true);
  equal(convert.canConvertToGrams('unit', null), false, 'a unit of nothing has no weight');
  equal(convert.canConvertToGrams('cup', egg()), false);
  throws(() => convert.convert(1, 'cup', 'g', egg()), 'an unknown unit');
}

export function aFamilyHoldsItsItemsOnce() {
  const family = new FoodFamily({ familyId: 'fam-eggs', familyName: 'Eggs' });
  family.addItem(egg());
  family.addItem(egg());
  equal(family.getItems().length, 1);
  equal(family.isRunningLow(149), true, 'below 150 g when the family says nothing else');
  equal(family.isRunningLow(150), false);
}

export function searchFindsExactStartTypoAndPlural() {
  const catalogue = seeded();
  equal(catalogue.search('milk')[0].itemId, 'item-milk', 'exact');
  equal(catalogue.search('MILK ')[0].itemId, 'item-milk', 'case and spaces');
  equal(catalogue.search('bana')[0].itemId, 'item-banana', 'the start of a word');
  equal(catalogue.search('bananna')[0].itemId, 'item-banana', 'a typo');
  equal(catalogue.search('carrots')[0].itemId, 'item-carrot', 'a plural');
  deepEqual(catalogue.search('   '), [], 'nothing typed');
  deepEqual(catalogue.search('zzzzzz'), [], 'nothing like it');
}

export function searchGivesAFamilysFirstItemAndItsOwnItemsByName() {
  const catalogue = seeded();
  equal(catalogue.search('chicken')[0].itemId, 'item-chicken-breast', 'a family gives its first item');
  equal(catalogue.search('penne')[0].itemId, 'item-pasta-penne', 'an item by its own name');
  assert(ids(catalogue.search('steak')).includes('item-beef-mince'), 'beef is found by its icon, steak');
  const found = ids(catalogue.search('che'));
  equal(new Set(found).size, found.length, 'no item twice');
}

export function searchFindsOtherNames() {
  const catalogue = seeded();
  for (const [text, itemId] of [['double cream', 'item-cream'], ['olive oil', 'item-oil'], ['shallots', 'item-shallot'], ['parsley', 'item-parsley'], ['vegetable stock', 'item-stock-vegetable']]) equal(catalogue.search(text)[0]?.itemId, itemId, text);
}

export function mealPrepIsNeverFound() {
  deepEqual(ids(seeded().search('chicken stir-fry')).filter((id) => id.startsWith('item-prep')), []);
}

export function aliasesMatchWholeNames() {
  const family = new FoodFamily({ familyId: 'fam-rice', familyName: 'Rice' });
  family.addItem(rice());
  const catalogue = new FoodCatalogue([family]);
  equal(catalogue.findByAlias('LONG GRAIN RICE')[0]?.itemId, 'item-rice');
  equal(catalogue.findByAlias('long grain').length, 0, 'part of a name is not a match');
  equal(catalogue.findItem('item-nope'), null);
  equal(catalogue.findFamily('fam-nope'), null);
}

export async function everySeededFoodHangsTogether() {
  const catalogue = seeded();
  const nutrition = new NutritionService();
  const [{ default: locations }, { default: batches }] = await Promise.all([collections.storageLocations.seed(), collections.foodBatches.seed()]);
  const places = new Set(locations.map((place) => place.locationId));
  for (const row of families) {
    assert(catalogue.findFamily(row.familyId).getItems().length > 0, `${row.familyId} has an item`);
    assert(Object.hasOwn(EMOJI, row.iconName), `${row.familyId}: no icon called ${row.iconName}`);
    deepEqual(new FoodFamily(row).validate(), [], row.familyId);
  }
  for (const row of items) {
    assert(catalogue.findFamily(row.familyId), `${row.itemId}: no family ${row.familyId}`);
    assert(places.has(row.defaultLocationId), `${row.itemId}: no place ${row.defaultLocationId}`);
    assert(nutrition.forFood(new FoodItem(row), 100).isComplete(), `${row.itemId}: no nutrition ${row.profileId}`);
    deepEqual(new FoodItem(row).validate(), [], row.itemId);
  }
  for (const row of batches) {
    assert(catalogue.findItem(row.itemId), `${row.batchId}: no item ${row.itemId}`);
    assert(places.has(row.locationId), `${row.batchId}: no place ${row.locationId}`);
  }
  equal(new Set(items.map((row) => row.itemId)).size, items.length, 'no item id twice');
}
