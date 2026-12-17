# PanPan class diagram V4 (text version for AI tools)

This is a plain-text description of the class diagram, so AI coding tools can read it. It is an input for writing code, not a diagram. The class diagram itself is drawn by hand by the team in draw.io (the module does not allow AI-generated UML diagrams) and is not kept in this folder.

**This file is the single source of truth for the class diagram.** The code follows it, and the hand-drawn V4 is drawn from it and must match it. To change the design: agree it as a team, change this file first (mark the change `← V4`, or the next version), then redraw. If the drawing and this file ever disagree, the team decides which is right and both are corrected the same day.

This text is V2 plus the V3 changes (marked `← V3`) plus the V4 changes (marked `← V4`).

Stereotypes: «M» model (entities AND services), «V» view, «C» controller. «interface» marks a contract.

Relationship notation, read from the class it is listed under:
- `◆── X` composition: this class owns X; X cannot exist without it
- `◇── X` aggregation: this class holds X; X can exist on its own
- `───> X` association: this class refers to X
- `- - > X` dependency: this class calls or creates X
- `──── X` plain link
- `<|── X` inheritance: X extends this class
- `<|- - X` realisation: X implements this interface
- `[1 to 0..*]` multiplicity: this side to the X side

93 classes: 55 «M», 25 «V», 13 «C». 164 relationships.

## What changed from V2

1. **OCR master.** `ReceiptOCRService` renamed `OCRService` (+ `engineName`). New `ScanView` parent of `ReceiptScanView` and `LabelScanView`. New `LabelReviewView`, `NutritionLabelParser`, `LabelScanController` for nutrition label scanning.
2. **Cookware.** New `CookwareView` (My Inventory screen). `CookwareItem` gets `custom`. `InventoryController` gets `setCookwareOwned` and `addCustomCookware`.
3. **Settings.** New `SettingsView` and `SettingsController`. `UserProfile` gets four preference flags and `updatePreference`.
4. **Data layer.** New `DataSource` «interface» and `HardcodedDataSource`. `LocalRepository` gets `source`, receipts and user profile load/save.

## What changed from V3

1. **Home.** New `HomeController`. `HomeView` now talks only to it, and it gathers use-soon food, the shopping list count and today's macros from their controllers.
2. **Screens that had no view.** New `ReceiptHistoryView` (Old receipts), with `ReceiptController.loadReceipts` and `openReceipt`. New `CookModeView` (How to cook), with `CookingController.listModes`. Coming soon stays off the diagram (dropped).
3. **Intro.** New `IntroView` and `IntroController` for the five first-run screens. `UserProfile` gets `introSeen`.
4. **Renamed.** `InventoryView` is now `FoodFormView` (the Add or edit food screen).
5. **Data layer.** New `LocalStorageDataSource`, a second `DataSource` that keeps data between visits. `LocalRepository` gets `loadCatalogue`, `loadStorageLocations` and `saveStorageLocation`.
6. **Inventory.** `InventoryController` gets `eatPortion`, and `addItem` takes a place and an opened flag. `InventoryTransaction` gets `before` (for undo). `ExpiryEstimationService.adjustForOpened` takes the food type. `InventoryController` now uses `NutritionService` (macros on the food card) and `ExpiryEstimationService` (opened food). `KitchenView` no longer links to `MacroController`: the plate goes through `eatPortion`, and macros log the portion later.
7. **Recipes.** `AIRecipeService.generateRecipe` takes the cookware you own.
8. **Multiplicities fixed.** `Recipe ◇── CookwareItem [0..* to 0..*]` and `CookingSession ◇── HeadsetConnection [0..* to 0..1]`.

## Models: entities and services «M»

### UserProfile «M» (changed in V3)
Attributes:
- `-String userId`
- `-String displayName`
- `-bool notificationsEnabled`
- `-int expiryAlertDays`
- `-bool smartwatchPaired`
- `-bool headsetPaired`
- `-bool reducedMotion`  ← V3
- `-bool foodCardsEnabled`  ← V3
- `-bool undoPromptEnabled`  ← V3
- `-bool macroTrackingEnabled`  ← V3
- `-bool introSeen`  ← V4
Operations:
- `+setExpiryAlertDays(int days) void`
- `+enableNotifications(bool enabled) void`
- `+pairSmartwatch(String deviceId) bool`
- `+pairHeadset(String deviceId) bool`
- `+updatePreference(String key, bool value) void`  ← V3
Relationships:
- `───> ExpiryAlert [1 to 0..*]` (association) receives
- `◆── NutritionLog [1 to 0..1]` (composition) owns
- `◆── MacroGoal [1 to 0..1]` (composition) sets

### InventoryStore «M»
Attributes:
- `-String inventoryId`
- `-DateTime lastUpdated`
Operations:
- `+getActiveBatches() List<FoodBatch>`
- `+getBatchesByFamily(String familyId) List<FoodBatch>`
- `+getBatchesByLocation(String locationId) List<FoodBatch>`
- `+addBatch(FoodBatch batch) void`
- `+removeBatch(String batchId) bool`
- `+consume(String itemId, float amount) bool`
- `+getAvailableGrams(String familyId) float`
- `+getRunningLow() List<FoodFamily>`
- `+getExpiring(int days) List<FoodBatch>`
Relationships:
- `◆── FoodBatch [1 to 0..*]` (composition) contains
- `◆── InventoryTransaction [1 to 0..*]` (composition) logs
- `◇── CookwareItem [1 to 0..*]` (aggregation) records

### FoodFamily «M»
Attributes:
- `-String familyId`
- `-String familyName`
- `-String foodType`
- `-String iconName`
- `-float runningLowGrams`
Operations:
- `+getItems() List<FoodItem>`
- `+addItem(FoodItem item) void`
- `+isRunningLow(float availableGrams) bool`
Relationships:
- `◆── FoodItem [1 to 1..*]` (composition) groups

### FoodItem «M»
Attributes:
- `-String itemId`
- `-String itemName`
- `-String measure`
- `-float gramsPerUnit`
- `-float usualPackSize`
- `-int shelfLifeDays`
- `-String defaultLocationId`
- `-List<String> aliases`
Operations:
- `+toGrams(float amount) float`
- `+fromGrams(float grams) float`
- `+matchesAlias(String printedName) bool`
- `+packsNeeded(float amount) int`
Relationships:
- `──── FoodBatch [1 to 0..*]` (link) defines
- `───> NutritionProfile [0..* to 0..1]` (association) uses

### FoodBatch «M»
Attributes:
- `-String batchId`
- `-float amount`
- `-Date purchaseDate`
- `-Date bestBeforeDate`
- `-bool opened`
- `-String entrySource`
Operations:
- `+updateAmount(float amount) bool`
- `+consume(float amount) bool`
- `+markOpened(Date openedDate) void`
- `+setBestBefore(Date date) void`
- `+daysUntilExpiry(Date today) int`
- `+isExpired(Date today) bool`
- `+isUsedUp() bool`
Relationships:
- `───> StorageLocation [0..* to 1]` (association) stored in
Note on diagram:
- Repeat purchases stay as separate batches with their own dates.

### StorageLocation «M»
Attributes:
- `-String locationId`
- `-String locationName`
- `-String locationType`
- `-int displayOrder`
Operations:
- `+rename(String newName) void`
- `+getDisplayName() String`

### InventoryTransaction «M»
Attributes:
- `-String transactionId`
- `-String transactionType`
- `-float amount`
- `-DateTime occurredAt`
- `-bool reversed`
- `-Map before`  ← V4
Operations:
- `+reverse() bool`
- `+getDescription() String`
Relationships:
- `───> FoodBatch [0..* to 1]` (association) changes
Note on diagram:
- `before` keeps the batch as it was (amount, best-before date, opened, place), so undo can put it back.  ← V4

### CookwareItem «M» (changed in V3)
Attributes:
- `-String cookwareId`
- `-String cookwareName`
- `-bool owned`
- `-bool custom`  ← V3
Operations:
- `+setOwned(bool owned) void`

### Receipt «M»
Attributes:
- `-String receiptId`
- `-String retailerName`
- `-Date purchaseDate`
- `-float totalPrice`
- `-String imagePath`
- `-String status`
Operations:
- `+addLine(ReceiptLine line) void`
- `+removeLine(String lineId) bool`
- `+getConfirmedLines() List<ReceiptLine>`
- `+confirm() void`
Relationships:
- `◆── ReceiptLine [1 to 0..*]` (composition) contains

### ReceiptLine «M»
Attributes:
- `-String lineId`
- `-String printedName`
- `-float quantity`
- `-String unit`
- `-float linePrice`
- `-float confidence`
- `-bool foodLine`
- `-bool confirmed`
Operations:
- `+assignItem(FoodItem item) void`
- `+correctQuantity(float quantity, String unit) void`
- `+correctName(String name) void`
- `+confirm() void`
- `+reject() void`
Relationships:
- `───> FoodItem [0..* to 0..1]` (association) matched to
Note on diagram:
- Only confirmed lines enter the inventory.

### ExpiryAlert «M»
Attributes:
- `-String alertId`
- `-DateTime generatedAt`
- `-String deliveryStatus`
- `-bool opened`
Operations:
- `+getAffectedBatches() List<FoodBatch>`
- `+markDelivered() void`
- `+markFailed() void`
- `+markOpened() void`
Relationships:
- `───> FoodBatch [0..* to 1..*]` (association) concerns

### Recipe «M»
Attributes:
- `-String recipeId`
- `-String title`
- `-String sourceType`
- `-String sourceUrl`
- `-String creatorName`
- `-int baseServings`
- `-int preparationMinutes`
- `-int cookingMinutes`
- `-bool saved`
Operations:
- `+getIngredients() List<RecipeIngredient>`
- `+getSteps() List<RecipeStep>`
- `+getCookware() List<CookwareItem>`
- `+setBaseServings(int servings) void`
- `+setSaved(bool saved) void`
Relationships:
- `◆── RecipeIngredient [1 to 0..*]` (composition) contains
- `◆── RecipeStep [1 to 0..*]` (composition) contains
- `◇── CookwareItem [0..* to 0..*]` (aggregation) needs  ← V4
Note on diagram:
- Imported drafts may be incomplete. Confirm at least one ingredient and one ordered step before saving.

### RecipeIngredient «M»
Attributes:
- `-String ingredientId`
- `-String displayText`
- `-float sourceQuantity`
- `-String sourceUnit`
- `-float baseGrams`
- `-bool quantityKnown`
- `-bool gramsKnown`
- `-bool optional`
Operations:
- `+getScaledGrams(int baseServings, int servings) float`
- `+setQuantity(float quantity, String unit) void`
- `+selectSubstitute(FoodItem item) void`
- `+needsReview() bool`
Relationships:
- `───> FoodFamily [0..* to 0..1]` (association) matched family
- `───> FoodItem [0..* to 0..1]` (association) chosen item

### RecipeStep «M»
Attributes:
- `-String stepId`
- `-int stepNumber`
- `-String instruction`
- `-int timerSeconds`
- `-String imagePath`
- `-int videoTimestampSeconds`
Operations:
- `+getIngredients() List<RecipeIngredient>`
- `+hasTimer() bool`
- `+hasSourceTimestamp() bool`
- `+needsMeasuring() bool`
Relationships:
- `───> RecipeIngredient [0..* to 0..*]` (association) uses

### RecipeMatch «M»
Attributes:
- `-String matchId`
- `-int requestedServings`
- `-float availabilityScore`
- `-float expiryPriorityScore`
- `-float cookwareScore`
- `-float overallScore`
- `-int maxServings`
Operations:
- `+isFullyAvailable() bool`
- `+getAvailableIngredients() List<IngredientAvailability>`
- `+getShortfalls() List<IngredientAvailability>`
- `+getUnverifiedIngredients() List<IngredientAvailability>`
- `+getSubstitutions() List<FoodItem>`
Relationships:
- `───> Recipe [0..* to 1]` (association) evaluates
- `◆── IngredientAvailability [1 to 0..*]` (composition) reports

### IngredientAvailability «M»
Attributes:
- `-float requiredGrams`
- `-float availableGrams`
- `-float shortfallGrams`
- `-String status`
Operations:
- `+isConfirmedShortfall() bool`
- `+needsReview() bool`
Relationships:
- `───> RecipeIngredient [0..* to 1]` (association) checks
Note on diagram:
- Status is HAVE, PARTIAL, MISSING or UNVERIFIED. Only confirmed shortfalls are offered for shopping.

### RecipeFilter «M»
Attributes:
- `-String mealType`
- `-int maxPreparationMinutes`
- `-List<String> dietaryPreferences`
- `-List<String> prioritisedFamilyIds`
Operations:
- `+matches(Recipe recipe) bool`
- `+clear() void`

### ShoppingList «M»
Attributes:
- `-String listId`
- `-DateTime lastUpdated`
- `-String status`
Operations:
- `+addOrMerge(ShoppingListEntry entry) void`
- `+removeEntry(String entryId) bool`
- `+getGroupedEntries() Map`
- `+getBoughtEntries() List<ShoppingListEntry>`
- `+complete() void`
Relationships:
- `◆── ShoppingListEntry [1 to 0..*]` (composition) contains

### ShoppingListEntry «M»
Attributes:
- `-String entryId`
- `-String displayName`
- `-float amount`
- `-String unit`
- `-int packCount`
- `-String category`
- `-String entrySource`
- `-bool inBasket`
Operations:
- `+updateAmount(float amount) void`
- `+updatePackCount(int packs) void`
- `+markBought(bool bought) void`
Relationships:
- `───> FoodItem [0..* to 0..1]` (association) requests

### ReplenishmentSuggestion «M»
Attributes:
- `-String suggestionId`
- `-String reason`
- `-float suggestedAmount`
- `-bool accepted`
Operations:
- `+accept() void`
- `+dismiss() void`
Relationships:
- `───> FoodFamily [0..* to 1]` (association) suggests

### CookingSession «M»
Attributes:
- `-String sessionId`
- `-int servings`
- `-int currentStepIndex`
- `-String guidanceMode`
- `-String status`
Operations:
- `+getCurrentStep() RecipeStep`
- `+nextStep() bool`
- `+previousStep() bool`
- `+pause() void`
- `+resume() void`
- `+complete() void`
- `+getUsedIngredients() List<RecipeIngredient>`
Relationships:
- `───> Recipe [0..* to 1]` (association) follows
- `◆── CookingTimer [1 to 0..*]` (composition) owns
- `◇── ARSession [1 to 0..1]` (aggregation) may use
- `◇── HeadsetConnection [0..* to 0..1]` (aggregation) may use  ← V4

### CookingTimer «M»
Attributes:
- `-String timerId`
- `-int durationSeconds`
- `-int remainingSeconds`
- `-String status`
Operations:
- `+start() void`
- `+pause() void`
- `+resume() void`
- `+cancel() void`
- `+hasFinished() bool`
Relationships:
- `───> RecipeStep [0..* to 0..1]` (association) times

### ARSession «M»
Attributes:
- `-String arSessionId`
- `-String deviceType`
- `-String trackingStatus`
- `-String surfaceAnchorId`
- `-String panelPosition`
Operations:
- `+startTracking() bool`
- `+findWorkSurface() bool`
- `+placeGuidance() bool`
- `+updatePanelPosition(String position) void`
- `+pauseTracking() void`
- `+resumeTracking() bool`
Relationships:
- `◆── ARQuantityEstimate [1 to 0..*]` (composition) measures

### HeadsetConnection «M»
Attributes:
- `-String deviceId`
- `-String deviceName`
- `-String status`
- `-bool passthroughAvailable`
- `-DateTime lastSynchronised`
Operations:
- `+connect() bool`
- `+disconnect() void`
- `+reconnect() bool`
- `+isConnected() bool`

### ARQuantityEstimate «M»
Attributes:
- `-String estimateId`
- `-float targetAmount`
- `-float estimatedAmount`
- `-String unit`
- `-float confidence`
- `-int scanCount`
- `-bool userConfirmed`
Operations:
- `+addScan(float measuredVolume) void`
- `+updateEstimate(float amount, float confidence) void`
- `+isTargetReached(float tolerance) bool`
- `+isApproximate(float threshold) bool`
- `+confirm(float amount) void`
Relationships:
- `───> RecipeIngredient [0..* to 1]` (association) targets
Note on diagram:
- Stretch feature. The user confirms the estimate.

### ReelImport «M»
Attributes:
- `-String importId`
- `-String platform`
- `-String importMethod`
- `-String sourceUrl`
- `-String captionText`
- `-String status`
- `-String failureReason`
Operations:
- `+detectPlatform() String`
- `+validateUrl() bool`
- `+getEvidence() List<VideoEvidence>`
- `+markForReview() void`
- `+markConfirmed() void`
- `+markFailed(String reason) void`
Relationships:
- `◆── VideoEvidence [1 to 0..*]` (composition) collects
- `───> Recipe [0..* to 0..1]` (association) produces draft
Note on diagram:
- Accepts Instagram Reel and TikTok links via Share or paste. If the video cannot be read, offer manual recipe entry.

### VideoEvidence «M»
Attributes:
- `-String evidenceType`
- `-String text`
- `-int startSeconds`
- `-int endSeconds`
- `-float confidence`
Operations:
- `+hasTimestamp() bool`

### TranscriptionService «M»
Operations:
- `+fetchAccessibleContent(ReelImport reelImport) bool`
- `+transcribeAudio(ReelImport reelImport) List<VideoEvidence>`
- `+extractCaption(ReelImport reelImport) String`
- `+extractOnScreenText(ReelImport reelImport) List<VideoEvidence>`
Relationships:
- `- - > VideoEvidence` (dependency) produces

### MacroValues «M»
Attributes:
- `-float energyKcal`
- `-float proteinGrams`
- `-float carbohydrateGrams`
- `-float fatGrams`
Operations:
- `+add(MacroValues other) MacroValues`
- `+scale(float factor) MacroValues`

### NutritionProfile «M»
Attributes:
- `-String profileId`
- `-String dataSource`
- `-String preparationState`
- `-float kcalPer100g`
- `-float proteinPer100g`
- `-float carbohydratePer100g`
- `-float fatPer100g`
Operations:
- `+forGrams(float grams) MacroValues`
Relationships:
- `- - > MacroValues` (dependency) scales per 100 g

### MacroEstimate «M»
Attributes:
- `-String status`
- `-List<String> missingInputs`
Operations:
- `+getKnownValues() MacroValues`
- `+isComplete() bool`
- `+requiresReview() bool`
Relationships:
- `◆── MacroValues [1 to 1]` (composition) known values
Note on diagram:
- Missing quantities or nutrition data make the result incomplete, not zero.

### MacroGoal «M»
Attributes:
- `-String goalId`
- `-float dailyEnergyKcal`
- `-float dailyProteinGrams`
- `-float dailyCarbohydrateGrams`
- `-float dailyFatGrams`
Operations:
- `+getTargets() MacroValues`
- `+validate() List<String>`

### MealLogEntry «M»
Attributes:
- `-String entryId`
- `-String mealType`
- `-String description`
- `-DateTime eatenAt`
- `-float portionAmount`
- `-String portionUnit`
- `-String entrySource`
- `-String estimateStatus`
Operations:
- `+getMacroSnapshot() MacroValues`
- `+changeMealType(String mealType) void`
- `+replacePortion(float amount, MacroEstimate estimate) void`
Relationships:
- `◆── MacroValues [1 to 1]` (composition) stores snapshot
- `───> Recipe [0..* to 0..1]` (association) recipe source
- `───> FoodItem [0..* to 0..1]` (association) food source
- `───> CookingSession [0..* to 0..1]` (association) cooked meal source
Note on diagram:
- Log the portion eaten, not the batch cooked. Saving a meal log does not deduct stock again.

### NutritionLog «M»
Attributes:
- `-String logId`
Operations:
- `+addEntry(MealLogEntry entry) void`
- `+updateEntry(MealLogEntry entry) bool`
- `+removeEntry(String entryId) bool`
- `+getEntriesForDate(Date date) List<MealLogEntry>`
- `+getDailySummary(Date date) DailyMacroSummary`
- `+getRangeSummaries(Date from, Date to) List<DailyMacroSummary>`
Relationships:
- `◆── MealLogEntry [1 to 0..*]` (composition) records
- `- - > DailyMacroSummary` (dependency) produces

### DailyMacroSummary «M»
Attributes:
- `-Date summaryDate`
- `-int mealCount`
- `-int incompleteEntryCount`
Operations:
- `+getTotals() MacroValues`
- `+getRemaining(MacroGoal goal) MacroValues`
- `+hasIncompleteEntries() bool`
Relationships:
- `◆── MacroValues [1 to 1]` (composition) totals
- `- - > MacroGoal` (dependency) compares against

### NutritionService «M»
Operations:
- `+forFood(FoodItem item, float grams) MacroEstimate`
- `+forRecipePortion(Recipe recipe, float servingsEaten) MacroEstimate`
- `+forCookedPortion(CookingSession session, float servingsEaten) MacroEstimate`
- `+sumEntries(List<MealLogEntry> entries) DailyMacroSummary`
Relationships:
- `- - > NutritionDatabase` (dependency) looks up nutrition
- `- - > UnitConversionService` (dependency) converts quantities
- `- - > MacroEstimate` (dependency) returns values and gaps

### NutritionDatabase «M»
Attributes:
- `-String sourceName`
Operations:
- `+lookup(FoodItem item) NutritionProfile`
- `+isAvailable() bool`

### LocalRepository «M» (changed in V3)
Attributes:
- `-String databasePath`
- `-DataSource source`  ← V3
Operations:
- `+loadInventory() InventoryStore`
- `+saveInventory(InventoryStore inventory) bool`
- `+loadShoppingList() ShoppingList`
- `+saveShoppingList(ShoppingList list) bool`
- `+loadSavedRecipes() List<Recipe>`
- `+saveRecipe(Recipe recipe) bool`
- `+saveTransaction(InventoryTransaction item) bool`
- `+saveConfirmedImport(ReelImport reelImport, Recipe recipe) bool`
- `+loadNutritionLog(String userId) NutritionLog`
- `+saveNutritionLog(String userId, NutritionLog log) bool`
- `+loadMacroGoal(String userId) MacroGoal`
- `+saveMacroGoal(String userId, MacroGoal goal) bool`
- `+loadReceipts() List<Receipt>`  ← V3
- `+saveReceipt(Receipt receipt) bool`  ← V3
- `+loadUserProfile(String userId) UserProfile`  ← V3
- `+saveUserProfile(UserProfile profile) bool`  ← V3
- `+loadCatalogue() FoodCatalogue`  ← V4
- `+loadStorageLocations() List<StorageLocation>`  ← V4
- `+saveStorageLocation(StorageLocation location) bool`  ← V4
Relationships:
- `───> DataSource [1 to 1]` (association) reads and writes through  ← V3
- `- - > FoodCatalogue` (dependency) loads the food catalogue  ← V4

### FoodCatalogue «M»
Attributes:
- `-String catalogueVersion`
Operations:
- `+findFamily(String familyId) FoodFamily`
- `+findItem(String itemId) FoodItem`
- `+search(String text) List<FoodItem>`
- `+findByAlias(String printedName) List<FoodItem>`
Relationships:
- `◇── FoodFamily [1 to 0..*]` (aggregation) indexes

### UnitConversionService «M»
Operations:
- `+convert(float amount, String from, String to, FoodItem item) float`
- `+unitsToGrams(float units, FoodItem item) float`
- `+gramsToUnits(float grams, FoodItem item) float`
- `+canConvertToGrams(String unit, FoodItem item) bool`

### OCRService «M» (V3: renamed from ReceiptOCRService)
Attributes:
- `-String engineName`  ← V3
Operations:
- `+readText(String imagePath) String`
- `+imageQuality(String imagePath) float`
- `+isReadable(float quality) bool`
Note on diagram:
- Mock engine for now. Receipt and nutrition label scanning both use it.

### ReceiptParser «M»
Operations:
- `+parse(String rawText) Receipt`
- `+extractLines(String rawText) List<ReceiptLine>`
- `+extractPurchaseDate(String rawText) Date`
- `+removeNonFoodLines(List<ReceiptLine> lines) List<ReceiptLine>`
Relationships:
- `- - > Receipt` (dependency) creates

### FoodMatchingService «M»
Operations:
- `+matchLine(ReceiptLine line) FoodItem`
- `+findIngredientCandidates(String ingredientText) List<FoodItem>`
- `+normaliseName(String printedName) String`
- `+learnCorrection(String printedName, String itemId) void`
Relationships:
- `- - > FoodCatalogue` (dependency) searches

### ExpiryEstimationService «M»
Operations:
- `+estimateBestBefore(FoodItem item, StorageLocation place, Date bought) Date`
- `+adjustForOpened(Date date, String foodType) Date`  ← V4
- `+adjustForFreezing(Date date) Date`

### NotificationService «M»
Operations:
- `+sendPhoneAlert(ExpiryAlert alert) bool`
- `+sendSmartwatchAlert(ExpiryAlert alert) bool`
- `+sendTimerAlert(CookingTimer timer) void`
- `+recordFailure(String alertId) void`
Relationships:
- `- - > UserProfile` (dependency) checks settings

### RecipeDatabase «M»
Attributes:
- `-String sourceName`
Operations:
- `+getRecipe(String recipeId) Recipe`
- `+getAllRecipes() List<Recipe>`
- `+isAvailable() bool`

### RecipeRankingService «M»
Operations:
- `+rank(InventoryStore inventory, RecipeFilter filter) List<RecipeMatch>`
- `+matchRecipe(Recipe recipe, InventoryStore inventory, int servings) RecipeMatch`
- `+scoreAvailability(Recipe recipe) float`
- `+scoreExpiryPriority(Recipe recipe) float`
- `+maxServings(Recipe recipe) int`
- `+findSubstitutes(RecipeIngredient ingredient) List<FoodItem>`
Relationships:
- `- - > InventoryStore` (dependency) checks stock
- `- - > UnitConversionService` (dependency) compares amounts
- `- - > RecipeMatch` (dependency) creates

### AIRecipeService «M»
Operations:
- `+generateRecipe(List<FoodFamily> families, List<CookwareItem> cookware, RecipeFilter filter) Recipe`  ← V4
- `+extractRecipeDraft(List<VideoEvidence> evidence, String caption) Recipe`
- `+validateRecipe(Recipe recipe) List<String>`
- `+isAvailable() bool`
Relationships:
- `- - > Recipe` (dependency) structures ingredients and steps

### ARTrackingService «M»
Operations:
- `+startSession(String deviceType) ARSession`
- `+detectWorkSurface() String`
- `+anchorContent(String anchorId) bool`
- `+recoverTracking() bool`

### ARQuantityService «M»
Operations:
- `+estimateVolume(List<String> frames) float`
- `+toAmount(float volume, FoodItem item, String unit) float`
- `+combineScans(List<float> estimates) float`
- `+confidence(List<String> frames) float`
- `+canMeasure(FoodItem item) bool`
Relationships:
- `- - > ARQuantityEstimate` (dependency) creates

### HeadsetSyncService «M»
Operations:
- `+connect(String deviceId) HeadsetConnection`
- `+sendSession(CookingSession session) bool`
- `+sendStep(RecipeStep step) bool`
- `+receiveCommand() String`
- `+resync() bool`
Relationships:
- `◇── HeadsetConnection [1 to 0..*]` (aggregation) manages
- `- - > CookingSession` (dependency) transfers state

### NutritionLabelParser «M» (new in V3)
Operations:
- `+parse(String rawText) NutritionProfile`
- `+extractServingGrams(String rawText) float`
- `+findMissingValues(NutritionProfile profile) List<String>`
Relationships:
- `- - > NutritionProfile` (dependency) creates  ← V3

### DataSource «M» «interface» (new in V3)
Operations:
- `+get(String collection, String id) Object`
- `+list(String collection) List<Object>`
- `+save(String collection, Object record) bool`
- `+remove(String collection, String id) bool`
Relationships:
- `<|- - HardcodedDataSource` (realization)  ← V3
- `<|- - LocalStorageDataSource` (realization)  ← V4
Note on diagram:
- Hardcoded seed data for now. LocalStorageDataSource keeps data between visits. A database source replaces either later without changing LocalRepository.  ← V4

### HardcodedDataSource «M» (new in V3)
Attributes:
- `-Map seedData`
Operations:
- `+loadSeeds() void`

### LocalStorageDataSource «M» (new in V4)
Attributes:
- `-String storageKey`
Operations:
- `+loadSeedsIfEmpty() void`
- `+clear() void`
Note on diagram:
- Saves every collection in the browser's local storage under storageKey. The first visit starts from the seed data; clear() is Reset demo.

## Views «V»

### ReelImportView «V»
Operations:
- `+showLinkInput() void`
- `+showShareConfirmation(ReelImport reelImport) void`
- `+showProgress(String stage) void`
- `+showRecipeEditor(Recipe draft) void`
- `+showMissingQuantityPrompt(List<RecipeIngredient> items) void`
- `+showHaveAndNeed(RecipeMatch match) void`
- `+showImportFailure(String reason) void`
- `+showManualEntryOption() void`
- `+showCookOptions(Recipe recipe) void`
Relationships:
- `───> ReelImportController` (association) imports and reviews
- `───> ShoppingListController` (association) adds confirmed shortfalls
- `───> CookingController` (association) cooks reviewed recipe
- `───> ARController` (association) opens AR for cooking session

### MacroDashboardView «V»
Operations:
- `+showDailySummary(DailyMacroSummary summary) void`
- `+showGoalProgress(MacroValues consumed, MacroValues targets) void`
- `+showWeeklyTrend(List<DailyMacroSummary> days) void`
- `+showIncompleteTotalsNotice() void`
Relationships:
- `───> MacroController` (association) loads totals and trends

### MealLogView «V»
Operations:
- `+showFoodSearch(List<FoodItem> results) void`
- `+showPortionPicker(String unit) void`
- `+showMacroPreview(MacroEstimate estimate) void`
- `+showEntryEditor(MealLogEntry entry) void`
- `+showMissingNutritionPrompt(List<String> missingInputs) void`
Relationships:
- `───> MacroController` (association) logs edits and deletes

### MacroGoalView «V»
Operations:
- `+showGoalForm(MacroGoal goal) void`
- `+showValidationErrors(List<String> errors) void`
Relationships:
- `───> MacroController` (association) sets daily goals

### HomeView «V»
Operations:
- `+showNavigation() void`
- `+showExpiringItems(List<FoodBatch> batches) void`
- `+showActiveListIndicator(int count) void`
- `+showMacroSummary(DailyMacroSummary summary) void`
- `+showImportShortcut() void`
Relationships:
- `───> HomeController` (association) loads the home summary  ← V4
Note on diagram:
- V4: the links to ExpiryController, ReelImportController and MacroController moved to HomeController.

### KitchenView «V»
Attributes:
- `-String selectedLocationId`
- `-List<String> pickedFamilyIds`
Operations:
- `+showKitchen(List<FoodBatch> batches) void`
- `+showFoodCard(FoodFamily family) void`
- `+showCookBar(List<FoodFamily> picks) void`
- `+showHistory(List<InventoryTransaction> items) void`
Relationships:
- `───> InventoryController` (association) manages kitchen stock, eats and bins food
Note on diagram:
- V4: the link to MacroController is removed. The plate calls InventoryController.eatPortion; MacroController logs the portion when it hears that food was eaten.

### FoodFormView «V» (V4: renamed from InventoryView)
Operations:
- `+showItems(List<FoodBatch> batches) void`
- `+showAddItemForm() void`
- `+showEditForm(FoodBatch batch) void`
- `+showValidationErrors(List<String> errors) void`
- `+confirmRemoval(FoodBatch batch) void`
Relationships:
- `───> InventoryController` (association) edits stock

### ScanView «V» (new in V3)
Operations:
- `+showCameraPreview() void`
- `+showCameraPermissionMessage() void`
- `+showRetakeMessage() void`
Relationships:
- `<|── ReceiptScanView` (inheritance)  ← V3
- `<|── LabelScanView` (inheritance)  ← V3

### ReceiptScanView «V» (changed in V3)
Operations:
- `+showNoFoodFoundMessage() void`
Relationships:
- `───> ReceiptController` (association) captures receipt

### ReceiptReviewView «V»
Operations:
- `+showReceipt(Receipt receipt) void`
- `+highlightLowConfidenceLines(List<ReceiptLine> lines) void`
- `+showLineEditor(ReceiptLine line) void`
- `+showBestBeforeProposal(FoodBatch batch) void`
- `+addMissedItem() void`
Relationships:
- `───> ReceiptController` (association) reviews and confirms

### ReceiptHistoryView «V» (new in V4)
Operations:
- `+showReceipts(List<Receipt> receipts) void`
- `+showEmptyMessage() void`
Relationships:
- `───> ReceiptController` (association) opens a past receipt  ← V4

### ExpiryAlertView «V»
Operations:
- `+showAffectedItems(List<FoodBatch> batches) void`
- `+showItemActions(FoodBatch batch) void`
- `+showFindRecipeAction() void`
Relationships:
- `───> ExpiryController` (association) applies item action

### RecipeSuggestionView «V»
Operations:
- `+showMatches(List<RecipeMatch> matches) void`
- `+showFilters(RecipeFilter filter) void`
- `+showClosestMatches(List<RecipeMatch> matches) void`
- `+showAIUnavailableMessage() void`
Relationships:
- `───> RecipeController` (association) filters and selects

### RecipeDetailView «V»
Attributes:
- `-int selectedServings`
Operations:
- `+showRecipe(Recipe recipe) void`
- `+showAvailability(RecipeMatch match) void`
- `+showScaledIngredients(List<RecipeIngredient> items) void`
- `+showCookwareStatus(List<CookwareItem> cookware) void`
- `+showMissingActions() void`
- `+showMacrosPerServing(MacroEstimate estimate) void`
Relationships:
- `───> RecipeController` (association) scales and saves
- `───> ShoppingListController` (association) adds shortfalls
- `───> CookingController` (association) starts cooking
- `───> ARController` (association) opens AR guidance
- `───> MacroController` (association) previews macros

### CookingView «V»
Operations:
- `+showStep(RecipeStep step) void`
- `+showProgress(int current, int total) void`
- `+showStepIngredients(List<RecipeIngredient> items) void`
- `+showTimer(CookingTimer timer) void`
- `+showSourceReference(String url, int timestampSeconds) void`
- `+showCompletion() void`
- `+showLogMealPrompt(CookingSession session) void`
Relationships:
- `───> CookingController` (association) navigates steps and timers
- `───> MacroController` (association) logs confirmed portion eaten

### CookModeView «V» (new in V4)
Operations:
- `+showModes(List<String> modeIds) void`
- `+showModeUnavailable(String modeId) void`
Relationships:
- `───> CookingController` (association) starts phone cooking  ← V4
- `───> ARController` (association) starts AR cooking  ← V4
Note on diagram:
- The How to cook screen. Modes come from the cooking modes that can run on this phone.

### ARCookingView «V»
Operations:
- `+showCameraBackground() void`
- `+anchorStepPanel(RecipeStep step) void`
- `+showIngredientTargets(List<RecipeIngredient> items) void`
- `+showTimerOverlay(CookingTimer timer) void`
- `+showTrackingLostMessage() void`
Relationships:
- `───> ARController` (association) controls AR guidance

### ARMeasureView «V»
Operations:
- `+showTarget(float amount, String unit) void`
- `+showRunningEstimate(ARQuantityEstimate estimate) void`
- `+showTargetReached() void`
- `+showApproximateWarning() void`
- `+showManualFallback() void`
Relationships:
- `───> ARController` (association) confirms measured amount

### HeadsetPanelView «V»
Attributes:
- `-String panelPosition`
Operations:
- `+showStep(RecipeStep step) void`
- `+showIngredients(List<RecipeIngredient> items) void`
- `+showTimer(CookingTimer timer) void`
- `+movePanel(String position) void`
- `+resizePanel(float scale) void`
Relationships:
- `───> ARController` (association) sends headset commands

### ShoppingListView «V»
Operations:
- `+showList(ShoppingList list) void`
- `+showGroupedEntries(Map groups) void`
- `+showSuggestions(List<ReplenishmentSuggestion> items) void`
- `+showBasketProgress(int bought, int total) void`
- `+showEmptyMessage() void`
Relationships:
- `───> ShoppingListController` (association) manages list

### LabelScanView «V» (new in V3)
Operations:
- `+showNoNutritionFoundMessage() void`
Relationships:
- `───> LabelScanController` (association) captures label  ← V3

### LabelReviewView «V» (new in V3)
Operations:
- `+showValues(NutritionProfile profile) void`
- `+highlightMissingValues(List<String> fields) void`
- `+showServingSize(float grams) void`
Relationships:
- `───> LabelScanController` (association) reviews and confirms  ← V3

### CookwareView «V» (new in V3)
Operations:
- `+showCookware(List<CookwareItem> items) void`
- `+showAddCustomItem() void`
Relationships:
- `───> InventoryController` (association) ticks owned cookware  ← V3

### SettingsView «V» (new in V3)
Operations:
- `+showSettings(UserProfile profile) void`
- `+showAlertDaysPicker(int days) void`
- `+showPairingStatus(String deviceType, bool paired) void`
- `+confirmReset() void`
Relationships:
- `───> SettingsController` (association) changes settings  ← V3

### IntroView «V» (new in V4)
Attributes:
- `-String currentStep`
Operations:
- `+showStep(String step) void`
- `+showFoundItems(List<FoodBatch> batches) void`
- `+showCookwarePicker(List<CookwareItem> items) void`
- `+showMacroAims(MacroGoal goal) void`
- `+showStarterRecipes(List<Recipe> recipes) void`
- `+showSummary(int foodCount, int recipeCount) void`
Relationships:
- `───> IntroController` (association) sets up the app  ← V4
Note on diagram:
- First-run setup in five steps: welcome, your kitchen, your macros, your recipes, all set.

## Controllers «C»

### ReelImportController «C»
Operations:
- `+startShareImport(String sharedUrl) ReelImport`
- `+startLinkImport(String sourceUrl) ReelImport`
- `+processVideo(ReelImport reelImport) Recipe`
- `+editDraft(Recipe draft) void`
- `+confirmRecipe(ReelImport reelImport, Recipe draft) bool`
- `+checkAvailability(Recipe recipe, int servings) RecipeMatch`
- `+retryImport(String importId) void`
Relationships:
- `───> ReelImport` (association) manages import
- `- - > TranscriptionService` (dependency) reads accessible video
- `- - > AIRecipeService` (dependency) extracts draft
- `- - > FoodMatchingService` (dependency) finds ingredient candidates
- `- - > InventoryController` (dependency) loads current stock
- `- - > RecipeRankingService` (dependency) checks selected servings
- `- - > LocalRepository` (dependency) saves confirmed recipe

### MacroController «C»
Operations:
- `+loadDay(Date date) DailyMacroSummary`
- `+loadTrend(Date from, Date to) List<DailyMacroSummary>`
- `+loadGoal() MacroGoal`
- `+setGoal(MacroGoal goal) bool`
- `+previewRecipePortion(Recipe recipe, float servingsEaten) MacroEstimate`
- `+logRecipePortion(Recipe recipe, float servingsEaten, String mealType) MealLogEntry`
- `+logCookedPortion(CookingSession session, float servingsEaten, String mealType) MealLogEntry`
- `+logFood(String itemId, float grams, String mealType) MealLogEntry`
- `+logManualEntry(MacroValues values, String description, String mealType) MealLogEntry`
- `+editEntry(MealLogEntry entry) bool`
- `+deleteEntry(String entryId) bool`
Relationships:
- `───> NutritionLog` (association) manages meal entries
- `- - > NutritionService` (dependency) calculates portion macros
- `- - > FoodCatalogue` (dependency) finds foods
- `- - > LocalRepository` (dependency) loads and saves per user

### InventoryController «C» (changed in V3 and V4)
Operations:
- `+loadInventory() InventoryStore`
- `+addItem(String itemId, float amount, Date bestBefore, String locationId, bool opened) bool`  ← V4
- `+editBatch(FoodBatch batch) bool`
- `+removeBatch(String batchId) bool`
- `+markUsedUp(String batchId) bool`
- `+eatPortion(String batchId) bool`  ← V4
- `+consumeForRecipe(CookingSession session) bool`
- `+undo(String transactionId) bool`
- `+setCookwareOwned(String cookwareId, bool owned) void`  ← V3
- `+addCustomCookware(String name) CookwareItem`  ← V3
Relationships:
- `───> InventoryStore` (association) manages
- `- - > LocalRepository` (dependency) loads and saves
- `- - > UnitConversionService` (dependency) validates amounts
- `- - > FoodCatalogue` (dependency) finds items
- `- - > NutritionService` (dependency) shows macros on the food card  ← V4
- `- - > ExpiryEstimationService` (dependency) shortens dates when food is opened  ← V4

### ReceiptController «C»
Operations:
- `+captureReceipt(String imagePath) Receipt`
- `+editLine(ReceiptLine line) void`
- `+removeLine(String lineId) void`
- `+addMissedLine(ReceiptLine line) void`
- `+proposeBestBefore(Receipt receipt) void`
- `+confirmReceipt(Receipt receipt) int`
- `+loadReceipts() List<Receipt>`  ← V4
- `+openReceipt(String receiptId) Receipt`  ← V4
Relationships:
- `───> Receipt` (association) reviews
- `- - > OCRService` (dependency) reads image  ← V3
- `- - > ReceiptParser` (dependency) parses text
- `- - > FoodMatchingService` (dependency) matches lines
- `- - > ExpiryEstimationService` (dependency) proposes dates
- `- - > InventoryController` (dependency) imports confirmed lines
- `- - > LocalRepository` (dependency) loads past receipts  ← V4

### ExpiryController «C»
Operations:
- `+checkInventory(Date today) List<ExpiryAlert>`
- `+openAlert(String alertId) List<FoodBatch>`
- `+keepItem(String batchId) void`
- `+markUsed(String batchId) void`
- `+discardAndReplenish(String batchId) void`
- `+findRecipe(List<String> batchIds) void`
Relationships:
- `- - > InventoryStore` (dependency) checks dates
- `- - > ExpiryAlert` (dependency) creates
- `- - > NotificationService` (dependency) sends alerts
- `- - > InventoryController` (dependency) applies actions
- `- - > ShoppingListController` (dependency) replenishes discarded food
- `- - > RecipeController` (dependency) prioritises expiring food
Note on diagram:
- The default alert period is 3 days and can be changed.

### RecipeController «C»
Operations:
- `+suggestRecipes(RecipeFilter filter) List<RecipeMatch>`
- `+generateAIRecipe(List<String> familyIds) Recipe`
- `+selectRecipe(String recipeId) Recipe`
- `+changeServings(int servings) RecipeMatch`
- `+swapIngredient(String ingredientId, String itemId) void`
- `+saveRecipe(String recipeId) void`
Relationships:
- `- - > RecipeRankingService` (dependency) ranks recipes
- `- - > RecipeDatabase` (dependency) fetches recipes
- `- - > AIRecipeService` (dependency) generates recipes
- `- - > LocalRepository` (dependency) saves recipes

### ShoppingListController «C»
Operations:
- `+loadList() ShoppingList`
- `+addMissingIngredients(RecipeMatch match) int`
- `+addManualEntry(ShoppingListEntry entry) void`
- `+editEntry(ShoppingListEntry entry) void`
- `+generateSuggestions() List<ReplenishmentSuggestion>`
- `+respondToSuggestion(String id, bool accepted) void`
- `+markBought(String entryId, bool bought) void`
- `+offerInventoryUpdate() void`
Relationships:
- `───> ShoppingList` (association) manages
- `- - > InventoryStore` (dependency) checks stock
- `- - > ReplenishmentSuggestion` (dependency) creates
- `- - > LocalRepository` (dependency) loads and saves
- `- - > InventoryController` (dependency) adds bought items

### CookingController «C»
Operations:
- `+startPhoneCooking(Recipe recipe, int servings) CookingSession`
- `+nextStep() bool`
- `+previousStep() bool`
- `+startStepTimer() CookingTimer`
- `+completeSession(bool updateInventory) void`
- `+listModes() List<String>`  ← V4
Relationships:
- `───> CookingSession` (association) manages
- `- - > InventoryController` (dependency) deducts used ingredients
- `- - > NotificationService` (dependency) sends timer alerts

### ARController «C»
Operations:
- `+startARGuidance(CookingSession session) ARSession`
- `+sendToHeadset(CookingSession session) bool`
- `+handleCommand(String command) void`
- `+recoverTracking() bool`
- `+startMeasurement(RecipeIngredient ingredient) ARQuantityEstimate`
- `+confirmMeasurement(float amount) void`
- `+fallbackToPhoneView() void`
Relationships:
- `───> ARSession` (association) manages
- `- - > CookingController` (dependency) shares current step
- `- - > ARTrackingService` (dependency) tracks surface
- `- - > ARQuantityService` (dependency) measures amounts
- `- - > HeadsetSyncService` (dependency) syncs headset
Note on diagram:
- Falls back to the phone step view if AR fails.

### LabelScanController «C» (new in V3)
Operations:
- `+captureLabel(String imagePath) NutritionProfile`
- `+editValues(NutritionProfile profile) void`
- `+confirmForItem(String itemId, NutritionProfile profile) bool`
- `+logScannedFood(NutritionProfile profile, float grams, String mealType) MealLogEntry`
Relationships:
- `- - > OCRService` (dependency) reads image  ← V3
- `- - > NutritionLabelParser` (dependency) parses text  ← V3
- `- - > FoodCatalogue` (dependency) attaches profile to food  ← V3
- `- - > MacroController` (dependency) logs scanned food  ← V3

### SettingsController «C» (new in V3)
Operations:
- `+loadProfile() UserProfile`
- `+setExpiryAlertDays(int days) void`
- `+setNotifications(bool enabled) void`
- `+updatePreference(String key, bool value) void`
- `+pairSmartwatch(String deviceId) bool`
- `+pairHeadset(String deviceId) bool`
- `+resetData() void`
Relationships:
- `───> UserProfile` (association) manages  ← V3
- `- - > LocalRepository` (dependency) loads and saves  ← V3
- `- - > HeadsetSyncService` (dependency) pairs headset  ← V3

### HomeController «C» (new in V4)
Operations:
- `+loadHome() void`
- `+refreshSummary() void`
Relationships:
- `- - > ExpiryController` (dependency) gets food to use soon  ← V4
- `- - > ShoppingListController` (dependency) counts the active list  ← V4
- `- - > MacroController` (dependency) gets today's macros  ← V4
- `- - > ReelImportController` (dependency) offers video import  ← V4
- `- - > LocalRepository` (dependency) reads preferences  ← V4

### IntroController «C» (new in V4)
Operations:
- `+start() void`
- `+scanPlace(String placeId) List<FoodBatch>`
- `+addFood(String itemId, String placeId) FoodBatch`
- `+setCookwareOwned(String cookwareId, bool owned) void`
- `+setGoal(MacroGoal goal) void`
- `+saveStarterRecipe(String recipeId) void`
- `+importRecipeLink(String sourceUrl) Recipe`
- `+finish() void`
- `+skip() void`
Relationships:
- `- - > InventoryController` (dependency) adds the food and cookware found  ← V4
- `- - > MacroController` (dependency) sets daily goals  ← V4
- `- - > RecipeController` (dependency) saves starter recipes  ← V4
- `- - > ReelImportController` (dependency) imports recipe videos  ← V4
- `- - > LocalRepository` (dependency) marks setup as done  ← V4
Note on diagram:
- scanPlace is a MOCK, as in the prototype: it returns canned finds per place, and unsure finds ask the user to check them. skip() marks setup done and keeps the demo data.
