/* Helper, not on class diagram · tests for the receipt scanner's rules: reading a printed receipt, matching its lines (clean and garbled), the amounts, Receipt and ReceiptLine, and a new datapoint being one schema line */
import { Receipt } from '../models/Receipt.js';
import { ReceiptLine } from '../models/ReceiptLine.js';
import { ReceiptLineSchema } from '../schema/receipt-line.schema.js';
import { ReceiptParser } from '../services/ReceiptParser.js';
import { NO_FOOD_LINES, SAMPLE_SETS, garble, printReceipt } from '../data/mock-receipts.js';
import { FoodMatchingService } from '../../../../../shared/catalogue/services/FoodMatchingService.js';
import { FoodItem } from '../../../../../shared/catalogue/models/FoodItem.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { today } from '../../../../../core/util/dates.js';
import { assert, deepEqual, equal } from '../../../../../tools/assert.js';

const parser = new ReceiptParser();
/** The food each printed sample name means */
const MEANS = {
  MILK: 'item-milk', BREAD: 'item-bread', EGGS: 'item-eggs', 'CHKN BREAST': 'item-chicken-breast', TOMATOES: 'item-tomato-salad',
  CHEDDAR: 'item-cheese-cheddar', BROCCOLI: 'item-broccoli', ONIONS: 'item-onion-brown', PENNE: 'item-pasta-penne', BASMATI: 'item-rice-basmati',
  GARLIC: 'item-garlic', APPLES: 'item-apple', BANANAS: 'item-banana', STEAK: 'item-beef-steak', FISH: 'item-fish', BACON: 'item-bacon',
  YOGHURT: 'item-yoghurt', JUICE: 'item-juice', BUTTER: 'item-butter',
};

async function catalogue() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  return new LocalRepository({ source, collections }).loadCatalogue();
}
const item = (more) => new FoodItem({ itemId: 'i', itemName: 'milk', measure: 'ml', gramsPerUnit: 1, usualPackSize: 1000, ...more });
const line = (more = {}) => new ReceiptLine({ lineId: 'l1', receiptId: 'r1', printedName: 'MILK', foodLine: true, ...more });

export function parseReadsTheShopTheDateTheTotalAndTheLines() {
  const receipt = parser.parse('GREENFIELD MARKET\n05/03/2026 18:42\nMILK  1L  £2.35\nBRD  ×1  £2.35\nCARRIER BAG  £2.35\nTOTAL  £7.05\nPAID BY CARD ****4821');
  equal(receipt.retailerName, 'GREENFIELD MARKET');
  equal(receipt.purchaseDate, '2026-03-05', 'the date, without the time');
  equal(receipt.totalPrice, 7.05);
  equal(receipt.status, 'draft');
  deepEqual(receipt.lines.map((l) => l.printedName), ['MILK', 'BRD', 'CARRIER BAG'], 'TOTAL and the card line are not items');
  assert(receipt.receiptId.startsWith('rcpt-'));
  assert(receipt.lines.every((l) => l.receiptId === receipt.receiptId && l.lineId && l.foodLine && !l.confirmed), 'lines belong to it, undecided');
  equal(receipt.validate().length, 0);
}

export function amountsAreReadInGramsMillilitresAndUnits() {
  const lines = parser.extractLines('MILK  1L  £2.35\nCHEDDAR  400G  £2.35\nBASMATI  1.2KG  £2.35\nEGGS  ×6  £2.35\nCREAM  250ML  £2.35\nBREAD  £2.35');
  deepEqual(lines.map((l) => [l.quantity, l.unit, l.linePrice]), [[1000, 'ml', 2.35], [400, 'g', 2.35], [1200, 'g', 2.35], [6, 'unit', 2.35], [250, 'ml', 2.35], [null, null, 2.35]]);
  deepEqual(parser.extractLines('nothing to see\nTOTAL £3.00'), []);
}

export function theDateIsReadOrIsToday() {
  equal(parser.extractPurchaseDate('12.11.26'), '2026-11-12');
  equal(parser.extractPurchaseDate('hello'), today());
  equal(parser.extractPurchaseDate('45/45/2026'), today());
}

export async function everyCleanSampleLineIsSureAndEveryGarbledOneIsNot() {
  const matcher = new FoodMatchingService(await catalogue(), { learned: new Map() });
  for (const set of SAMPLE_SETS) {
    const receipt = parser.parse(printReceipt(set));
    equal(receipt.lines.length, set.length + 1, 'the foods and the carrier bag');
    set.forEach((printed, i) => {
      const l = receipt.lines[i];
      const found = matcher.matchLine(l);
      const garbled = i % 3 === 1;
      equal(l.printedName, garbled ? garble(printed.name) : printed.name);
      equal(found?.itemId, MEANS[printed.name], `${l.printedName} is ${MEANS[printed.name]}`);
      if (garbled) assert(l.confidence < 0.75, `${l.printedName} is unsure (${l.confidence})`);
      else assert(l.confidence >= 0.75, `${l.printedName} is sure (${l.confidence})`);
    });
    const bag = receipt.lines.at(-1);
    equal(matcher.matchLine(bag), null, 'the bag matches no food');
  }
}

export async function thePrintedAmountBecomesTheFoodsOwnAmount() {
  const cat = await catalogue();
  const matcher = new FoodMatchingService(cat, { learned: new Map() });
  const receipt = parser.parse(printReceipt(SAMPLE_SETS[1]));
  for (const l of receipt.lines.slice(0, 5)) l.assignItem(matcher.matchLine(l));
  deepEqual(receipt.lines.slice(0, 5).map((l) => [l.itemId, l.quantity, l.unit]),
    [['item-chicken-breast', 2, 'unit'], ['item-tomato-salad', 6, 'unit'], ['item-cheese-cheddar', 400, 'g'], ['item-broccoli', 1, 'unit'], ['item-onion-brown', 3, 'unit']]);
}

export function aLineWithNoPrintedAmountGetsTheUsualPack() {
  const milk = line();
  milk.assignItem(item());
  deepEqual([milk.quantity, milk.unit], [1000, 'ml']);
}

export function anAmountIsConvertedToTheFoodsOwnMeasure() {
  const kilos = line({ quantity: 1200, unit: 'g' });
  kilos.assignItem(item({ itemId: 'rice', measure: 'g' }));
  equal(kilos.quantity, 1200);
  const eggs = line({ quantity: 120, unit: 'g' });
  eggs.assignItem(item({ itemId: 'eggs', measure: 'unit', gramsPerUnit: 60, usualPackSize: 6 }));
  deepEqual([eggs.quantity, eggs.unit], [2, 'unit'], '120 g of 60 g eggs');
  const odd = line({ quantity: 5, unit: 'unit' });
  odd.assignItem(item({ measure: 'g', gramsPerUnit: 0, usualPackSize: 500 }));
  deepEqual([odd.quantity, odd.unit], [500, 'g'], 'no weight per unit: the pack');
}

export function aLineKeepsItsAmountForTheSameFoodAndTakesThePackForAnother() {
  const l = line({ quantity: 2, unit: 'unit' });
  const eggs = item({ itemId: 'eggs', measure: 'unit', gramsPerUnit: 60, usualPackSize: 6 });
  l.assignItem(eggs);
  l.correctQuantity(9, 'unit');
  l.assignItem(eggs);
  equal(l.quantity, 9, 'the same food: nothing changes');
  l.assignItem(item({ itemId: 'milk', measure: 'ml' }));
  deepEqual([l.itemId, l.quantity, l.unit], ['milk', 1000, 'ml'], 'another food: its pack');
}

export function removeNonFoodLinesGreysTheBagsAndWhatMatchedNoFood() {
  const food = line({ lineId: 'a', itemId: 'item-milk', printedName: 'MILK' });
  const bag = line({ lineId: 'b', itemId: null, printedName: 'CARRIER BAG' });
  const bagForLife = line({ lineId: 'c', itemId: 'item-milk', printedName: 'BAG FOR LIFE' });
  const unknown = line({ lineId: 'd', itemId: null, printedName: 'WINE GUMS' });
  const lines = [food, bag, bagForLife, unknown];
  deepEqual(parser.removeNonFoodLines(lines).map((l) => l.lineId), ['a'], 'only the food comes back');
  deepEqual(lines.map((l) => l.foodLine), [true, false, false, false], 'the rest stay, greyed');
  for (const word of ['SUBTOTAL', 'VAT 20%', 'CARD ****1', 'CHANGE', 'TOTAL']) {
    const l = line({ itemId: 'item-milk', printedName: word });
    parser.removeNonFoodLines([l]);
    equal(l.foodLine, false, word);
  }
  assert(NO_FOOD_LINES.length > 0);
}

export function receiptKeepsItsLinesAndOnlyConfirmedFoodEntersTheInventory() {
  const receipt = new Receipt({ receiptId: 'r1' });
  const a = line({ lineId: 'a', itemId: 'item-milk' });
  const b = line({ lineId: 'b', itemId: 'item-eggs' });
  const c = line({ lineId: 'c', itemId: null, foodLine: false });
  for (const l of [a, b, c]) receipt.addLine(l);
  equal(receipt.lines.length, 3);
  equal(a.receiptId, 'r1', 'a line joins the receipt');
  receipt.addLine(line({ lineId: 'a', itemId: 'item-butter' }));
  equal(receipt.lines.length, 3, 'a line with the same id is replaced');
  equal(receipt.lines[0].itemId, 'item-butter', 'in its place');
  b.confirm();
  c.confirm();
  deepEqual(receipt.getConfirmedLines().map((l) => l.lineId), ['b'], 'a non-food line can not be confirmed');
  equal(receipt.removeLine('b'), true);
  equal(receipt.removeLine('b'), false, 'already gone');
  equal(receipt.lines.length, 2);
}

export function aReceiptIsConfirmedOnce() {
  const receipt = new Receipt({ receiptId: 'r1' });
  equal(receipt.status, 'draft');
  receipt.confirm();
  receipt.confirm();
  equal(receipt.status, 'confirmed');
  equal(receipt.validate().length, 0);
  receipt.status = 'paid';
  assert(receipt.validate().length > 0, 'only draft or confirmed');
}

export function lineCorrectionsKeepTheLineSensible() {
  const l = line({ quantity: 2, unit: 'unit' });
  l.correctQuantity(0, 'g');
  l.correctQuantity('lots', 'g');
  l.correctQuantity(-3);
  deepEqual([l.quantity, l.unit], [2, 'unit'], 'not a good amount: ignored');
  l.correctQuantity(500, 'g');
  deepEqual([l.quantity, l.unit], [500, 'g']);
  l.correctName('  Milk ');
  equal(l.printedName, 'Milk');
  l.correctName('  ');
  equal(l.printedName, 'Milk', 'an empty name is ignored');
  const food = item({ gramsPerUnit: 100 });
  equal(l.unitsToGrams(3, food), 300);
  equal(l.gramsToUnits(250, food), 2.5);
  equal(l.canConvertToGrams('unit', food), true);
  equal(l.canConvertToGrams('cups', food), false);
}

export function aNewDatapointIsOneSchemaLine() {
  ReceiptLineSchema.shelf = { type: 'text', default: 'top' };
  try {
    const l = new ReceiptLine({ lineId: 'x', receiptId: 'r', printedName: 'MILK' });
    equal(l.shelf, 'top', 'the model has it');
    equal(l.toJSON().shelf, 'top', 'and saves it');
    equal(ReceiptLine.fromJSON({ ...l.toJSON(), shelf: 'low' }).shelf, 'low', 'and loads it');
    l.shelf = 5;
    assert(l.validate().length > 0, 'and checks it');
  } finally {
    delete ReceiptLineSchema.shelf;
  }
}

export async function everySeededReceiptLineIsAFoodInTheCatalogueOrNoFood() {
  const cat = await catalogue();
  const [{ default: lines }, { default: receipts }] = await Promise.all([import('../data/receiptLines.seed.js'), import('../data/receipts.seed.js')]);
  assert(lines.length > 0 && receipts.length === 3);
  const ids = new Set(receipts.map((receipt) => receipt.receiptId));
  for (const row of lines) {
    assert(ids.has(row.receiptId), `${row.lineId} belongs to a seeded receipt`);
    if (row.foodLine) assert(cat.findItem(row.itemId), `${row.lineId}: ${row.itemId} is in the catalogue`);
    else equal(row.itemId, null);
  }
  deepEqual(receipts.map((receipt) => receipt.totalPrice), [31.1, 14.85, 23.4]);
}
