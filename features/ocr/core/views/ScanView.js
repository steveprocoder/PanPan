/* ScanView «V» · diagram V3 · feature: ocr · status: stub */
import { View } from '../../../../core/base/View.js';

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   <|── ReceiptScanView (inheritance)
 *   <|── LabelScanView (inheritance)
 */
export class ScanView extends View {
  /** +showCameraPreview() void */
  showCameraPreview() {
    throw new Error('Not built yet: ScanView.showCameraPreview');
  }

  /** +showCameraPermissionMessage() void */
  showCameraPermissionMessage() {
    throw new Error('Not built yet: ScanView.showCameraPermissionMessage');
  }

  /** +showRetakeMessage() void */
  showRetakeMessage() {
    throw new Error('Not built yet: ScanView.showRetakeMessage');
  }
}
