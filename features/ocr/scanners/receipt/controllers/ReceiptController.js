/* ReceiptController «C» · diagram V4 · feature: ocr/receipt · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';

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
 */
export class ReceiptController extends Controller {
  /** +captureReceipt(String imagePath) Receipt */
  captureReceipt(imagePath) {
    throw new Error('Not built yet: ReceiptController.captureReceipt');
  }

  /** +editLine(ReceiptLine line) void */
  editLine(line) {
    throw new Error('Not built yet: ReceiptController.editLine');
  }

  /** +removeLine(String lineId) void */
  removeLine(lineId) {
    throw new Error('Not built yet: ReceiptController.removeLine');
  }

  /** +addMissedLine(ReceiptLine line) void */
  addMissedLine(line) {
    throw new Error('Not built yet: ReceiptController.addMissedLine');
  }

  /** +proposeBestBefore(Receipt receipt) void */
  proposeBestBefore(receipt) {
    throw new Error('Not built yet: ReceiptController.proposeBestBefore');
  }

  /** +confirmReceipt(Receipt receipt) int */
  confirmReceipt(receipt) {
    throw new Error('Not built yet: ReceiptController.confirmReceipt');
  }

  /** +loadReceipts() List<Receipt> */
  loadReceipts() {
    throw new Error('Not built yet: ReceiptController.loadReceipts');
  }

  /** +openReceipt(String receiptId) Receipt */
  openReceipt(receiptId) {
    throw new Error('Not built yet: ReceiptController.openReceipt');
  }
}
