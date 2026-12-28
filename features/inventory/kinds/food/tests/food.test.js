/* Helper, not on class diagram · tests for the food kind: FoodBatch's rules, best-before dates, how amounts and dates read, the tiles and the food card */
import { FoodBatch } from '../models/FoodBatch.js';
import { FoodBatchSchema } from '../schema/food-batch.schema.js';
import { ExpiryEstimationService } from '../services/ExpiryEstimationService.js';
import { foodCardData } from '../services/food-card-data.js';
import { amtText, fmtAmt, halves, shortDay, useByText } from '../services/food-text.js';
import { tilesOf } from '../services/food-tiles.js';
import { FoodCatalogue } from '../../../../../shared/catalogue/services/FoodCatalogue.js';
import { FoodFamily } from '../../../../../shared/catalogue/models/FoodFamily.js';
import { FoodItem } from '../../../../../shared/catalogue/models/FoodItem.js';
import { NutritionService } from '../../../../macros/index.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { addDays, today } from '../../../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../../../tools/assert.js';

const inDays = (n) => addDays(today(), n);
const row = (more = {}) => ({ batchId: 'a', itemId: 'item-milk', locationId: 'loc-door', inventoryId: 'inv-1', amount: 500, bestBeforeDate: inDays(4), ...more });
function catalogue() {
  const milk = new FoodFamily({ familyId: 'fam-milk', familyName: 'Milk', iconName: 'milk', foodType: 'Dairy' });
  milk.addItem(new FoodItem({ itemId: 'item-milk', itemName: 'milk', measure: 'ml', gramsPerUnit: 1, profileId: 'np-milk' }));
  return new FoodCatalogue([milk]);
}

export function aBatchIsNeverBelowZero() {
  const batch = new FoodBatch(row());
  equal(batch.updateAmount(-1), false);
  equal(batch.updateAmount('lots'), false);
  equal(batch.amount, 500, 'unchanged');
  equal(batch.consume(200.005), true);
  equal(batch.amount, 300, 'two decimals');
  equal(batch.consume(9999), true);
  equal(batch.isUsedUp(), true);
  equal(batch.consume(1), false, 'nothing left to take');
}

export function aBatchExpiresTheDayAfterItsDate() {
  const batch = new FoodBatch(row({ bestBeforeDate: '2026-03-28' }));
  equal(batch.daysUntilExpiry('2026-03-30'), -2, 'across the clocks changing');
  equal(batch.isExpired('2026-03-28'), false, 'fine on the day');
  equal(batch.isExpired('2026-03-29'), true);
  batch.setBestBefore(null);
  equal(batch.daysUntilExpiry(), null);
  equal(batch.isExpired(), false, 'no date, never expired');
}

export function openedFoodKeepsTheShorterDate() {
  const expiry = new ExpiryEstimationService();
  equal(expiry.adjustForOpened(inDays(20), 'Meat'), inDays(2));
  equal(expiry.adjustForOpened(inDays(1), 'Meat'), inDays(1), 'never longer');
  equal(expiry.adjustForOpened(inDays(20), 'Veg'), inDays(5), '5 days for any other type');
}

export function bestBeforeComesFromShelfLifeAndTheFreezer() {
  const expiry = new ExpiryEstimationService();
  const item = new FoodItem({ itemId: 'i', itemName: 'mince', shelfLifeDays: 3 });
  equal(expiry.estimateBestBefore(item, { locationType: 'fridge' }, today()), inDays(3));
  equal(expiry.estimateBestBefore(item, { locationType: 'freezer' }, today()), inDays(90));
  equal(expiry.adjustForFreezing(inDays(200)), inDays(200), 'never shorter');
}

export function amountsReadAsInThePrototype() {
  deepEqual([halves(3), halves(1.5), halves(0.5), halves(0.1)], ['3', '1½', '½', '0']);
  deepEqual([fmtAmt('g', 2.55), fmtAmt('ml', 7.5), fmtAmt('g', 450), fmtAmt('g', 1200), fmtAmt('ml', 1000), fmtAmt('unit', 2.5)], ['2.6 g', '7.5 ml', '450 g', '1.2 kg', '1 l', '×2½']);
  deepEqual([amtText('unit', 1, true), amtText('unit', 1.5, true)], ['1 portion', '1½ portions']);
}

export function datesReadAsInThePrototype() {
  const noon = new Date(2025, 11, 1, 12).getTime();
  deepEqual([useByText(-1, noon), useByText(0, noon), useByText(1, noon), useByText(2, noon)], ['Expired', 'Today', 'Tomorrow', 'In 2 days, Wed 3 Dec']);
  deepEqual([useByText(21, noon), useByText(90, noon), useByText(400, noon)], ['In about 3 weeks', 'In about 3 months', 'Over a year']);
  equal(shortDay(2, noon), 'Wed 3 Dec');
}

export function oneTilePerFamilyPerPlaceTheMostUrgentFirst() {
  const batches = [row({ batchId: 'late', bestBeforeDate: inDays(9) }), row({ batchId: 'f1', locationId: 'loc-f1', bestBeforeDate: inDays(3) }),
    row({ batchId: 'soon', bestBeforeDate: inDays(2) }), row({ batchId: 'gone', amount: 0 })].map((r) => new FoodBatch(r));
  const tiles = tilesOf(batches, catalogue());
  deepEqual(tiles.map((t) => [t.id, t.batches.map((b) => b.batchId), t.goingOff]), [
    ['fam-milk@loc-door', ['soon', 'late'], true],
    ['fam-milk@loc-f1', ['f1'], false],
  ], 'going off is 2 days or less');
}

const cardFor = (more) => foodCardData({ family: catalogue().findFamily('fam-milk'), batches: [new FoodBatch(row(more))], catalogue: catalogue(), nutrition: new NutritionService() });

export function theFoodCardSaysHowMuchWhenAndWhatIsInIt() {
  const card = cardFor({ bestBeforeDate: inDays(1) });
  deepEqual([card.title, card.type, card.qty, card.expiry, card.barPct], ['Milk', 'Dairy', '500 ml', 'Tomorrow, use soon', 8]);
  equal(card.portion.startsWith('100 ml, '), true);
  deepEqual([card.eat, cardFor({ amount: 40 }).eat], ['100 ml', '40 ml'], 'a portion, or what is left');
  deepEqual(card.macros.map((m) => m.label), ['Protein', 'Carbs', 'Fat']);
  equal(cardFor({ bestBeforeDate: inDays(-1) }).barPct, 0, 'expired: an empty bar');
  equal(cardFor({ bestBeforeDate: null }).expiry, 'No date');
}

export function aFoodWithNoNutritionShowsNoMacros() {
  const family = new FoodFamily({ familyId: 'fam-x', familyName: 'X', iconName: 'list', foodType: 'Other' });
  family.addItem(new FoodItem({ itemId: 'item-milk', itemName: 'x', measure: 'g' }));
  const card = foodCardData({ family, batches: [new FoodBatch(row())], catalogue: new FoodCatalogue([family]), nutrition: new NutritionService() });
  deepEqual([card.portion, card.macros], [null, null], 'nothing, never 0');
}

/*
 * A new datapoint is one line (CLAUDE.md rule 7): a test-only FoodBatch whose schema gains one line, shopName. Nothing else
 * changes, yet it comes in from the seed, through the repository into the model, onto the food card, and back out through save.
 */
class TestBatch extends FoodBatch {
  static schema = {
    ...FoodBatchSchema,
    shopName: { type: 'text', default: null, card: true }, // the one new line
  };
}

export async function aNewDatapointIsOneSchemaLine() {
  const collections = { foodBatches: { model: TestBatch, seed: async () => ({ default: [row({ shopName: 'Corner shop' })] }) } };
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const batch = TestBatch.fromJSON(await source.get('foodBatches', 'a'));
  equal(batch.shopName, 'Corner shop', 'from the seed into the model');
  const card = foodCardData({ family: catalogue().findFamily('fam-milk'), batches: [batch], catalogue: catalogue(), nutrition: new NutritionService() });
  deepEqual(card.extras, [{ label: 'Shop name', value: 'Corner shop' }], 'onto the card');
  const repository = new LocalRepository({ source, collections });
  batch.shopName = 'Market';
  assert(repository.source === source && batch.validate().length === 0, 'valid with its new field');
  await source.save('foodBatches', batch.toJSON());
  equal((await source.get('foodBatches', 'a')).shopName, 'Market', 'saved in the record');
}
