/* OCRService «M» · diagram V3 · feature: ocr · status: stub */

/**
 * Diagram: (V3: renamed from ReceiptOCRService)
 * Note on diagram: Mock engine for now. Receipt and nutrition label scanning both use it.
 */
export class OCRService {
  /** -String engineName */
  engineName = null;

  /** +readText(String imagePath) String */
  readText(imagePath) {
    throw new Error('Not built yet: OCRService.readText');
  }

  /** +imageQuality(String imagePath) float */
  imageQuality(imagePath) {
    throw new Error('Not built yet: OCRService.imageQuality');
  }

  /** +isReadable(float quality) bool */
  isReadable(quality) {
    throw new Error('Not built yet: OCRService.isReadable');
  }
}
