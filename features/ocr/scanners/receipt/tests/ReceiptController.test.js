/* Helper, not on class diagram · tests for ReceiptController (Part A): the three captureReceipt outcomes (receipt, retake, no food), loadReceipts, openReceipt and what each screen shows when it opens */
import { ReceiptController } from '../controllers/ReceiptController.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { emptyTheAppsList } from './no-list.js';
import { assert, equal } from '../../../../../tools/assert.js';

async function setup(engine) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const calls = [];
  const view = {
    showRetakeMessage: () => calls.push('retake'),
    showNoFoodFoundMessage: () => calls.push('nofood'),
    showCameraPreview: (scene) => calls.push(['preview', scene.mock]),
    showReceipts: (receipts) => calls.push(['receipts', receipts.length]),
    showEmptyMessage: () => calls.push('empty'),
    showReceipt: (receipt) => calls.push(['receipt', receipt.receiptId]),
  };
  const controller = new ReceiptController({ repository, ocr: new OCRService(engine), learned: new Map() });
  controller.attach(view);
  return { controller, repository, calls };
}

const engineSaying = (text, quality = 0.9) => ({ name: 'fake', readText: async () => text, imageQuality: async () => quality });

export async function aReadableReceiptWithFoodIsSavedAsADraft() {
  const { controller, repository, calls } = await setup(engineSaying('SHOP\n05/03/2026 18:42\nMILK  1L  £2.35\nBREAD  £2.35\nCARRIER BAG  £2.35\nTOTAL  £7.05'));
  const receipt = await controller.captureReceipt('mock:receipt/0');
  assert(receipt, 'a receipt came back');
  equal(receipt.status, 'draft');
  equal(receipt.imagePath, 'mock:receipt/0');
  equal(receipt.lines.length, 3, 'every printed line is kept');
  equal(receipt.lines.filter((l) => l.foodLine).length, 2, 'the bag is greyed, not food');
  equal(calls.length, 0, 'no message');
  const saved = (await repository.loadReceipts()).find((r) => r.receiptId === receipt.receiptId);
  assert(saved && saved.lines.length === 3, 'saved with its lines');
}

export async function aBlurryPictureAsksForARetakeAndSavesNothing() {
  const { controller, repository, calls } = await setup(engineSaying('MILK  £2.35', 0.2));
  const before = (await repository.loadReceipts()).length;
  equal(await controller.captureReceipt('mock:blurry'), null);
  equal(calls[0], 'retake');
  equal((await repository.loadReceipts()).length, before);
}

export async function aReceiptWithNoFoodSaysSoAndSavesNothing() {
  const { controller, repository, calls } = await setup(engineSaying('SHOP\n05/03/2026 18:42\nCARRIER BAG  £2.35\nTOTAL  £2.35'));
  const before = (await repository.loadReceipts()).length;
  equal(await controller.captureReceipt('mock:receipt/empty'), null);
  equal(calls[0], 'nofood');
  equal((await repository.loadReceipts()).length, before);
}

export async function theMockEngineScansTheFirstSampleAndTheEmptyOne() {
  await emptyTheAppsList();
  const { controller } = await setup(undefined);
  const first = await controller.captureReceipt('mock:receipt/0');
  assert(first && first.lines.some((l) => l.foodLine), 'the fallback sample has food');
  equal(await controller.captureReceipt('mock:receipt/empty'), null, 'the empty sample has none');
}

export async function loadReceiptsListsTheSeedsNewestFirstAndOpenReceiptFindsOne() {
  const { controller, calls } = await setup(engineSaying(''));
  const receipts = await controller.loadReceipts();
  equal(receipts.length, 3);
  assert(receipts[0].purchaseDate >= receipts[1].purchaseDate && receipts[1].purchaseDate >= receipts[2].purchaseDate, 'newest first');
  equal(calls[0][0], 'receipts');
  const one = await controller.openReceipt('rcpt-2');
  equal(one.receiptId, 'rcpt-2');
  assert(one.lines.length > 0, 'with its lines');
  equal(await controller.openReceipt('rcpt-404'), null);
}

export async function eachScreenShowsItsOwnThingWhenItOpens() {
  const scan = await setup(undefined);
  await scan.controller.enter({ screen: 'scan' });
  equal(scan.calls[0][0], 'preview');
  equal(scan.calls[0][1], true, 'the Mock badge for the mock engine');
  const history = await setup(undefined);
  await history.controller.enter({ screen: 'history' });
  equal(history.calls[0][0], 'receipts');
  const review = await setup(undefined);
  await review.controller.enter({ screen: 'review', receiptId: 'rcpt-1' });
  equal(review.calls[0][1], 'rcpt-1');
}
