/* ReceiptController «C» · diagram V4 · feature: ocr/receipt · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';
import { repository } from '../../../../../core/data/LocalRepository.js';
import { FoodMatchingService } from '../../../../../shared/catalogue/services/FoodMatchingService.js';
import { OCRService } from '../../../core/services/OCRService.js';
import { ReceiptParser } from '../services/ReceiptParser.js';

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
 * Built so far (Phase 3, Part A): captureReceipt, loadReceipts, openReceipt. Part B builds the rest.
 *
 * new ReceiptController()                                  the app's repository, OCR engine and learned corrections
 * new ReceiptController({ repository, ocr, learned })      others (tests)
 */
export class ReceiptController extends Controller {
  #repository;
  #ocr;
  #parser;
  #learned;
  #screen = 'scan';

  constructor({ repository: repo = repository, ocr = new OCRService(), parser = new ReceiptParser(), learned } = {}) {
    super();
    this.#repository = repo;
    this.#ocr = ocr;
    this.#parser = parser;
    this.#learned = learned;
  }

  /** The screen opens: the camera starts, or the receipts (or the one receipt) are shown */
  async enter({ screen = 'scan', receiptId = null } = {}) {
    this.#screen = screen;
    if (screen === 'scan') await this.view?.showCameraPreview?.({ mock: this.#ocr.engineName === 'mock' });
    else if (screen === 'history') await this.loadReceipts();
    else if (screen === 'review') {
      const receipt = await this.openReceipt(receiptId);
      if (receipt) this.view?.showReceipt?.(receipt);
    }
  }

  /** Back on top (the receipt closed): show Old receipts as they are now */
  async resume() {
    if (this.#screen === 'history') await this.loadReceipts();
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
    const matcher = new FoodMatchingService(await this.#repository.loadCatalogue(), this.#learned ? { learned: this.#learned } : undefined);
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

  /** +editLine(ReceiptLine line) void */
  async editLine(line) {
    throw new Error('Not built yet: ReceiptController.editLine');
  }

  /** +removeLine(String lineId) void */
  async removeLine(lineId) {
    throw new Error('Not built yet: ReceiptController.removeLine');
  }

  /** +addMissedLine(ReceiptLine line) void */
  async addMissedLine(line) {
    throw new Error('Not built yet: ReceiptController.addMissedLine');
  }

  /** +proposeBestBefore(Receipt receipt) void */
  async proposeBestBefore(receipt) {
    throw new Error('Not built yet: ReceiptController.proposeBestBefore');
  }

  /** +confirmReceipt(Receipt receipt) int */
  async confirmReceipt(receipt) {
    throw new Error('Not built yet: ReceiptController.confirmReceipt');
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
}
