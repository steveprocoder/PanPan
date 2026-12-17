/* ReceiptScanView «V» · diagram V3 · feature: ocr/receipt · status: built */
import { ScanView } from '../../../core/views/ScanView.js';
import { showScanMessage } from '../../../core/views/scan-message.js';
import { router } from '../../../../../core/router.js';

/**
 * Diagram: (changed in V3)
 * Extends ScanView (diagram: ScanView <|── ReceiptScanView).
 * Links on the diagram:
 *   ───> ReceiptController (association) captures receipt
 *
 * Scan receipt. A picture goes to ReceiptController.captureReceipt, which shows the retake or no food message itself and gives
 * back null, or saves the receipt and gives it back. Then this screen is replaced by [Old receipts, the new receipt] in one
 * shuffle: Back from the receipt lands on Old receipts, and Back again on wherever the scan was opened.
 */
export class ReceiptScanView extends ScanView {
  get scanTitle() { return 'Scan receipt'; }
  get scanHint() { return 'Fit the whole receipt in the frame'; }
  get pictureKind() { return 'receipt'; }

  async onCapture(imagePath) {
    const receipt = await this.controller.captureReceipt(imagePath);
    if (receipt) await router.go('receipt', { receiptId: receipt.receiptId }, { replace: true, below: [{ name: 'receipts' }] });
  }

  /** +showNoFoodFoundMessage() void · the receipt was read, but nothing on it is food: nothing is saved */
  showNoFoodFoundMessage() {
    showScanMessage(this.el, 'No food found on that receipt. Try again, or add your food by hand.', { addByHand: true });
  }
}
