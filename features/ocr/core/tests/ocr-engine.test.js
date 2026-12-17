/* Helper, not on class diagram · tests for the OCR engine seam: the engine contract, the switch, OCRService, and MockEngine playing back the scanners' samples (blurry and no-food pictures too) */
import { check } from '../engines/engine-contract.js';
import { ENGINES, OCR_ENGINE } from '../engines/ocr-config.js';
import { MockEngine } from '../engines/MockEngine.js';
import { MIN_READABLE_QUALITY, OCRService } from '../services/OCRService.js';
import { scanners } from '../scanners.js';
import { NO_FOOD_LINES, SAMPLE_SETS, garble } from '../../scanners/receipt/data/mock-receipts.js';
import { emptyTheAppsList } from '../../scanners/receipt/tests/no-list.js';
import { assert, equal, rejects, throws } from '../../../../tools/assert.js';

const fake = (more = {}) => ({ name: 'fake', readText: async () => 'text', imageQuality: async () => 0.7, ...more });

export function aValidEnginePassesTheContract() {
  equal(check(fake()).name, 'fake');
  check(new MockEngine());
}

export function anEngineWithoutAMethodOrNameIsRefused() {
  throws(() => check(fake({ readText: undefined })), 'readText is needed');
  throws(() => check(fake({ imageQuality: 'no' })), 'imageQuality is needed');
  throws(() => check(fake({ name: '' })), 'a name is needed');
}

export function theSwitchNamesAnEngineThatExists() {
  equal(OCR_ENGINE, 'mock');
  assert(ENGINES[OCR_ENGINE], 'ENGINES has the configured engine');
  equal(new OCRService().engineName, 'mock', 'the service takes the configured engine');
}

export async function theServiceReadsThroughItsEngine() {
  const service = new OCRService(fake());
  equal(service.engineName, 'fake');
  equal(await service.readText('x'), 'text');
  equal(await service.imageQuality('x'), 0.7);
  throws(() => new OCRService({ name: 'broken' }), 'an engine that breaks the contract is refused');
}

export function aPictureIsReadableFromHalf() {
  const service = new OCRService(fake());
  equal(MIN_READABLE_QUALITY, 0.5);
  equal(service.isReadable(0.5), true);
  equal(service.isReadable(0.49), false);
  equal(service.isReadable(0.9), true);
}

export async function theMockScoresEveryPictureWellExceptTheBlurryOne() {
  const engine = new MockEngine();
  equal(await engine.imageQuality('mock:receipt/0'), 0.9);
  equal(await engine.imageQuality('mock:label/item-milk'), 0.9);
  equal(await engine.imageQuality('mock:blurry'), 0.2);
  equal(new OCRService(engine).isReadable(await engine.imageQuality('mock:blurry')), false);
}

export async function theMockPlaysBackTheReceiptSamplesInTurn() {
  await emptyTheAppsList();
  const engine = new MockEngine();
  const first = await engine.readText('mock:receipt/0');
  const lines = first.split('\n');
  equal(lines[0], 'GREENFIELD MARKET');
  assert(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(lines[1]), 'a date and time line');
  assert(lines[2].startsWith('MILK'), 'milk first');
  assert(lines[3].startsWith(garble('BREAD')), 'every third line, the second, is garbled');
  assert(lines.some((line) => line.startsWith('CARRIER BAG')), 'a carrier bag');
  equal(lines.at(-2).trim(), 'TOTAL  £9.40', '(3 foods + the bag) × £2.35');
  assert(lines.at(-1).startsWith('PAID BY CARD'), 'a card line');
  equal(await engine.readText('mock:receipt/' + SAMPLE_SETS.length), first, 'the samples start again');
  assert((await engine.readText('mock:receipt/1')) !== first, 'the next one is another receipt');
}

export async function theMockPrintsAReceiptWithNoFoodForTheNoFoodPath() {
  const text = await new MockEngine().readText('mock:receipt/empty');
  const printed = text.split('\n').filter((line) => line.includes('£2.35'));
  equal(printed.length, NO_FOOD_LINES.length + 1, 'the bag for life and the carrier bag');
  assert(!/MILK|BREAD|EGGS/.test(text));
}

export async function aBlurryOrUnknownPictureHasNoText() {
  const engine = new MockEngine();
  equal(await engine.readText('mock:blurry'), '');
  equal(await engine.readText('mock:nothing/1'), '');
  equal(await engine.readText('photo.jpg'), '');
}

export async function everyScannerThatIsBuiltGivesTheSampleShapeMockEngineNeeds() {
  await emptyTheAppsList();
  const receipt = scanners.find((scanner) => scanner.id === 'receipt');
  const samples = await receipt.mockSamples();
  assert(Array.isArray(samples.kinds) && samples.kinds.includes('receipt'), 'kinds lists the picture kinds it prints');
  equal(typeof samples.text, 'function');
  assert(receipt.parse(await samples.text('0')).lines.length > 0, 'the real parse reads the real sample');
}
