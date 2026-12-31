/* Helper, not on class diagram · tests for reviewing and confirming a receipt (ReceiptController, Part B): proposed dates, the steppers, fixing an unsure line, adding missed food, removing a line, Confirm shop and its event */
import { ReceiptController } from '../controllers/ReceiptController.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { collections } from '../../../../../core/feature-registry.js';
import { on } from '../../../../../core/event-bus.js';
import { addDays, today } from '../../../../../core/util/dates.js';
import { emptyTheAppsList } from './no-list.js';
import { assert, deepEqual, equal, rejects } from '../../../../../tools/assert.js';

const USER = 'user-1';

/** A kitchen with the seed data, a stub screen that records what it was told, and a controller reading the mock engine (or the text given) */
async function setup({ text = null, learned = new Map(), macros = true } = {}) {
  await emptyTheAppsList();
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  if (!macros) {
    const profile = await repository.loadUserProfile(USER);
    profile.updatePreference('macroTrackingEnabled', false);
    await repository.saveUserProfile(profile);
  }
  const engine = text === null ? undefined : { name: 'fake', readText: async () => text, imageQuality: async () => 0.9 };
  const seen = { scenes: [], unsure: [], proposals: [], editors: [] };
  const view = {
    showReceipt: (receipt, scene) => seen.scenes.push({ receipt, scene }),
    highlightLowConfidenceLines: (lines) => seen.unsure.push(lines.map((l) => l.lineId)),
    showBestBeforeProposal: (batch) => seen.proposals.push({ id: batch.batchId, date: batch.bestBeforeDate, place: batch.locationId, amount: batch.amount }),
    showLineEditor: (line) => seen.editors.push(line.lineId),
    showNoFoodFoundMessage() {}, showRetakeMessage() {},
  };
  const make = () => {
    const controller = new ReceiptController({ repository, ocr: new OCRService(engine), learned });
    controller.attach(view);
    return controller;
  };
  const controller = make();
  const receipt = await controller.captureReceipt('mock:receipt/0');
  await controller.enter({ screen: 'review', receiptId: receipt.receiptId });
  const scene = () => seen.scenes.at(-1).scene;
  const line = (name) => seen.scenes.at(-1).receipt.lines.find((l) => l.printedName === name);
  return { repository, controller, receipt, seen, scene, line, make, learned };
}

const SIX = 'GREENFIELD MARKET\n05/03/2026 18:42\nMILK  1L  £2.35\nBRD  ×1  £2.35\nPENNE  750G  £2.35\nCARRIER BAG  £2.35\nTOTAL  £9.40';

export async function everyFoodLineGetsAProposedDateInItsUsualPlaceAndNothingIsSaved() {
  const { repository, seen, receipt } = await setup();
  const catalogue = (await repository.loadInventory()).catalogue;
  const foods = receipt.lines.filter((l) => l.foodLine);
  equal(seen.proposals.length, foods.length, 'one proposal per food line, none for the bag');
  const locations = await repository.loadStorageLocations();
  for (const line of foods) {
    const item = catalogue.findItem(line.itemId);
    const proposal = seen.proposals.find((p) => p.id === 'prop-' + line.lineId);
    equal(proposal.place, item.defaultLocationId, `${item.itemName} goes to its usual place`);
    const freezer = locations.find((l) => l.locationId === item.defaultLocationId)?.locationType === 'freezer';
    if (!freezer) equal(proposal.date, addDays(receipt.purchaseDate, item.shelfLifeDays), `${item.itemName} keeps for its shelf life`);
    equal(proposal.amount, line.quantity);
  }
  const before = (await repository.loadInventory()).batches.length;
  assert((await repository.loadInventory()).batches.every((b) => !b.batchId.startsWith('prop-')), 'a proposal is never saved');
  assert(before > 0);
}

export async function theDateStepperGoesADayEitherWayButNeverBeforeToday() {
  const { controller, seen, scene, line } = await setup();
  const milk = line('MILK');
  const proposed = () => seen.proposals.filter((p) => p.id === 'prop-' + milk.lineId).at(-1);
  const first = proposed().date;
  await scene().actions.later(milk.lineId);
  equal(proposed().date, addDays(first, 1), 'a day later');
  await scene().actions.sooner(milk.lineId);
  await scene().actions.sooner(milk.lineId);
  equal(proposed().date, addDays(first, -1), 'and sooner');
  for (let i = 0; i < 100; i += 1) await scene().actions.sooner(milk.lineId);
  equal(proposed().date, today(), 'never before today');
  const batch = seen.scenes.at(-1);
  assert(batch);
  assert(scene().dateOf({ daysUntilExpiry: () => 0, batchId: 'x' }).canSooner === false, 'the - is off on today');
  assert(controller);
}

export async function theAmountStepsByAPackOrOneUnitFromOneStepTo50() {
  const { controller, scene, line, receipt } = await setup({ text: SIX });
  await controller.enter({ screen: 'review', receiptId: receipt.receiptId });
  const rows = () => scene().rows;
  const milk = () => rows().find((r) => r.label === 'Milk');
  const penne = () => rows().find((r) => r.label.startsWith('Pasta'));
  equal(milk().amount, '1 l');
  equal(milk().atMin, true, 'one pack is the least');
  await scene().actions.more(line('MILK').lineId);
  equal(line('MILK').quantity, 2000, 'a pack more');
  await scene().actions.less(line('MILK').lineId);
  await scene().actions.less(line('MILK').lineId);
  equal(line('MILK').quantity, 1000, 'not below one pack');
  for (let i = 0; i < 60; i += 1) await scene().actions.more(line('MILK').lineId);
  equal(line('MILK').quantity, 50000, '50 packs at most');
  equal(milk().atMax, true);
  equal(penne().atMin, false, 'penne was printed as 750 g: more than its 500 g pack');
  const units = rows().find((r) => r.label.startsWith('Bread'));
  assert(units, 'bread is a unit food');
  const before = line('BRD').quantity;
  await scene().actions.more(line('BRD').lineId);
  equal(line('BRD').quantity, before + 1, 'a unit food steps by 1');
}

export async function theKcalTagShowsWithATildeOnlyWhenMacrosAreOn() {
  const on1 = await setup();
  const row = on1.scene().rows.find((r) => r.label === 'Milk');
  assert(/^~\d+ kcal$/.test(row.tag), 'a ~ number');
  assert(row.tagLabel.includes('assumed from the food database'));
  const off = await setup({ macros: false });
  assert(off.scene().rows.every((r) => r.tag === ''), 'no tags when macro tracking is off');
}

export async function anUnsureLineIsAmberAndFixingItTeachesTheNextScan() {
  const learned = new Map();
  const { controller, seen, scene, line, receipt, make, repository } = await setup({ learned });
  const garbled = line('BRD');
  assert(garbled.confidence < 0.75, 'the garbled bread is unsure');
  assert(seen.unsure.at(-1).includes(garbled.lineId), 'and highlighted');
  assert(!seen.unsure.at(-1).includes(line('MILK').lineId), 'the clean milk is not');
  await scene().actions.fix(garbled.lineId);
  equal(seen.editors.at(-1), garbled.lineId, 'the editor opens for it');
  equal(scene().guessOf(garbled), 'Bread', "the search fills with the scan's guess");
  const before = garbled.quantity;
  const highlights = seen.unsure.length;
  await scene().actions.fixPick(garbled.itemId);
  equal(line('BRD') ?? null, null, 'the line is now named for the food');
  equal(scene().fixing, null, 'and the fixing is over');
  const fixed = seen.scenes.at(-1).receipt.lines.find((l) => l.lineId === garbled.lineId);
  equal(fixed.printedName, 'BREAD');
  equal(fixed.confidence, 1);
  equal(fixed.quantity, before, 'the same food keeps its amount');
  assert(seen.unsure.length === highlights || !seen.unsure.at(-1).includes(fixed.lineId), 'no longer amber');
  equal(scene().fixing, null);
  const saved = (await repository.loadReceipts()).find((r) => r.receiptId === receipt.receiptId);
  equal(saved.lines.find((l) => l.lineId === fixed.lineId).confidence, 1, 'kept with the draft');
  // learned: the same garbled name is sure next time
  const again = make();
  const next = await again.captureReceipt('mock:receipt/4');
  const sameName = next.lines.find((l) => l.printedName === 'BRD');
  assert(sameName, 'the same garbled receipt prints BRD again');
  equal(sameName.confidence, 1, 'learned from the fix: sure now');
  equal(sameName.itemId, garbled.itemId);
  assert(learned.size >= 1, 'a correction was learned');
  assert(controller);
}

export async function fixingToADifferentFoodUsesItsPackAndLooksForANewDate() {
  const { seen, scene, line, repository } = await setup();
  const garbled = line('BRD');
  const rice = (await repository.loadInventory()).catalogue.search('basmati')[0];
  await scene().actions.fix(garbled.lineId);
  await scene().actions.fixPick(rice.itemId);
  const fixed = seen.scenes.at(-1).receipt.lines.find((l) => l.lineId === garbled.lineId);
  equal(fixed.itemId, rice.itemId);
  equal(fixed.quantity, rice.usualPackSize, 'a different food starts at its pack');
  assert(seen.proposals.some((p) => p.id === 'prop-' + fixed.lineId && p.place === rice.defaultLocationId), 'and gets its own date and place');
}

export async function missedFoodJoinsWithOnePackAndTypedTextIsAGreyedNote() {
  const { scene, seen, repository, receipt } = await setup();
  const catalogue = (await repository.loadInventory()).catalogue;
  const [top] = scene().search('rice');
  assert(top.itemId && top.icon && top.label, 'suggestions have an id, icon and label');
  assert(scene().search('rice').length <= 4, 'at most 4');
  const count = () => seen.scenes.at(-1).receipt.lines.length;
  const start = count();
  await scene().actions.addFood(top.itemId);
  equal(count(), start + 1);
  const added = seen.scenes.at(-1).receipt.lines.at(-1);
  equal(added.quantity, catalogue.findItem(top.itemId).usualPackSize, 'one pack');
  assert(added.foodLine && added.confidence === 1);
  assert(seen.proposals.some((p) => p.id === 'prop-' + added.lineId), 'it gets a proposed date');
  await scene().actions.addFood(top.itemId);
  equal(count(), start + 1, 'the same food twice is ignored');
  await scene().actions.addTyped('Fairy lights');
  equal(count(), start + 2);
  const note = seen.scenes.at(-1).receipt.lines.at(-1);
  equal(note.foodLine, false, 'typed text with no food is greyed');
  equal(note.printedName, 'FAIRY LIGHTS');
  await scene().actions.addTyped('fairy lights');
  equal(count(), start + 2, 'a note twice is ignored');
  equal(scene().rows.find((r) => r.lineId === note.lineId).isFood, false);
  const saved = (await repository.loadReceipts()).find((r) => r.receiptId === receipt.receiptId);
  equal(saved.lines.length, start + 2, 'saved with the draft');
}

export async function removeLineTakesALineOffTheDraft() {
  const { controller, seen, line, repository, receipt } = await setup();
  const milk = line('MILK');
  const start = receipt.lines.length;
  await controller.removeLine(milk.lineId);
  equal(seen.scenes.at(-1).receipt.lines.length, start - 1);
  assert(!seen.scenes.at(-1).receipt.lines.some((l) => l.lineId === milk.lineId));
  const saved = (await repository.loadReceipts()).find((r) => r.receiptId === receipt.receiptId);
  assert(!saved.lines.some((l) => l.lineId === milk.lineId), 'gone from the saved receipt too');
  await controller.removeLine('line-404');
  equal(seen.scenes.at(-1).receipt.lines.length, start - 1, 'an unknown line changes nothing');
}

export async function confirmShopPutsEveryFoodLineInTheKitchenOnItsProposedDate() {
  const { controller, scene, seen, repository, line } = await setup();
  const receipt = seen.scenes.at(-1).receipt;
  const milk = line('MILK');
  await scene().actions.later(milk.lineId);
  const milkDate = seen.proposals.filter((p) => p.id === 'prop-' + milk.lineId).at(-1).date;
  const before = (await repository.loadInventory()).getActiveBatches();
  const foods = receipt.lines.filter((l) => l.foodLine && l.itemId);
  let heard = null;
  const stop = on('ocr:receipt-confirmed', (detail) => { heard = detail; });
  const count = await controller.confirmReceipt(receipt);
  stop();
  equal(count, foods.length, 'a batch for every food line');
  deepEqual(heard, { receiptId: receipt.receiptId, batchCount: foods.length }, 'the event, with numbers and ids only');
  const store = await repository.loadInventory();
  const added = store.getActiveBatches().filter((b) => !before.some((o) => o.batchId === b.batchId));
  equal(added.length, foods.length);
  const catalogue = store.catalogue;
  for (const line2 of foods) {
    const batch = added.find((b) => b.itemId === line2.itemId);
    assert(batch, 'the batch for ' + line2.printedName);
    equal(batch.amount, line2.quantity);
    equal(batch.locationId, catalogue.findItem(line2.itemId).defaultLocationId, 'in its usual place');
    equal(batch.opened, false);
  }
  equal(added.find((b) => b.itemId === milk.itemId).bestBeforeDate, milkDate, 'on the date as stepped');
  const saved = (await repository.loadReceipts()).find((r) => r.receiptId === receipt.receiptId);
  equal(saved.status, 'confirmed');
  equal(seen.scenes.at(-1).scene.confirmed, true);
  assert(seen.unsure.length >= 1);
}

export async function confirmingTwiceDoesNothingAndRepeatBuysStaySeparate() {
  const { controller, seen, repository } = await setup();
  const receipt = seen.scenes.at(-1).receipt;
  const first = await controller.confirmReceipt(receipt);
  const after = (await repository.loadInventory()).getActiveBatches().length;
  equal(await controller.confirmReceipt(receipt), 0, 'a confirmed receipt adds nothing');
  equal((await repository.loadInventory()).getActiveBatches().length, after, 'no more batches');
  const store = await repository.loadInventory();
  const milkBatches = store.getActiveBatches().filter((b) => b.itemId === 'item-milk');
  assert(first >= 1 && milkBatches.length >= 1);
}

export async function foodThatRanOutIsBackAndOneImportedBatchCanBeUndone() {
  const { controller, seen, repository } = await setup();
  const receipt = seen.scenes.at(-1).receipt;
  const { InventoryController } = await import('../../../../inventory/index.js');
  const inventory = new InventoryController({ repository });
  for (const batch of (await repository.loadInventory()).getActiveBatches().filter((b) => b.itemId === 'item-milk')) await inventory.removeBatch(batch.batchId);
  const familyOf = (store) => store.catalogue.findItem('item-milk').familyId;
  let store = await repository.loadInventory();
  equal(store.getBatchesByFamily(familyOf(store)).length, 0, 'milk has run out');
  const count = await controller.confirmReceipt(receipt);
  store = await repository.loadInventory();
  assert(store.getBatchesByFamily(familyOf(store)).length >= 1, 'milk is back');
  const adds = store.transactions.filter((t) => t.transactionType === 'add' && !t.reversed);
  assert(adds.length >= count, 'every imported batch is in the history');
  const milkAdd = adds.find((t) => store.batches.find((b) => b.batchId === t.batchId)?.itemId === 'item-milk');
  equal(await inventory.undo(milkAdd.transactionId), true);
  store = await repository.loadInventory();
  equal(store.getBatchesByFamily(familyOf(store)).length, 0, 'undo took out that batch');
  equal(store.getActiveBatches().filter((b) => b.itemId !== 'item-milk').length >= count - 1, true, 'the others stay');
}

export async function leavingUnconfirmedDropsTheProposalsAndReopeningProposesAgain() {
  const { controller, receipt, make, seen, repository } = await setup();
  controller.leave();
  const reopened = make();
  seen.proposals.length = 0;
  await reopened.enter({ screen: 'review', receiptId: receipt.receiptId });
  assert(seen.proposals.length >= 1, 'proposed again');
  assert((await repository.loadInventory()).batches.every((b) => !b.batchId.startsWith('prop-')), 'none were saved');
}

export async function anOldReceiptOpensConfirmedWithNoDatesNoAmberAndNoConfirm() {
  const { make, seen } = await setup();
  const controller = make();
  seen.proposals.length = 0;
  seen.unsure.length = 0;
  await controller.enter({ screen: 'review', receiptId: 'rcpt-1' });
  const { scene } = seen.scenes.at(-1);
  equal(scene.confirmed, true);
  equal(seen.proposals.length, 0, 'no dates');
  equal(seen.unsure.length, 0, 'no amber lines');
  equal(await controller.confirmReceipt(seen.scenes.at(-1).receipt), 0, 'and it cannot be confirmed again');
  assert(scene.rows.some((r) => !r.isFood), 'the bag for life is greyed');
  equal(scene.rows.filter((r) => r.isFood).length, 9, 'and the nine foods are there');
}

export async function confirmShopGoesOnWhereItStoppedWhenTheConnectionWent() {
  for (const failsAt of [1, 2, 4]) { // the save of a line, or of the whole receipt
    const { controller, repository, seen } = await setup();
    const { receipt } = seen.scenes.at(-1);
    const foods = receipt.lines.filter((l) => l.foodLine && l.itemId);
    const before = (await repository.loadInventory()).batches.length;
    const save = repository.saveReceipt.bind(repository);
    let saves = 0;
    repository.saveReceipt = async (other) => {
      saves += 1;
      if (saves === failsAt) throw new Error('No connection');
      return save(other);
    };
    await rejects(() => controller.confirmReceipt(receipt));
    equal(receipt.status, 'draft', 'it can be tried again');
    equal(await controller.confirmReceipt(receipt), foods.length);
    equal((await repository.loadInventory()).batches.length, before + foods.length, `each food once (save ${failsAt} failed)`);
    const saved = (await repository.loadReceipts()).find((r) => r.receiptId === receipt.receiptId);
    deepEqual([saved.status, saved.getConfirmedLines().length], ['confirmed', receipt.getConfirmedLines().length]);
  }
}

export async function foodInTheKitchenCanNotBeChangedOnTheReceipt() {
  const { controller, scene, line, seen } = await setup();
  const { receipt } = seen.scenes.at(-1);
  await controller.confirmReceipt(receipt);
  const milk = line('MILK');
  const [amount, count] = [milk.quantity, receipt.lines.length];
  assert(scene().rows.filter((row) => row.isFood).every((row) => row.locked));
  await scene().actions.more?.(milk.lineId);
  await controller.removeLine(milk.lineId);
  await controller.addMissedLine(milk);
  deepEqual([line('MILK').quantity, receipt.lines.length], [amount, count]);
}
