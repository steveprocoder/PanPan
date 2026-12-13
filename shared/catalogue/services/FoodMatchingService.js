/* FoodMatchingService «M» · diagram V2 · feature: shared/catalogue · status: stub */

/**
 * Links on the diagram:
 *   - - > FoodCatalogue (dependency) searches
 */
export class FoodMatchingService {
  /** +matchLine(ReceiptLine line) FoodItem */
  matchLine(line) {
    throw new Error('Not built yet: FoodMatchingService.matchLine');
  }

  /** +findIngredientCandidates(String ingredientText) List<FoodItem> */
  findIngredientCandidates(ingredientText) {
    throw new Error('Not built yet: FoodMatchingService.findIngredientCandidates');
  }

  /** +normaliseName(String printedName) String */
  normaliseName(printedName) {
    throw new Error('Not built yet: FoodMatchingService.normaliseName');
  }

  /** +learnCorrection(String printedName, String itemId) void */
  learnCorrection(printedName, itemId) {
    throw new Error('Not built yet: FoodMatchingService.learnCorrection');
  }
}
