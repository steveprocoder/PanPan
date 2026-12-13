/* ReceiptScanView «V» · diagram V3 · feature: ocr/receipt · status: stub */
import { ScanView } from '../../../core/views/ScanView.js';

/**
 * Diagram: (changed in V3)
 * Extends ScanView (diagram: ScanView <|── ReceiptScanView).
 * Links on the diagram:
 *   ───> ReceiptController (association) captures receipt
 */
export class ReceiptScanView extends ScanView {
  /** +showNoFoodFoundMessage() void */
  showNoFoodFoundMessage() {
    throw new Error('Not built yet: ReceiptScanView.showNoFoodFoundMessage');
  }
}
