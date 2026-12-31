/* ReceiptController «C» · diagram V4 · feature: ocr/receipt · status: built */
import { Controller } from '../../../../../core/base/Controller.js';
import { repository } from '../../../../../core/data/LocalRepository.js';
import { emit } from '../../../../../core/event-bus.js';
import { addDays, today } from '../../../../../core/util/dates.js';
import { newId } from '../../../../../core/util/ids.js';
import { FoodMatchingService } from '../../../../../shared/catalogue/services/FoodMatchingService.js';
import { ExpiryEstimationService, FoodBatch, InventoryController, fmtAmt, foodName, shortDay } from '../../../../inventory/index.js';
import { NutritionService, macroTag } from '../../../../macros/index.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { ReceiptLine, UNSURE_BELOW } from '../models/ReceiptLine.js';
import { ReceiptParser } from '../services/ReceiptParser.js';

/** The one user until there are accounts (shared/user/data/userProfiles.seed.js) */
const USER_ID = 'user-1';
/** An amount steps from one step up to this many steps (the prototype's setReceiptQty) */
const MOST_STEPS = 50;
/** A proposed best-before date has this id, then the id of its line: 'prop-line-1-01' */
const PROPOSAL = 'prop-';

/**
 * The lines whose food went into the kitchen since the app was opened. A line says so itself (confirmed) once that is saved too; this covers
 * the moment between those two saves
 */
const addedLines = new Set();

const round2 = (n) => Math.round(n * 100) / 100;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** One step of the amount stepper: the item's pack (500 g of pasta), or 1 unit */
const stepOf = (item) => (item.measure === 'unit' ? 1 : item.usualPackSize);

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   ───> Receipt (association) reviews
 *   - - > OCRService (dependency) reads image
 *   - - > ReceiptParser (dependency) parses text
 *   - - > FoodMatchingService (dependency) matches lines
 *   - - > ExpiryEstimationService (dependency) proposes dates
 *   - - > InventoryController (dependency) imports confirmed lines
 *   - - > LocalRepository (dependency) loads past receipts
 *
 * One controller class for the three receipt screens; each open screen has its own instance. The route's params say which:
 *   { screen: 'scan' }                       ReceiptScanView (Scan receipt)
 *   { screen: 'history' }                    ReceiptHistoryView (Old receipts)
 *   { screen: 'review', receiptId }          ReceiptReviewView (Receipt summary)
 * Built (Phase 3): everything.
 *
 * The review screen's first argument is the Receipt; its second, `scene`, is not on V4 (a change for the team to agree, as
 * KitchenView's is). The controller works it out so the view calls no models or services:
 *   mock        true while the OCR engine is the mock (the Mock badge)
 *   confirmed   the shop is already in the kitchen: no dates, no amber lines, no Confirm
 *   fixing      the id of the unsure line being fixed, or null
 *   rows        one per line, in order: { lineId, icon, label, printed, qty, amount, isFood, locked, atMin, atMax, itemId, tag, tagLabel }
 *               locked: it is in the kitchen, so its amount can't be changed here
 *   search(text)         the best 4 foods for typed text: [{ itemId, icon, label }]
 *   guessOf(line)        the food the scan guessed for a line (its family's name), to fill the search with
 *   lineIdOf(batch), dateOf(batch)   which line a proposed date is for, and how it reads: { text, canSooner }
 *   actions     what a tap does: less, more, sooner, later, fix, cancelFix, fixPick, addFood, addTyped, confirm
 * Proposed best-before dates are FoodBatches that are never saved (id 'prop-<lineId>'): Confirm shop turns them into real ones,
 * and leaving the screen unconfirmed drops them.
 *
 * new ReceiptController()                                              the app's repository, OCR engine and learned corrections
 * new ReceiptController({ repository, ocr, learned, inventory, ... })  others (tests)
 */
export class ReceiptController extends Controller {
  #repository;
  #ocr;
  #parser;
  #learned;
  #inventory;
  #expiry;
  #nutrition;
  #screen = 'scan';
  #receipt = null;
  #context = null;
  #proposals = new Map();
  #fixing = null;
  #confirming = false;

  constructor({ repository: repo = repository, ocr = new OCRService(), parser = new ReceiptParser(), learned, inventory, expiry = new ExpiryEstimationService(), nutrition = new NutritionService() } = {}) {
    super();
    this.#repository = repo;
    this.#ocr = ocr;
    this.#parser = parser;
    this.#learned = learned;
    this.#inventory = inventory ?? new InventoryController({ repository: repo });
    this.#expiry = expiry;
    this.#nutrition = nutrition;
  }

  /** The screen opens: the camera starts, or the receipts (or the one receipt) are shown */
  async enter({ screen = 'scan', receiptId = null } = {}) {
    this.#screen = screen;
    if (screen === 'scan') await this.view?.showCameraPreview?.({ mock: this.#ocr.engineName === 'mock' });
    else if (screen === 'history') await this.loadReceipts();
    else if (screen === 'review') {
      const receipt = await this.openReceipt(receiptId);
      if (!receipt) return;
      await this.#loaded();
      if (receipt.status === 'confirmed') this.#receipt = receipt;
      else await this.proposeBestBefore(receipt);
      this.#show();
    }
  }

  /** Back on top: Old receipts as they are now, or the receipt with the calories Food macros may have changed */
  async resume() {
    if (this.#screen === 'history') await this.loadReceipts();
    else if (this.#screen === 'review' && this.#receipt) this.#show();
  }

  /** The screen closes: proposed dates that weren't confirmed are dropped (reopening the receipt proposes them again) */
  leave() {
    this.#proposals.clear();
    this.#fixing = null;
  }

  /**
   * +captureReceipt(String imagePath) Receipt
   * Reads the picture, parses and matches its lines, and saves the receipt as a draft. Null, saving nothing, when the picture
   * can't be read (the view says to retake it) or no line is food (the view says so).
   */
  async captureReceipt(imagePath) {
    if (!this.#ocr.isReadable(await this.#ocr.imageQuality(imagePath))) {
      this.view?.showRetakeMessage?.();
      return null;
    }
    const receipt = this.#parser.parse(await this.#ocr.readText(imagePath));
    receipt.imagePath = imagePath;
    const matcher = this.#matcher(await this.#repository.loadCatalogue());
    for (const line of receipt.lines) {
      const item = matcher.matchLine(line);
      if (item) line.assignItem(item);
    }
    if (!this.#parser.removeNonFoodLines(receipt.lines).length) {
      this.view?.showNoFoodFoundMessage?.();
      return null;
    }
    await this.#repository.saveReceipt(receipt);
    return receipt;
  }

  /**
   * +editLine(ReceiptLine line) void
   * A line was changed (its amount, or the food it is): it is checked, kept with the draft receipt, and the screen shown again.
   * What is in the kitchen already can't be changed here, nor can a confirmed receipt: the kitchen wouldn't change with it.
   */
  async editLine(line) {
    if (this.#isClosed(line.lineId)) return;
    const problems = line.validate();
    if (problems.length) throw new Error(`Receipt line is not valid: ${problems.join(', ')}`);
    this.#receipt.addLine(line);
    await this.#repository.saveReceipt(this.#receipt);
    this.#show();
  }

  /** +removeLine(String lineId) void · takes a line off the draft receipt. No screen has a button for it (the prototype has none) */
  async removeLine(lineId) {
    if (this.#isClosed(lineId) || !this.#receipt?.removeLine(lineId)) return;
    this.#proposals.delete(lineId);
    if (this.#fixing?.lineId === lineId) this.#fixing = null;
    await this.#repository.saveReceipt(this.#receipt);
    this.#show();
  }

  /** +addMissedLine(ReceiptLine line) void · food the scan missed, or a note with no food: it joins the draft receipt (a food gets a proposed date) */
  async addMissedLine(line) {
    if (this.#isClosed()) return;
    this.#receipt.addLine(line);
    if (line.foodLine && line.itemId) await this.#propose(line);
    await this.#repository.saveReceipt(this.#receipt);
    this.#show();
  }

  /**
   * +proposeBestBefore(Receipt receipt) void
   * One unsaved FoodBatch for every food line: the item's shelf life from the purchase date, in its usual place (never before today).
   * Held here for the review screen to show, until Confirm shop.
   */
  async proposeBestBefore(receipt) {
    this.#receipt = receipt;
    this.#proposals.clear();
    for (const line of receipt.lines) if (line.foodLine && line.itemId && !this.#inKitchen(line)) await this.#propose(line);
  }

  /**
   * +confirmReceipt(Receipt receipt) int
   * Every food line becomes a new batch in the kitchen, on its proposed date, in the item's usual place (repeat buys stay separate
   * batches, so each can be undone from the history). Returns how many were added; a receipt that is already confirmed adds none.
   * A line is confirmed as soon as its food is in the kitchen, and saved then. So when the connection goes halfway, the rest can be tried
   * again (it throws, and the screen is shown again) without adding anything twice. batchCount counts every food of the receipt.
   * Emits 'ocr:receipt-confirmed' { receiptId, batchCount } after saving.
   */
  async confirmReceipt(receipt) {
    if (receipt.status === 'confirmed' || this.#confirming) return 0;
    this.#confirming = true;
    try {
      if (receipt !== this.#receipt || !this.#proposals.size) await this.proposeBestBefore(receipt);
      const { catalogue } = await this.#loaded();
      let batchCount = 0;
      for (const line of receipt.lines) {
        if (!line.foodLine || !line.itemId) continue;
        if (!this.#inKitchen(line)) {
          const item = catalogue.findItem(line.itemId);
          if (!await this.#inventory.addItem(line.itemId, line.quantity, this.#proposals.get(line.lineId).bestBeforeDate, item.defaultLocationId, false)) continue;
          addedLines.add(line.lineId);
          this.#proposals.delete(line.lineId);
        }
        batchCount += 1;
        if (line.confirmed) continue;
        line.confirm();
        await this.#repository.saveReceipt(receipt);
      }
      receipt.confirm();
      try {
        await this.#repository.saveReceipt(receipt);
      } catch (error) {
        receipt.status = 'draft';
        throw error;
      }
      this.#proposals.clear();
      this.#fixing = null;
      emit('ocr:receipt-confirmed', { receiptId: receipt.receiptId, batchCount });
      this.#show();
      return batchCount;
    } catch (error) {
      this.#show(); // Confirm shop can be tapped again
      throw error;
    } finally {
      this.#confirming = false;
    }
  }

  /** +loadReceipts() List<Receipt> · every receipt, newest first; shown when a screen is attached that lists them */
  async loadReceipts() {
    const receipts = await this.#repository.loadReceipts();
    if (!this.view?.showReceipts) return receipts;
    if (receipts.length) this.view.showReceipts(receipts);
    else this.view.showEmptyMessage?.();
    return receipts;
  }

  /** +openReceipt(String receiptId) Receipt · one receipt with its lines, or null if there is no such receipt */
  async openReceipt(receiptId) {
    return (await this.#repository.loadReceipts()).find((receipt) => receipt.receiptId === receiptId) ?? null;
  }

  /** What the review screen needs from the kitchen, loaded once: the catalogue, the places, the inventory's id and the macro preference */
  async #loaded() {
    if (!this.#context) {
      const [store, locations, profile] = await Promise.all([
        this.#repository.loadInventory(), this.#repository.loadStorageLocations(), this.#repository.loadUserProfile(USER_ID)]);
      this.#context = {
        catalogue: store?.catalogue ?? await this.#repository.loadCatalogue(), inventoryId: store?.inventoryId ?? null, locations,
        macroOn: profile?.macroTrackingEnabled ?? true,
      };
    }
    return this.#context;
  }

  #matcher(catalogue) {
    return new FoodMatchingService(catalogue, this.#learned ? { learned: this.#learned } : undefined);
  }

  /** The proposed batch of one food line */
  async #propose(line) {
    const { catalogue, inventoryId, locations } = await this.#loaded();
    const item = catalogue.findItem(line.itemId);
    const place = locations.find((location) => location.locationId === item.defaultLocationId);
    const estimate = this.#expiry.estimateBestBefore(item, place, this.#receipt.purchaseDate);
    this.#proposals.set(line.lineId, new FoodBatch({
      batchId: PROPOSAL + line.lineId, itemId: item.itemId, locationId: item.defaultLocationId, inventoryId, amount: line.quantity,
      purchaseDate: this.#receipt.purchaseDate, bestBeforeDate: estimate < today() ? today() : estimate,
    }));
  }

  /** Show the receipt, then what only a draft has: its amber lines and its proposed dates */
  #show() {
    const receipt = this.#receipt;
    this.view?.showReceipt?.(receipt, this.#scene());
    if (receipt.status === 'confirmed') return;
    const unsure = receipt.lines.filter((line) => this.#unsure(line));
    if (unsure.length) this.view?.highlightLowConfidenceLines?.(unsure);
    for (const batch of this.#proposals.values()) this.view?.showBestBeforeProposal?.(batch);
    if (this.#fixing) this.view?.showLineEditor?.(this.#fixing);
  }

  /** Its food is in the kitchen already, although the rest of the receipt may not be */
  #inKitchen(line) {
    return line.confirmed || addedLines.has(line.lineId);
  }

  /** Nothing here can be changed any more: the receipt is confirmed, or being confirmed, or this line is in the kitchen */
  #isClosed(lineId = null) {
    const line = lineId && this.#receipt?.lines.find((other) => other.lineId === lineId);
    return this.#receipt?.status === 'confirmed' || this.#confirming || Boolean(line && this.#inKitchen(line));
  }

  #unsure(line) {
    return this.#receipt.status !== 'confirmed' && !this.#inKitchen(line) && line.foodLine && Boolean(line.itemId) && (line.confidence ?? 1) < UNSURE_BELOW;
  }

  #scene() {
    const { catalogue, macroOn } = this.#context;
    const lineOf = (lineId) => this.#receipt.lines.find((line) => line.lineId === lineId);
    const matcher = this.#matcher(catalogue);
    const nameOf = (item) => foodName(item, catalogue.findFamily(item.familyId));
    return {
      mock: this.#ocr.engineName === 'mock',
      confirmed: this.#receipt.status === 'confirmed',
      fixing: this.#fixing?.lineId ?? null,
      rows: this.#receipt.lines.map((line) => this.#row(line, catalogue, macroOn)),
      search: (text) => matcher.findIngredientCandidates(text).map((item) => ({ itemId: item.itemId, icon: catalogue.findFamily(item.familyId).iconName, label: nameOf(item) })),
      guessOf: (line) => (line.itemId ? catalogue.findFamily(catalogue.findItem(line.itemId).familyId).familyName : ''),
      lineIdOf: (batch) => batch.batchId.slice(PROPOSAL.length),
      dateOf: (batch) => {
        const days = batch.daysUntilExpiry();
        return { text: shortDay(days), canSooner: days > 0 };
      },
      actions: {
        less: (lineId) => this.#step(lineId, -1),
        more: (lineId) => this.#step(lineId, 1),
        sooner: (lineId) => this.#moveDate(lineId, -1),
        later: (lineId) => this.#moveDate(lineId, 1),
        fix: (lineId) => this.#startFixing(lineOf(lineId)),
        cancelFix: () => { this.#fixing = null; },
        fixPick: (itemId) => this.#fixLine(itemId, catalogue, matcher),
        addFood: (itemId) => this.#addFood(itemId, catalogue),
        addTyped: (text) => this.#addTyped(text),
        confirm: () => this.confirmReceipt(this.#receipt),
      },
    };
  }

  /** What one row shows. A line that isn't food (or has no food yet) is greyed, with no amount to change */
  #row(line, catalogue, macroOn) {
    const item = line.foodLine && line.itemId ? catalogue.findItem(line.itemId) : null;
    if (!item) return { lineId: line.lineId, icon: 'list', label: capital(line.printedName.toLowerCase()), printed: line.printedName, qty: '1', amount: '', isFood: false, atMin: true, atMax: true, tag: '', tagLabel: '' };
    const family = catalogue.findFamily(item.familyId);
    const step = stepOf(item);
    const amount = fmtAmt(item.measure, line.quantity);
    const label = foodName(item, family);
    const row = {
      lineId: line.lineId, icon: family.iconName, label, printed: line.printedName, qty: amount.toUpperCase().replace(' ', ''), amount, isFood: true,
      locked: this.#receipt.status === 'confirmed' || this.#inKitchen(line), atMin: line.quantity <= step, atMax: line.quantity >= step * MOST_STEPS, itemId: item.itemId, tag: '', tagLabel: '',
    };
    return macroOn ? { ...row, ...macroTag(item, label, this.#nutrition) } : row;
  }

  /** The amount stepper: a pack (or 1 unit) at a time, from one step to 50 */
  async #step(lineId, direction) {
    if (this.#isClosed(lineId)) return;
    const line = this.#receipt.lines.find((l) => l.lineId === lineId);
    const item = line?.itemId && (await this.#loaded()).catalogue.findItem(line.itemId);
    if (!item) return;
    const step = stepOf(item);
    line.correctQuantity(round2(Math.max(step, Math.min(step * MOST_STEPS, line.quantity + direction * step))), item.measure);
    await this.editLine(line);
  }

  /** A day sooner (not before today) or later on a proposed date. Only that line's date is drawn again */
  #moveDate(lineId, direction) {
    const batch = this.#proposals.get(lineId);
    if (!batch || (direction < 0 && batch.daysUntilExpiry() <= 0)) return;
    batch.setBestBefore(addDays(batch.bestBeforeDate, direction));
    this.view?.showBestBeforeProposal?.(batch);
  }

  #startFixing(line) {
    if (!line) return;
    this.#fixing = line;
    this.view?.showLineEditor?.(line);
  }

  /** The food picked for an unsure line: it is that food from now on, here and on the next scan (the prototype's fixLine) */
  async #fixLine(itemId, catalogue, matcher) {
    const line = this.#fixing;
    const item = catalogue.findItem(itemId);
    if (!line || !item || this.#isClosed(line.lineId)) return;
    matcher.learnCorrection(line.printedName, item.itemId);
    line.assignItem(item);
    line.correctName(foodName(item, catalogue.findFamily(item.familyId)).toUpperCase());
    line.confidence = 1;
    this.#fixing = null;
    await this.#propose(line);
    await this.editLine(line);
  }

  /** Food the scan missed: one pack of it, unless it is on the receipt already */
  async #addFood(itemId, catalogue) {
    const item = catalogue.findItem(itemId);
    if (!item || this.#receipt.lines.some((line) => line.foodLine && line.itemId === itemId)) return;
    const line = new ReceiptLine({ lineId: newId('line'), receiptId: this.#receipt.receiptId, printedName: foodName(item, catalogue.findFamily(item.familyId)).toUpperCase(), foodLine: true, confidence: 1 });
    line.assignItem(item);
    await this.addMissedLine(line);
  }

  /** Typed text that is no food in the catalogue: a greyed note, once */
  async #addTyped(text) {
    const name = String(text ?? '').trim().toUpperCase();
    if (!name || this.#receipt.lines.some((line) => !line.itemId && line.printedName === name)) return;
    await this.addMissedLine(new ReceiptLine({ lineId: newId('line'), receiptId: this.#receipt.receiptId, printedName: name, quantity: 1, unit: 'unit', foodLine: false }));
  }
}
