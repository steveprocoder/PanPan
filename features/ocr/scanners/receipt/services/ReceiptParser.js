/* ReceiptParser «M» · diagram V2 · feature: ocr/receipt · status: stub */

/**
 * Links on the diagram:
 *   - - > Receipt (dependency) creates
 */
export class ReceiptParser {
  /** +parse(String rawText) Receipt */
  parse(rawText) {
    throw new Error('Not built yet: ReceiptParser.parse');
  }

  /** +extractLines(String rawText) List<ReceiptLine> */
  extractLines(rawText) {
    throw new Error('Not built yet: ReceiptParser.extractLines');
  }

  /** +extractPurchaseDate(String rawText) Date */
  extractPurchaseDate(rawText) {
    throw new Error('Not built yet: ReceiptParser.extractPurchaseDate');
  }

  /** +removeNonFoodLines(List<ReceiptLine> lines) List<ReceiptLine> */
  removeNonFoodLines(lines) {
    throw new Error('Not built yet: ReceiptParser.removeNonFoodLines');
  }
}
