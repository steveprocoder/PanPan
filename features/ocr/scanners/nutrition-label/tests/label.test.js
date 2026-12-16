/* Helper, not on class diagram · tests for the nutrition label scanner: the parser on every sample and on the usual UK wording, per-serving scaling, missing values, the mock label values, and LabelScanController's outcomes and event */
import { NutritionLabelParser } from '../services/NutritionLabelParser.js';
import { LabelScanController } from '../controllers/LabelScanController.js';
import { LABEL_FOODS, labelFactor, labelSamples, printPer100Label, printServingLabel } from '../data/mock-labels.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { MockEngine } from '../../../core/engines/MockEngine.js';
import { NutritionProfile } from '../../../../macros/index.js';
import { on } from '../../../../../core/event-bus.js';
import { repository } from '../../../../../core/data/LocalRepository.js';
import { assert, deepEqual, equal, rejects } from '../../../../../tools/assert.js';

const parser = new NutritionLabelParser();
const near = (a, b, tolerance, message) => assert(Math.abs(a - b) <= tolerance, `${message}: ${a} is not within ${tolerance} of ${b}`);

export function everyFoodLabelIsReadAndScaledTo100g() {
  for (const food of LABEL_FOODS) {
    const text = printServingLabel(food);
    const profile = parser.parse(text);
    assert(profile instanceof NutritionProfile);
    equal(parser.extractServingGrams(text), food.grams, `${food.name}: the serving`);
    const k = 100 / food.grams;
    near(profile.kcalPer100g, food.kcal * k, 1, `${food.name} kcal`);
    near(profile.proteinPer100g, food.p * k, 0.1, `${food.name} protein`);
    near(profile.carbohydratePer100g, food.c * k, 0.1, `${food.name} carbs`);
    near(profile.fatPer100g, food.f * k, 0.1, `${food.name} fat`);
    deepEqual(parser.findMissingValues(profile), [], `${food.name}: nothing missing`);
    equal(profile.dataSource, 'label scan');
    equal(profile.validate().length, 0);
  }
}

export function aPer100gLabelIsTakenAsItIsWhateverTheServing() {
  const profile = parser.parse(printPer100Label({ kcal: 247, p: 12, c: 40, f: 4, servingGrams: 30 }));
  deepEqual([profile.kcalPer100g, profile.proteinPer100g, profile.carbohydratePer100g, profile.fatPer100g], [247, 12, 40, 4]);
  equal(parser.extractServingGrams(printPer100Label({ kcal: 1, p: 1, c: 1, f: 1, servingGrams: 30 })), 30);
  const twoColumns = parser.parse('Typical values per 100g per serving (30g)\nEnergy 1033kJ/247kcal 310kJ/74kcal\nFat 4g 1.2g\nCarbohydrate 40g 12g\nProtein 12g 3.6g');
  deepEqual([twoColumns.kcalPer100g, twoColumns.proteinPer100g, twoColumns.carbohydratePer100g, twoColumns.fatPer100g], [247, 12, 40, 4], 'the first column is per 100 g');
}

export function theUsualUkWordingIsRead() {
  const profile = parser.parse('NUTRITION\nEnergy 1,033 kJ / 247 kcal\nFat 4.1 g\nof which saturates 1.2 g\nSaturated fat 9 g\nCarbohydrate 40.5 g\nof which sugars 3.1 g\nProtein 12.3 g\nper 100g');
  equal(profile.kcalPer100g, 247);
  equal(profile.fatPer100g, 4.1, 'Fat, not the saturates lines');
  equal(profile.carbohydratePer100g, 40.5);
  equal(profile.proteinPer100g, 12.3);
  const carbs = parser.parse('Carbohydrates 22g\nper 100g');
  equal(carbs.carbohydratePer100g, 22, 'Carbohydrates, plural');
}

export function theServingSizeIsFoundInTheUsualWays() {
  equal(parser.extractServingGrams('per serving (30g)'), 30);
  equal(parser.extractServingGrams('Per Serving 45 g'), 45);
  equal(parser.extractServingGrams('Serving size: 125ml'), 125);
  equal(parser.extractServingGrams('30g serving'), 30);
  equal(parser.extractServingGrams('Typical values per 100g'), null, 'no serving on the label');
  equal(parser.extractServingGrams(''), null);
}

export function kilojoulesAloneAreConvertedAndMissingValuesAreNamedNotZero() {
  const kjOnly = parser.parse('per 100g\nEnergy 418kJ\nProtein 2g');
  equal(kjOnly.kcalPer100g, 100, '418 kJ is 100 kcal');
  const profile = parser.parse('per 100g\nEnergy 120kcal\nProtein 3g');
  equal(profile.carbohydratePer100g, null, 'not given is null, not 0');
  deepEqual(parser.findMissingValues(profile), ['carbohydratePer100g', 'fatPer100g']);
  deepEqual(parser.findMissingValues(parser.parse('Opening hours 9 to 5')), ['kcalPer100g', 'proteinPer100g', 'carbohydratePer100g', 'fatPer100g'], 'nothing found: all four');
}

export async function aMockLabelForAFoodIsWithin10PercentOfItsRoughValues() {
  const rough = { key: 'dairy-milk', kcal: 50, p: 3.5, c: 4.8, f: 1.8, servingGrams: 100 };
  const { text } = labelSamples({ roughValues: async () => rough });
  const w = labelFactor(rough.key);
  assert(w >= 0.9 && w <= 1.1, 'the factor is 0.90 to 1.10');
  const profile = parser.parse(await text('item-milk', 'label'));
  near(profile.kcalPer100g, rough.kcal * w, 1, 'kcal');
  near(profile.proteinPer100g, rough.p * w, 0.1, 'protein');
  near(profile.carbohydratePer100g, rough.c * w, 0.1, 'carbs');
  near(profile.fatPer100g, rough.f * w, 0.1, 'fat');
  for (const key of ['a', 'item-milk', 'fam-ricerice-basmati', 'x'.repeat(40), '']) {
    const f = labelFactor(key);
    assert(f >= 0.9 - 1e-9 && f <= 1.1 + 1e-9, `factor for '${key}'`);
  }
  equal(labelFactor('same'), labelFactor('same'), 'the same food always reads the same');
  const unknown = parser.parse(await labelSamples({ roughValues: async () => null }).text('item-404', 'label'));
  assert(unknown.kcalPer100g > 0, 'a food with no values still prints a label');
}

export async function foodModePlaysTheFourFoodsInTurn() {
  const { kinds, text } = labelSamples();
  deepEqual(kinds, ['label', 'food']);
  const names = [];
  for (let n = 0; n < 9; n += 1) names.push((await text(String(n), 'food')).split('\n')[0]);
  deepEqual(names.slice(0, 4), LABEL_FOODS.map((f) => f.name));
  deepEqual(names.slice(4, 8), names.slice(0, 4), 'then round again');
  equal(names[8], LABEL_FOODS[0].name);
}

export async function theMockEngineGivesTheLabelSamplesTheirKind() {
  await repository.source.loadSeeds?.(); // the app does this at start-up; the label sample looks the food up
  const engine = new MockEngine();
  const food = await engine.readText('mock:food/1');
  assert(food.startsWith('Granola pot'), 'food mode');
  const label = await engine.readText('mock:label/item-milk');
  assert(label.startsWith('NUTRITION INFORMATION'), 'label mode');
  const profile = parser.parse(label);
  const milk = (await repository.loadCatalogue()).findItem('item-milk');
  near(profile.kcalPer100g, 50, 6, 'milk is about 50 kcal, within 10%');
  assert(milk);
  equal(await engine.readText('mock:blurry'), '');
}

const view = () => {
  const calls = [];
  return { calls, showRetakeMessage: () => calls.push('retake'), showNoNutritionFoundMessage: () => calls.push('none'), showCameraPreview: (scene) => calls.push(['preview', scene]) };
};
const engineSaying = (text, quality = 0.9) => ({ name: 'fake', readText: async () => text, imageQuality: async () => quality });

export async function captureLabelReadsAndAnnouncesWhatItFound() {
  const controller = new LabelScanController({ ocr: new OCRService(engineSaying(printServingLabel(LABEL_FOODS[0]))) });
  const screen = view();
  controller.attach(screen);
  await controller.enter({ mode: 'food', itemId: 'item-milk' });
  deepEqual(screen.calls[0], ['preview', { mock: false, mode: 'food', itemId: null }], 'food mode has no item; a fake engine is not mock');
  let heard = null;
  const stop = on('ocr:label-read', (detail) => { heard = detail; });
  const profile = await controller.captureLabel('mock:food/0');
  stop();
  assert(profile instanceof NutritionProfile);
  deepEqual(heard, { mode: 'food', itemId: null, servingGrams: 60, kcalPer100g: 350, proteinPer100g: 33.3, carbohydratePer100g: 36.7, fatPer100g: 11.7 }, 'numbers and ids only');
  assert(Object.values(heard).every((v) => v === null || typeof v === 'number' || typeof v === 'string'));
}

export async function labelModeCarriesTheFoodItWasScannedFor() {
  const controller = new LabelScanController({ ocr: new OCRService(engineSaying(printPer100Label({ kcal: 100, p: 5, c: 10, f: 2, servingGrams: 100 }))) });
  controller.attach(view());
  await controller.enter({ mode: 'label', itemId: 'item-milk' });
  let heard = null;
  const stop = on('ocr:label-read', (detail) => { heard = detail; });
  await controller.captureLabel('mock:label/item-milk');
  stop();
  equal(heard.mode, 'label');
  equal(heard.itemId, 'item-milk');
  equal(heard.servingGrams, 100);
}

export async function aBlurryPictureOrAPageWithNoNutritionSaysSoAndAnnouncesNothing() {
  let heard = 0;
  const stop = on('ocr:label-read', () => { heard += 1; });
  const blurry = new LabelScanController({ ocr: new OCRService(engineSaying('x', 0.2)) });
  const a = view();
  blurry.attach(a);
  equal(await blurry.captureLabel('mock:blurry'), null);
  equal(a.calls[0], 'retake');
  const empty = new LabelScanController({ ocr: new OCRService(engineSaying('Best before 12 Dec')) });
  const b = view();
  empty.attach(b);
  equal(await empty.captureLabel('mock:label/x'), null);
  equal(b.calls[0], 'none');
  stop();
  equal(heard, 0, 'nothing was announced');
}

export async function aLabelWithSomeValuesMissingIsStillAnnouncedWithNullsForTheGaps() {
  const controller = new LabelScanController({ ocr: new OCRService(engineSaying('per 100g\nEnergy 120kcal\nProtein 3g')) });
  controller.attach(view());
  await controller.enter({ mode: 'label', itemId: 'item-milk' });
  let heard = null;
  const stop = on('ocr:label-read', (detail) => { heard = detail; });
  const profile = await controller.captureLabel('mock:label/item-milk');
  stop();
  deepEqual(parser.findMissingValues(profile), ['carbohydratePer100g', 'fatPer100g']);
  equal(heard.kcalPer100g, 120);
  equal(heard.carbohydratePer100g, null);
  equal(heard.servingGrams, null);
}

export async function editValuesChecksTheNumbersAndAnnouncesThemAgain() {
  const controller = new LabelScanController({ ocr: new OCRService(engineSaying('')) });
  controller.attach(view());
  await controller.enter({ mode: 'label', itemId: 'item-milk' });
  const heard = [];
  const stop = on('ocr:label-read', (detail) => heard.push(detail));
  await controller.editValues(new NutritionProfile({ kcalPer100g: 60, proteinPer100g: 4, carbohydratePer100g: 5, fatPer100g: 2 }));
  stop();
  equal(heard.length, 1);
  equal(heard[0].kcalPer100g, 60);
  equal(heard[0].itemId, 'item-milk');
  await rejects(() => controller.editValues(new NutritionProfile({ kcalPer100g: -5 })), 'a negative value is refused');
}

export async function theLabelStubsThatBelongToPhase6StillSayNotBuilt() {
  const controller = new LabelScanController();
  let error = null;
  try { controller.confirmForItem('item-milk', null); } catch (e) { error = e; }
  assert(error?.message.includes('Not built yet'), 'confirmForItem');
  error = null;
  try { controller.logScannedFood(null, 100, 'snack'); } catch (e) { error = e; }
  assert(error?.message.includes('Not built yet'), 'logScannedFood');
}
