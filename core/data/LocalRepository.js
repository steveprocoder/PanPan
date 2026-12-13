/* LocalRepository «M» · diagram V3 · feature: core/data · status: stub */

/**
 * Diagram: (changed in V3)
 * Links on the diagram:
 *   ───> DataSource [1 to 1] (association) reads and writes through
 */
export class LocalRepository {
  /** -String databasePath */
  databasePath = null;

  /** -DataSource source */
  source = null;

  /** +loadInventory() InventoryStore */
  async loadInventory() {
    throw new Error('Not built yet: LocalRepository.loadInventory');
  }

  /** +saveInventory(InventoryStore inventory) bool */
  async saveInventory(inventory) {
    throw new Error('Not built yet: LocalRepository.saveInventory');
  }

  /** +loadShoppingList() ShoppingList */
  async loadShoppingList() {
    throw new Error('Not built yet: LocalRepository.loadShoppingList');
  }

  /** +saveShoppingList(ShoppingList list) bool */
  async saveShoppingList(list) {
    throw new Error('Not built yet: LocalRepository.saveShoppingList');
  }

  /** +loadSavedRecipes() List<Recipe> */
  async loadSavedRecipes() {
    throw new Error('Not built yet: LocalRepository.loadSavedRecipes');
  }

  /** +saveRecipe(Recipe recipe) bool */
  async saveRecipe(recipe) {
    throw new Error('Not built yet: LocalRepository.saveRecipe');
  }

  /** +saveTransaction(InventoryTransaction item) bool */
  async saveTransaction(item) {
    throw new Error('Not built yet: LocalRepository.saveTransaction');
  }

  /** +saveConfirmedImport(ReelImport reelImport, Recipe recipe) bool */
  async saveConfirmedImport(reelImport, recipe) {
    throw new Error('Not built yet: LocalRepository.saveConfirmedImport');
  }

  /** +loadNutritionLog(String userId) NutritionLog */
  async loadNutritionLog(userId) {
    throw new Error('Not built yet: LocalRepository.loadNutritionLog');
  }

  /** +saveNutritionLog(String userId, NutritionLog log) bool */
  async saveNutritionLog(userId, log) {
    throw new Error('Not built yet: LocalRepository.saveNutritionLog');
  }

  /** +loadMacroGoal(String userId) MacroGoal */
  async loadMacroGoal(userId) {
    throw new Error('Not built yet: LocalRepository.loadMacroGoal');
  }

  /** +saveMacroGoal(String userId, MacroGoal goal) bool */
  async saveMacroGoal(userId, goal) {
    throw new Error('Not built yet: LocalRepository.saveMacroGoal');
  }

  /** +loadReceipts() List<Receipt> */
  async loadReceipts() {
    throw new Error('Not built yet: LocalRepository.loadReceipts');
  }

  /** +saveReceipt(Receipt receipt) bool */
  async saveReceipt(receipt) {
    throw new Error('Not built yet: LocalRepository.saveReceipt');
  }

  /** +loadUserProfile(String userId) UserProfile */
  async loadUserProfile(userId) {
    throw new Error('Not built yet: LocalRepository.loadUserProfile');
  }

  /** +saveUserProfile(UserProfile profile) bool */
  async saveUserProfile(profile) {
    throw new Error('Not built yet: LocalRepository.saveUserProfile');
  }
}
