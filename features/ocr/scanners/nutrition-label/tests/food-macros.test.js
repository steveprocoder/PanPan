/* Helper, not on class diagram · tests for Food macros without a page: its steps and limits, the label, the database's values, unknown ones, and a food's own numbers everywhere they are used */
import { LabelScanController } from '../controllers/LabelScanController.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { MacroController, NutritionProfile, NutritionService, macroTag, ownNutrition, portionOf } from '../../../../macros/index.js';
import { foodCardData } from '../../../../inventory/index.js';
import { emit } from '../../../../../core/event-bus.js';
import { LocalRepository, repository as appRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { deepEqual, equal, rejects } from '../../../../../tools/assert.js';

/** Food macros open on a food, with what it was last told to show */
async function onFood(itemId, test) {
  ownNutrition.reset();
  await appRepository.source.loadSeeds?.(); // the mock label looks the food up
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const went = [];
  const router = { go: async (name, params) => went.push([name, params]), back: async () => went.push(['back']), backWhenIdle: async () => went.push(['idle']) };
  const make = () => new LabelScanController({ repository, router });
  const controller = make();
  const shown = {};
  controller.attach({
    showValues: (profile, scene) => { Object.assign(shown, { profile, ...scene }); },
    showServingSize: (grams, portion) => { Object.assign(shown, { grams, portion }); },
    highlightMissingValues: (fields) => { shown.missing = fields; },
  });
  await controller.enter({ mode: 'review', itemId });
  const values = () => shown.rows?.map((row) => row.text);
  try {
    await test({ controller, shown, values, went, repository, make, catalogue: await repository.loadCatalogue() });
  } finally {
    controller.leave();
    ownNutrition.reset();
  }
}

export async function aCountedFoodStepsInHalvesAndItsNumbersGoWithIt() {
  await onFood('item-chicken-breast', async ({ shown, values }) => {
    deepEqual([shown.icon, shown.name, shown.sub, shown.portion.text], ['chicken', 'Chicken, breast', 'Assumed from the food database, per portion. Change them or scan the label', '×1 · 150 g']);
    deepEqual([shown.mock, shown.fromLabel, shown.missing], [false, false, []]);
    const [kcal] = values();
    shown.actions.portion(1);
    deepEqual([shown.portion.text, values()[0]], ['×1½ · 225 g', `${Math.round(Number.parseInt(kcal, 10) * 1.5)} kcal`]);
    for (let i = 0; i < 5; i += 1) shown.actions.portion(-1);
    deepEqual([shown.portion.text, shown.portion.canLess], ['×½ · 75 g', false]);
    for (let i = 0; i < 50; i += 1) shown.actions.portion(1);
    deepEqual([shown.portion.text, shown.portion.canMore], ['×20 · 3000 g', false]);
  });
}

export async function weighedFoodStepsIn25MlOr10G() {
  await onFood('item-milk', async ({ shown }) => {
    shown.actions.portion(1);
    deepEqual([shown.name, shown.portion.text], ['Milk', '125 ml']);
  });
  await onFood('item-pasta-penne', async ({ shown }) => {
    shown.actions.portion(-1);
    equal(shown.portion.text, '90 g');
  });
}

export async function theNumbersStepByTenAndByOneWithinTheirLimits() {
  await onFood('item-banana', async ({ shown, values }) => {
    deepEqual(values(), ['107 kcal', '1.3 g', '24.3 g', '0.4 g']);
    await shown.actions.value('energyKcal', 1);
    await shown.actions.value('proteinGrams', 1);
    await shown.actions.value('fatGrams', -1);
    deepEqual([values(), shown.rows[3].canLess], [['117 kcal', '2.3 g', '24.3 g', '0 g'], false]);
    for (let i = 0; i < 320; i += 1) {
      await shown.actions.value('energyKcal', 1);
      await shown.actions.value('carbohydrateGrams', 1);
    }
    deepEqual([values()[0], values()[2]], ['3000 kcal', '300 g']);
    shown.actions.reset();
    deepEqual(values(), ['107 kcal', '1.3 g', '24.3 g', '0.4 g'], 'Use database values');
  });
}

export async function itsLabelFillsTheNumbersAndAChangeByHandClearsThat() {
  await onFood('item-chicken-breast', async ({ shown, values, went, make }) => {
    const before = values()[0];
    shown.actions.scan();
    deepEqual(went, [['scan-label', { mode: 'label', itemId: 'item-chicken-breast' }]]);
    const scan = make();
    scan.attach({ showCameraPreview: () => {} });
    await scan.enter({ mode: 'label', itemId: 'item-chicken-breast' });
    await scan.captureLabel('mock:label/item-chicken-breast');
    deepEqual([shown.fromLabel, shown.mock, values()[0] === before], [true, true, false]);
    emit('ocr:label-read', { mode: 'label', itemId: 'item-milk', kcalPer100g: 1 });
    emit('ocr:label-read', { mode: 'food', itemId: 'item-chicken-breast', kcalPer100g: 1 });
    equal(shown.fromLabel, true, 'another food’s label changes nothing');
    await shown.actions.value('fatGrams', 1);
    deepEqual([shown.fromLabel, shown.mock], [false, false]);
  });
}

export async function aLabelWithAGapShowsADashNotZero() {
  await onFood('item-milk', async ({ shown, values, repository, make, catalogue }) => {
    emit('ocr:label-read', { mode: 'label', itemId: 'item-milk', kcalPer100g: 120, proteinPer100g: 3, carbohydratePer100g: null, fatPer100g: null, mock: false });
    deepEqual([values(), shown.missing], [['120 kcal', '3 g', '– g', '– g'], ['carbohydratePer100g', 'fatPer100g']]);
    await shown.actions.save();
    const milk = catalogue.findItem('item-milk');
    const estimate = new NutritionService().forFood(milk, 200);
    deepEqual([estimate.isComplete(), estimate.missingInputs, estimate.getKnownValues().energyKcal], [false, ['carbohydrateGrams', 'fatGrams'], 240], 'what is known counts');
    equal(macroTag(milk, 'Milk', new NutritionService()), null);
    const entry = await new MacroController({ repository }).logFood('item-milk', 200);
    deepEqual([entry.estimateStatus, entry.getMacroSnapshot().energyKcal], ['incomplete', 240]);
    const again = make();
    const seen = {};
    again.attach({ showValues: (profile, scene) => Object.assign(seen, scene), showServingSize: () => {}, highlightMissingValues: () => {} });
    await again.enter({ mode: 'review', itemId: 'item-milk' });
    again.leave();
    equal(seen.rows[3].text, '– g', 'still unknown when it is opened again');
    await shown.actions.value('fatGrams', 1);
    equal(values()[3], '1 g');
  });
}

export async function savedNumbersAreUsedEverywhere() {
  await onFood('item-banana', async ({ shown, went, catalogue, repository, make }) => {
    const banana = catalogue.findItem('item-banana');
    const nutrition = new NutritionService();
    equal(macroTag(banana, 'Banana', nutrition).tag, '~107 kcal');
    shown.actions.portion(1);
    shown.actions.portion(1);
    equal(shown.rows[0].text, '215 kcal', 'rounded at each step, as the prototype does');
    await shown.actions.value('energyKcal', 1);
    await shown.actions.save();
    deepEqual(went, [['back']]);
    deepEqual(macroTag(banana, 'Banana', nutrition), { tag: '225 kcal', tagLabel: 'Macros for Banana: 225 kcal a portion, set by you. Edit or scan the label' });
    equal(portionOf(banana), 2);
    const { batches } = await repository.loadInventory();
    const batch = batches.find((other) => other.itemId === 'item-banana') ?? { ...batches[0], itemId: 'item-banana', daysUntilExpiry: () => 3, constructor: batches[0].constructor };
    equal(foodCardData({ family: catalogue.findFamily(banana.familyId), batches: [batch], catalogue }).portion, '×2, 225 kcal', 'the food card');
    equal((await new MacroController({ repository }).logFood('item-banana', 240)).getMacroSnapshot().energyKcal, 225, 'what is eaten');
    const again = make();
    const seen = {};
    again.attach({ showValues: (profile, scene) => Object.assign(seen, scene), showServingSize: (grams, portion) => { seen.portion = portion; }, highlightMissingValues: () => {} });
    await again.enter({ mode: 'review', itemId: 'item-banana' });
    again.leave();
    deepEqual([seen.sub, seen.rows[0].text, seen.portion.text], ['Your numbers, per portion', '225 kcal', '×2 · 240 g']);
    shown.actions.reset();
    equal(shown.rows[0].text, '107 kcal', 'the database’s, whatever was saved');
  });
}

export async function wrongNumbersAndUnknownFoodsAreRefused() {
  await onFood('item-404', async ({ controller, went }) => {
    deepEqual(went, [['idle']], 'there is nothing to show');
    equal(await controller.confirmForItem('item-404', new NutritionProfile({})), false);
  });
  await onFood('item-milk', async ({ controller }) => {
    await rejects(() => controller.editValues(new NutritionProfile({ kcalPer100g: -5 })), 'a negative value is refused');
  });
}

export async function aScannedFoodCanBeLogged() {
  await onFood('item-milk', async ({ repository }) => {
    const text = 'Oat bar\nPer bar (50g)\nEnergy 200kcal\nProtein 5g\nCarbohydrate 30g\nFat 6g';
    const scan = new LabelScanController({ repository, ocr: new OCRService({ name: 'fake', readText: async () => text, imageQuality: async () => 0.9 }) });
    scan.attach({});
    await scan.enter({ mode: 'food' });
    const entry = await scan.logScannedFood(await scan.captureLabel('x'), 50, 'snack');
    deepEqual([entry.description, entry.mealType, entry.getMacroSnapshot().energyKcal], ['Oat bar', 'snack', 200]);
  });
}
