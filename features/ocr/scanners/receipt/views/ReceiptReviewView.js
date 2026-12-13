/* ReceiptReviewView «V» · diagram V2 · feature: ocr/receipt · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Links on the diagram:
 *   ───> ReceiptController (association) reviews and confirms
 */
export class ReceiptReviewView extends View {
  /** +showReceipt(Receipt receipt) void */
  showReceipt(receipt) {
    throw new Error('Not built yet: ReceiptReviewView.showReceipt');
  }

  /** +highlightLowConfidenceLines(List<ReceiptLine> lines) void */
  highlightLowConfidenceLines(lines) {
    throw new Error('Not built yet: ReceiptReviewView.highlightLowConfidenceLines');
  }

  /** +showLineEditor(ReceiptLine line) void */
  showLineEditor(line) {
    throw new Error('Not built yet: ReceiptReviewView.showLineEditor');
  }

  /** +showBestBeforeProposal(FoodBatch batch) void */
  showBestBeforeProposal(batch) {
    throw new Error('Not built yet: ReceiptReviewView.showBestBeforeProposal');
  }

  /** +addMissedItem() void */
  addMissedItem() {
    throw new Error('Not built yet: ReceiptReviewView.addMissedItem');
  }
}
