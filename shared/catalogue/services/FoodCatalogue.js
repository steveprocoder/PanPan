/* FoodCatalogue «M» · diagram V2 · feature: shared/catalogue · status: stub */

/**
 * Links on the diagram:
 *   ◇── FoodFamily [1 to 0..*] (aggregation) indexes
 */
export class FoodCatalogue {
  /** -String catalogueVersion */
  catalogueVersion = null;

  /** +findFamily(String familyId) FoodFamily */
  findFamily(familyId) {
    throw new Error('Not built yet: FoodCatalogue.findFamily');
  }

  /** +findItem(String itemId) FoodItem */
  findItem(itemId) {
    throw new Error('Not built yet: FoodCatalogue.findItem');
  }

  /** +search(String text) List<FoodItem> */
  search(text) {
    throw new Error('Not built yet: FoodCatalogue.search');
  }

  /** +findByAlias(String printedName) List<FoodItem> */
  findByAlias(printedName) {
    throw new Error('Not built yet: FoodCatalogue.findByAlias');
  }
}
