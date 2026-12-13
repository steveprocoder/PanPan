/* LabelScanView «V» · diagram V3 · feature: ocr/nutrition-label · status: stub */
import { ScanView } from '../../../core/views/ScanView.js';

/**
 * Diagram: (new in V3)
 * Extends ScanView (diagram: ScanView <|── LabelScanView).
 * Links on the diagram:
 *   ───> LabelScanController (association) captures label
 */
export class LabelScanView extends ScanView {
  /** +showNoNutritionFoundMessage() void */
  showNoNutritionFoundMessage() {
    throw new Error('Not built yet: LabelScanView.showNoNutritionFoundMessage');
  }
}
