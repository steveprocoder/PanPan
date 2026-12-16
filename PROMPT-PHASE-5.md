PHASE 5: RECIPES AND COOKING WITH THE PHONE

Start in plan mode. Show me your plan before writing any files.
Build the whole phase in one go: no stop in the middle. Work through the tasks in order, commit after each one, and report once at the end.

BEFORE YOU START
- Phase 4 is done: `feature/phase-4-shopping` has every task committed (last commit "Let Home's tests reach the expiry session through its public API", 16 Dec). If `git status` isn't clean, or if anything from my Phase 4 Live Server checks is still open, stop and tell me.
- Work on the branch feature/phase-5-recipes. Create it from the tip of feature/phase-4-shopping. Commit in small steps as CLAUDE.md rule 17 says, starting with this file as PROMPT-PHASE-5.md. Don't push.
- Use the --text-* token names, not --type-*.
- Known data-layer issues, outside this phase (rule 12): `SOURCES` sits inside LocalRepository.js, and core/app.js calls `repository.source.loadSeeds?.()` on every start. Leave both alone.

WHAT THIS PHASE ASSUMES FROM PHASES 0 TO 4 (check each one in the code before you plan; if one isn't true, stop and tell me)
- Recipes and cooking (Phase 0): every class is a stub. `core/source-contract.js` describes isAvailable, listRecipes and getRecipe as synchronous. The phone mode's route is `cook-phone`, its fallback null; ar and headset fall back to phone. The schemas have Recipe.cookwareIds, RecipeIngredient.familyId and itemId, RecipeStep.ingredientIds, CookingSession.recipeId and CookingTimer.sessionId and stepId. No seed files, and both index.js files have empty routes and collections.
- Inventory (Phase 2): InventoryController.consumeForRecipe is the only stub left. Its private #useUp logs one InventoryTransaction per batch with `before`, and emits `inventory:ran-out` when a family's last batch goes. The transaction types are bin, plate, used, add and edit, and only 'plate' emits `inventory:food-eaten`. InventoryStore.getAvailableGrams leaves out expired food, `store.cookware` holds the CookwareItems, and InventoryStore.consume(itemId, amount) takes soonest first, expired batches included. features/inventory/index.js exports cookPicks, FoodTile, setPicked, foodCardData, placeText, foodName, amtText, fmtAmt and OFF_DAYS (2). KitchenView's pick bar logs console.info('Not built yet: cook').
- Shopping (Phase 4): ShoppingListController is built except addMissingIngredients. The entry schema already allows entrySource 'recipe'. ShoppingList.addOrMerge keeps the larger packCount, enter({ make }) turns the draft into the active list, and the listener ends the active list on `ocr:receipt-confirmed` and adds run-out food on `inventory:ran-out`.
- Expiry (Phase 4): ExpiryController.findRecipe adds the food to cookPicks and opens `cook` when router.has('cook'), otherwise it logs console.info.
- Notifications (Phase 4): NotificationService is async and built except sendTimerAlert. The notifier contract already allows kind 'timer'. MockNotifier emits `notification:shown` and the banner draws it.
- Home (Phases 1 and 4): HomeView opens a button's route when router.has() it, so "What Do I Cook?" works as soon as `cook` exists.
- Core: router.go(name, params, { replace, below }), router.has, keepBelow, resume(), and `?start=<route>` with the other query parameters passed to the screen.
- LocalRepository: loadSavedRecipes and saveRecipe are stubs. loadReceipts and saveReceipt are the pattern for a model with child rows.

READ FIRST, IN THIS ORDER
1. CLAUDE.md (it imports design-system/CLAUDE.md)
2. ARCHITECTURE.md, sections 2 to 5 and 9, including "Nutrition data" (the seam pattern to copy for the recipe database) and "Notifications"
3. The rules at the top of design-system/panpan.css and design-system/screens.css
4. design-system/components/CATALOGUE.md (RecipeCard, StepTimer, EmojiTile, PrimaryButton, PickBar, Emoji)
5. CLASS-MAP.md and SCREEN-MAP.md (rows 2, 8, 11, 14, 15, 16, 18, 21 and 22)
6. The READMEs of recipes, its three sources, cooking, modes/phone, inventory, shopping, expiry, home, macros and shared/notifications
7. In _reference/class-diagram/class-diagram.md, these entries:
   - Recipe, RecipeIngredient, RecipeStep, RecipeMatch, IngredientAvailability (and its note), RecipeFilter, RecipeDatabase, RecipeRankingService, AIRecipeService
   - RecipeSuggestionView, RecipeDetailView, RecipeController
   - CookingSession, CookingTimer, CookingView, CookModeView (and its note), CookingController
   - InventoryController (consumeForRecipe), InventoryStore, FoodFamily, FoodItem, CookwareItem, UnitConversionService
   - ShoppingListController (addMissingIngredients), ShoppingListEntry, NotificationService (sendTimerAlert), ExpiryController (its link to RecipeController)
   - LocalRepository (loadSavedRecipes, saveRecipe), MealLogEntry (its note: a meal log never deducts stock again)
8. What Phases 2 to 4 built: InventoryController (#useUp, #save, undo), InventoryStore, cook-picks.js, food-changes.js, food-text.js, KitchenView's pick bar, ShoppingListController and services/current-list.js, ExpiryController.findRecipe and services/expiry-session.js (the shared session module pattern), NotificationService, MockNotifier, the banner, features/macros/services/ (NutritionDatabase, nutrition-config.js, nutrition-source-contract.js, SampleNutritionSource) and LocalRepository's receipts methods
Then read the parts of _reference/prototype/ you port:
- prototype-logic.js:
  - RECIPE_INFO, lines 14 to 25 (time, serves, kit, steps), and RECIPE_TAGS, MEALS and DIETS, lines 26 to 33 (read only: see decision 6)
  - OFF and OFF_STYLE, lines 62 and 63
  - halves, fmtAmt, needAmt and takeG, lines 158 to 180
  - famsOf, lines 187 to 195
  - RECIPE_DATA and RECIPES, lines 231 to 243; poolFor and poolG, lines 253 and 254
  - stepSecs and mmss, lines 367 to 369; the MOCKS row "Timer alerts with the app closed", line 380
  - recipeOf, hasRecipe, openRecipe and toggleSave, lines 461 to 470
  - boughtNow and scanMissing, lines 512 to 521 (see decision 13)
  - spend and undo, lines 550 to 566
  - addMissingToList, lines 595 to 607; cookRecipe, lines 608 to 620
  - cook (the ranking), lines 800 to 810
  - the timers, lines 1016 to 1035
  - the recipe page, How to cook and Cook with phone render values, lines 1194 to 1271 (rp, ch, cs)
  - What Do I Cook?, Saved and Recipe ideas render values, lines 1356 to 1395 (c, sv, r)
- PanPan Prototype.dc.html: What Do I Cook? (line 384), Recipe ideas (493), Recipe (614), How to cook (659), Cook with phone (676, the "Enjoy!" block at 686), Saved recipes (735)

GOAL
- Half 1 of the "What Do I Cook" design: recipes ranked against the whole kitchen, with picks and food going off first. This is the fix for Sprint 2's failed T2.3 (recipes came in a fixed order, from picks only, with no missing ingredients shown), so ranking must be plain logic you can test.
- The recipe database behind a seam (sample data now, a real recipe source later), saved recipes, What Do I Cook?, Recipe ideas with the time filter, the Recipe page (servings, what you have and where, cookware, Add missing, Scan receipt, save), How to cook, and Cook with phone (steps, the ingredients each step uses, timers with mock alerts, Done).
- Done takes what the recipe used out of the kitchen through InventoryController.consumeForRecipe, each change in the history with its Undo.
- At the end the prototype's cook loop works end to end on hardcoded data: pick food (or tap "Cook with it" on Use soon), see ranked ideas, open one, scale it, put what's missing on the list, cook it step by step with timers, and see the kitchen go down. Half 2 ("Make something up", AIRecipeService) stays for Phase 7.

DECISIONS ALREADY MADE (follow them; don't ask again)
1. The recipe database seam, the same pattern as nutrition (Phase 2), inside features/recipes/sources/database/:
   - `services/recipe-source-contract.js` (helper): a source has `sourceName`, `async getAllRecipes()`, `async getRecipe(recipeId)` and `async isAvailable()`, returning plain schema-shaped rows: a recipe row with `ingredients` and `steps` arrays of row objects. `check(source)` throws if one is missing.
   - `services/recipe-config.js` (helper): `RECIPE_SOURCE = 'sample'`. RecipeDatabase.js keeps a `SOURCES` map, as NutritionDatabase does. A real source (a recipe API, or Supabase later) is one new file, one line in SOURCES and one change to the switch.
   - `services/SampleRecipeSource.js` (helper, sample data, not a MOCK) reads `data/recipes-sample.js`. `?recipes=offline` makes isAvailable() return false, so the UC3 exception can be tried.
   - RecipeDatabase (every operation, async): sourceName from the source, getAllRecipes and getRecipe build Recipe models with their RecipeIngredients and RecipeSteps attached (as a Receipt has its lines), isAvailable asks the source.
2. The sample data, ported from RECIPE_DATA and RECIPE_INFO (all nine recipes, in the prototype's order, wording unchanged):
   - Ids are readable: `rec-chicken-tomato-pasta`, its ingredients `rec-chicken-tomato-pasta-i1` and on, its steps `rec-chicken-tomato-pasta-s1` and on. sourceType 'database', no sourceUrl or creatorName, saved false.
   - baseServings from serves. The prototype has one time per recipe: cookingMinutes is the sum of the step timers in minutes (never above the total) and preparationMinutes is the rest, so the two always add up to the prototype's time. Shown as one total ("30 min").
   - Each ingredient: familyId and itemId from [family, item], displayText is foodName() of the item, sourceQuantity and baseGrams are the grams, sourceUnit 'g', quantityKnown and gramsKnown true, optional false.
   - Each step: stepNumber from 1, instruction from the steps list, timerSeconds from stepSecs(instruction) (0 when there is none), ingredientIds are the ingredients whose family name or item name appears in the instruction (the prototype's `use` rule, lowercased). No imagePath or videoTimestampSeconds.
   - cookwareIds from kit, by name: 'frying pan' is `cw-frying-pan`. Every kit name already has a cookware seed row; if one doesn't, stop and tell me.
   - Test that every timerSeconds equals stepSecs(instruction), every ingredientIds list follows the rule, and every family, item and cookware id exists in the seeds.
3. Recipe sources (the master's contract). The source contract becomes async: isAvailable(), listRecipes(filter) and getRecipe(id) return promises. Update the typedef in core/source-contract.js and _template/source.js; check() doesn't change.
   - `database`: isAvailable, listRecipes (the database recipes that filter.matches) and getRecipe, through RecipeDatabase.
   - `ai-generated` and `reel-import` (Phase 7): only `isAvailable` resolves false, `listRecipes` resolves [] and `getRecipe` resolves null, with a "Phase 7" comment. Nothing else in those folders.
4. Saved recipes.
   - A saved recipe is a full copy in the `recipes`, `recipeIngredients` and `recipeSteps` collections, so it still opens and ranks when the database can't be reached (UC3).
   - LocalRepository.saveRecipe(recipe) saves the recipe with its ingredients and steps and removes rows taken off it, as saveReceipt does. loadSavedRecipes() returns the recipes with saved true, with their ingredients and steps.
   - Seeds: the prototype starts with Chicken tomato pasta and Banana pancakes saved. Write their rows out in full in features/recipes/core/data/ (recipes, recipeIngredients and recipeSteps seed files), registered in the recipes index.js. A test checks that each seeded copy equals the database's recipe, apart from `saved`.
   - RecipeController.saveRecipe(recipeId) is the heart: it toggles Recipe.setSaved and saves through LocalRepository, as toggleSave does. Unsaving keeps the row with saved false. Emit `recipes:saved` { recipeId, saved }. List "an unsave operation" as a V5 candidate.
   - Saved shows the newest saved first, as the prototype does, if the data gives an order without a new field. Otherwise use the order loadSavedRecipes returns and report the difference.
   - Where a recipe is both saved and in the database, the saved copy is the one used.
5. Ranking (RecipeRankingService, all six operations, plain logic, no data access).
   - It needs the recipes and the owned cookware, and V4 gives rank() neither. RecipeController hands them over in the constructor: `new RecipeRankingService({ recipes, units })`. The cookware comes from inventory.cookware. scoreAvailability, scoreExpiryPriority and maxServings take only the recipe on V4, so they score against the inventory, servings and filter that the last rank() or matchRecipe() call was given, and throw a clear error before either has been called. Say how in your plan, and list both as V5 candidates.
   - What an ingredient draws on (poolFor): the usable (not expired) batches of its own item, soonest first. If there are none, the family's other usable batches, soonest first, as a stand-in. Never meal prep.
   - IngredientAvailability per ingredient at the requested servings: requiredGrams from getScaledGrams, availableGrams from the pool, shortfallGrams the rest. status HAVE when available ≥ 98% of required, PARTIAL when some but less, MISSING when none, UNVERIFIED when gramsKnown is false (none in the sample, Phase 7 drafts). isConfirmedShortfall is PARTIAL or MISSING; needsReview is UNVERIFIED.
   - scoreAvailability(recipe): the share (0 to 1) of the recipe's ingredients that are HAVE. This is S2.6's "proportion of ingredients available".
   - scoreExpiryPriority(recipe): 10 for each ingredient whose family is in filter.prioritisedFamilyIds (the picks), plus 2 for each whose pool has a batch within OFF_DAYS. These are the prototype's weights.
   - cookwareScore: −15 for each needed cookware item you don't own, 0 when you own them all.
   - overallScore = scoreExpiryPriority + 10 × scoreAvailability + cookwareScore. Ties keep the database order. The prototype adds 1 per ingredient you have any of; this uses the proportion instead, so a recipe you can finish beats a longer one you can't. Report the difference.
   - maxServings(recipe): the prototype's canServe, the smallest floor((available + 1) / grams per serving) over the ingredients with known grams.
   - findSubstitutes(ingredient): the family's other items you have usable stock of, soonest first. The recipe page uses the first one automatically ("using spaghetti"), as the prototype does.
   - rank(inventory, filter) returns a RecipeMatch per recipe that filter.matches, best first. matchRecipe(recipe, inventory, servings) returns one RecipeMatch with its IngredientAvailabilities. matchId is `match-<recipeId>-<servings>`.
   - RecipeMatch: isFullyAvailable (every ingredient HAVE), getAvailableIngredients, getShortfalls (confirmed shortfalls only, as the diagram's note says), getUnverifiedIngredients, getSubstitutions.
   - Matches and filters are worked out each time and never saved. The `recipeMatches`, `ingredientAvailabilities` and `recipeFilters` collections stay unused. Say so in the README.
   - Test the T2.3 fix directly: the same recipes come back in a different order when the stock changes, picks move a recipe to the top, food going off lifts a recipe, missing cookware drops one, and every match lists its shortfalls. Also time suggestRecipes on the seed data and report it (S2.9 allows 5 s).
6. RecipeFilter and the filter chips.
   - matches(recipe): the recipe's total time is within maxPreparationMinutes when one is set. V4's name says preparation, but the prototype's chips compare the whole time; follow the prototype and report it.
   - The prototype also filters by meal (Breakfast, Lunch, Dinner) and diet (Vegetarian, High protein, Dairy-free, Gluten-free), from RECIPE_TAGS. Recipe has no meal type or diet tags on V4, so those chips can't be built without new attributes. Build only the two time chips ("≤ 15 min", "≤ 30 min"). Don't add schema lines. List `Recipe.mealType` and `Recipe.dietaryTags` as V5 candidates; with them, the other chips are a small follow-up.
   - clear() resets mealType, maxPreparationMinutes and dietaryPreferences and keeps prioritisedFamilyIds, as "Clear filters" does in the prototype. Report it.
   - The session's filter lives in one module that every RecipeController shares (`core/services/recipe-session.js`, like expiry-session.js). prioritisedFamilyIds always comes from cookPicks.list() when ideas are worked out.
7. RecipeController and its screens. One controller class for every recipe screen, each open screen with its own instance, as InventoryController does. Routes:
   - `cook` (What Do I Cook?), `recipes` (Recipe ideas) and `saved` (Saved recipes): RecipeSuggestionView, params { screen: 'pick' | 'ideas' | 'saved' }
   - `recipe` (Recipe): RecipeDetailView, params { recipeId }. `?start=recipe&recipeId=rec-chicken-tomato-pasta` opens it.
   - suggestRecipes(filter): the recipes of every available source plus the saved ones, one per recipeId (decision 4), ranked by RecipeRankingService against LocalRepository.loadInventory(). If the database isn't available, only saved recipes are ranked (UC3), and the view says "Showing your saved recipes" under the chips. Test it with `?recipes=offline`'s switch.
   - selectRecipe(recipeId): the saved copy, or the source's. The controller keeps it with servings = baseServings and returns it.
   - changeServings(servings): 1 to 12 (the prototype's limits), returns matchRecipe at that many.
   - swapIngredient(ingredientId, itemId): RecipeIngredient.selectSubstitute(item) on the open recipe, then the page shows the new match. The prototype has no control for it (the stand-in is automatic), so build and test the method and add no button. Report it.
   - saveRecipe: decision 4. generateAIRecipe stays a stub (Phase 7).
8. What Do I Cook? (`cook`, showFilters draws the picks):
   - The prototype's card: "Key ingredients", the caption "Red: 1-2 days" and "Amber: 3-5 days", and a tile per usable family (never meal prep), going-off ones first, then soonest first, as stockF does. Each tile has its days chip (30+ above 30, tomato at ≤ 2 days, amber at ≤ 5, milk after), the tick from cookPicks, the going-off ring, and the food card on hold through inventory's FoodTile.
   - A tap toggles cookPicks, so the kitchen's picks and these are one set (Phase 2 decision).
   - "What do I cook?" (disabled with no picks) opens `recipes`. The heart button opens `saved`, with the count of saved recipes and the prototype's aria.
9. Recipe ideas (`recipes`, the title pill "Try these"):
   - showFilters(filter) draws the two time chips (pp-filter, is-on). showMatches(matches) draws the top 3 (the prototype's slice) as RecipeCards with the badge: cart and the number of shortfalls, or done in mint (pp-recipe-badge, is-ready). A recipe that needs cookware you don't own shows the dashed chip with those cookware icons and "You don't have: ..." as its aria.
   - showClosestMatches(matches): when none of the 3 is fully available, the same cards under one caption, "Nothing you have everything for. These are closest." New wording, UC3's "no match" exception; report it.
   - With nothing left after the filter: the cooking icon and "Clear filters".
   - The "Make something up" button is Phase 7. Leave no placeholder, and leave showAIUnavailableMessage a stub.
   - Ideas are worked out again on enter, on resume() and on `inventory:changed`. A card opens `recipe` with its recipeId.
   - The kitchen's pick bar now opens `recipes`, as the prototype's craft() goes straight to the ideas: change KitchenView's onCook to router.go('recipes'). That's navigation only.
10. Saved recipes (`saved`): a RecipeCard per saved recipe with the same badge, opening `recipe`. Empty: "Tap the heart on a recipe to keep it here." The upload card is ReelImportView (Phase 7); leave no placeholder.
11. The Recipe page (RecipeDetailView, `recipe`), the prototype's two cards:
   - showRecipe(recipe): the title, the heart (aria-pressed, pp-beat when it turns on, none when reduced), the first 4 ingredient families as hero icons, the "⏱ 30 min" chip.
   - The servings chip ("Serves", − and +, 1 to 12) is RecipeDetailView.selectedServings and calls changeServings.
   - showAvailability(match): "Got everything" in mint, or "N of M ready". When the servings are more than maxServings (and it's at least 1): "Only enough for N people" with "Make it N", which sets the servings.
   - showCookwareStatus(cookware): a chip per needed cookware, solid and milk when owned, dashed, beige and faded when not.
   - showScaledIngredients(items): a row per ingredient: its tile (hold for the food card), the name, "use soon" when its pool has food within OFF_DAYS, the amount (units as "×1½ · 300 g", grams and millilitres as fmtAmt), then where: "none in the kitchen" in tomato, "using spaghetti · " for a stand-in, "only 120 g · " in amber-ink when short, then the place (placeText). Missing food shows the cart chip "Need", or "On list" when it is on the active shopping list. Food you have gets the tick box "<name> prepared" (role checkbox), which is screen state only.
   - showMissingActions(): with everything, "Got it all" opens How to cook. Otherwise "Add missing" (or the disabled "On the list" when every shortfall is on the active list) and "Cook anyway", then "Scan receipt" (decision 13).
   - The list bubble by "Ingredients" (pp-list-bubble pp-list-bubble-flip) while a list is active, opening `list`, as Home's.
   - Amounts are getScaledGrams: the base grams × servings / baseServings, rounded to 5 g, at least 5 g, as the page shows them. Cooking takes the same amount (decision 15).
   - showMacrosPerServing stays a stub (MacroController, Phase 6), so the "Each: ..." macros chip waits too.
   - The page refreshes on resume() and on `inventory:changed` and `shopping:changed`, and stops listening in destroy().
12. Add missing. RecipeDetailView has diagram links to RecipeController (the route's controller), ShoppingListController and CookingController. It reaches the other two through their features' index.js; say how in your plan.
   - ShoppingListController.addMissingIngredients(match): one entry per confirmed shortfall, for the recipe's own item, entrySource 'recipe', through addOrMerge. packCount is the prototype's lacks: what is short (all of it when a stand-in is used) in packs of the item's usualPackSize, at least 1. Food already on the list isn't added again. It returns how many entries it added.
   - It goes on the active list. If there is only a draft, the draft becomes the active list with its picks, as Make shopping list does, so the picks aren't lost (the prototype's addMissingToList). Emit `shopping:changed` { reason: 'recipe' }.
   - Test: shortfalls only, the pack counts, no duplicates, a draft becoming active, the count returned.
13. Just bought and Scan receipt.
   - Just bought (boughtNow) has no operation on V4: it is the V3 review gap "Just bought on the recipe page". Leave the button out and list it as a V5 candidate. If you see a clean V4 path, describe it in your plan instead of building it.
   - Scan receipt puts the missing food on the list through addMissingIngredients, then opens `scan-receipt`, so the mock receipt (which prints the list, Phase 4) holds it. Confirm shop then ends the list as any shop does, and Back goes receipts, then the recipe page, which now shows the food. The prototype scans only the missing food and leaves the list alone; report the difference.
14. How to cook (CookModeView, `cookhow`, controller CookingController):
   - The recipe page opens it with params { recipe, servings }: the Recipe model it shows. CookingController has no line to RecipeController or LocalRepository on V4, so this is how the recipe travels. Report it. With no recipe in the params the screen goes back.
   - The prototype's screen: hero icons, "Serves N · 30 min", and the two big buttons "Cook with AR" (camera) and "Cook with phone" (list).
   - listModes(): the ids of the registered modes whose route the router has, in registry order. In this phase that is ['phone']. showModes(modeIds) draws the two prototype buttons, and showModeUnavailable(modeId) fades each one not in the list, with the caption "AR isn't ready on this phone. Cook with your phone instead." (UC5's "no AR support" exception, new wording, report it). The AR button does nothing more until Phase 7.
   - "Cook with phone" calls startPhoneCooking(recipe, servings).
15. Cooking (CookingSession, CookingTimer, CookingController, the phone mode).
   - CookingSession and CookingTimer have no load or save on V4's LocalRepository, so they live for the session only, in one shared module (`core/services/cooking-session.js`, like expiry-session.js). The `cookingSessions` and `cookingTimers` collections stay unused. Say so.
   - startPhoneCooking(recipe, servings): a session with guidanceMode 'phone', status 'active', step 0 and the recipe attached (as InventoryStore attaches its catalogue). If a session for the same recipe is still active, it is reused at step 0 with its timers still running, as the prototype keys timers by recipe and step. Otherwise the old one ends (its timers cancelled). Then the phone mode's start(session) opens `cook-phone`.
   - The phone mode (modes/phone/mode.js): start(session) does router.go('cook-phone'); stop() does nothing; fallback stays null. Its route is registered from the cooking feature's routes, view CookingView, controller CookingController. The prototype's key is `steps`; plug-in routes keep their contract names, as `scan-receipt` does. Note it in SCREEN-MAP.
   - CookingSession: getCurrentStep, nextStep and previousStep (false at the ends), pause and resume (status), complete (status 'done'), getUsedIngredients (every ingredient of the recipe).
   - nextStep and previousStep on the controller move the session and redraw. The other timers' chips ("Step 2 · 4:12", tap to go there) move step by step through them; no new operation.
   - CookingTimer: start, pause, resume, cancel, hasFinished; status 'idle', 'running', 'paused', 'done' or 'cancelled'. remainingSeconds is worked out from a private end time and a clock you can pass in (tests). Both are runtime state, not schema fields; say so in the header.
   - startStepTimer(): a running timer for the current step's timerSeconds, kept on the session. V4 has no controller operation to pause, resume or cancel one, so the view gets them as callbacks in a `scene`, as ExpiryAlertView's undo() is (not on V4, a change for the team to agree). They call the CookingTimer's own operations. List pauseTimer, resumeTimer and cancelTimer as V5 candidates.
   - Timers keep running when you change step or screen. The shared module ticks every 500 ms while one runs, and emits `cooking:timer-changed` { timerId, status, remainingSeconds } so an open screen redraws. When a timer reaches 0 it is 'done' and the controller calls NotificationService.sendTimerAlert(timer).
   - sendTimerAlert(timer): the engine's notify({ kind: 'timer', icon: 'timer', title: 'Time’s up', text: 'Step N: <instruction>' }), the instruction cut to 40 characters with "…", as the prototype does. It doesn't depend on notificationsEnabled (that switch is for use-soon alerts). The step is attached to the timer by the controller. The banner shows it with the Mock badge, which stands in for the prototype's in-app message.
16. Cook with phone (CookingView on `cook-phone`):
   - The dots (current wider in brownie, done in caramel), the card with the step number badge and "Step N of M", the instruction, showStepIngredients (a chip per ingredient the step uses: its icon and scaled amount; the AR measure button is Phase 7), and showTimer (StepTimer with idle, running, paused and done, the time as mmss, pct, the Mock badge while running, "Timer for step N").
   - Chips for this recipe's other timers. "Back" (disabled on step 1) and "Next", which reads "Done" on the last step. pp-step-in on each step, none when reduced. showProgress(current, total) draws the dots and "Step N of M".
   - Done calls completeSession(true), then showCompletion(): the done icon, "Enjoy!", "What you used has come out of your kitchen. Undo it from the history by the bin if you need to." and a Home button (kitchen icon). pp-pop, none when reduced.
   - In the prototype Done goes on to Meal done. That screen, showLogMealPrompt and the macros link are Phase 6, so CookingView stays a stub with showSourceReference (Phase 7) too. Report it.
17. consumeForRecipe(session) on InventoryController:
   - For each of session.getUsedIngredients(): the grams at the session's servings (getScaledGrams), taken from the ingredient's pool (decision 5) one batch at a time, soonest first, units in halves (takeG). What isn't there is skipped; cooking never fails for a shortfall.
   - Don't use InventoryStore.consume: it takes expired food and logs nothing. Each batch it takes from gets its own transaction with `before`, type 'used', so each can be undone from the history as the prototype's spend() can. The whole recipe is one inTurn change and one save.
   - 'used', not 'plate': only 'plate' emits `inventory:food-eaten`, and the meal is logged once, as a portion, in Phase 6 (MealLogEntry's note). Report it.
   - Families that run out emit `inventory:ran-out` as #useUp does, so the Phase 4 listener puts them on the list. Emit `inventory:changed` { reason: 'cooked' } once at the end. Returns true when something was taken.
   - completeSession(updateInventory): session.complete(), its running timers cancelled, then consumeForRecipe when updateInventory is true.
   - Test: grams scaled by servings, the own item first, a stand-in from the family, expired food left alone, units in halves, a shortfall skipped, one transaction per batch and each undoable, ran-out reaching the shopping list, `inventory:food-eaten` never emitted.
18. Use soon. ExpiryController.findRecipe already adds the food to the picks and opens `cook`, which now exists, so it works as the prototype does. Leave its code alone. Its diagram link to RecipeController stays unused (prioritising is done through the picks); say so in the expiry README and the report.
19. Events added this phase, each listed with its payload in its README: `recipes:saved` { recipeId, saved } and `cooking:timer-changed` { timerId, status, remainingSeconds }. What Do I Cook? (the heart count) and Saved refresh on `recipes:saved`. Payloads never carry models or DOM.

TASKS (in this order, committing as you go)
1. Recipe, RecipeIngredient, RecipeStep, IngredientAvailability, RecipeMatch and RecipeFilter: every operation (decisions 2, 5 and 6), with the datapoint test for Recipe.
2. The recipe database seam and its sample data (decisions 1 and 2), and the async source contract with the three sources (decision 3).
3. LocalRepository.loadSavedRecipes and saveRecipe, and the saved recipe seeds (decision 4).
4. RecipeRankingService: every operation (decision 5).
5. RecipeController (everything but generateAIRecipe) and recipe-session.js (decisions 6 and 7).
6. RecipeSuggestionView on `cook`, `recipes` and `saved`: showFilters, showMatches and showClosestMatches (decisions 8 to 10). KitchenView's pick bar opens `recipes`.
7. ShoppingListController.addMissingIngredients (decision 12).
8. RecipeDetailView on `recipe`: showRecipe, showAvailability, showScaledIngredients, showCookwareStatus and showMissingActions, with the servings, the heart, the list bubble, Add missing and Scan receipt (decisions 11 to 13).
9. CookingSession and CookingTimer (every operation), cooking-session.js, and NotificationService.sendTimerAlert (decision 15).
10. CookingController (all six operations) and the phone mode's start and stop (decisions 14 and 15).
11. CookModeView on `cookhow` (decision 14).
12. InventoryController.consumeForRecipe (decision 17).
13. CookingView on `cook-phone`: showStep, showProgress, showStepIngredients, showTimer and showCompletion (decision 16).
14. Tests, listed in tools/tests.js. Write each area's tests with its task, not all at the end:
   - every model operation above, and the datapoint test for Recipe
   - the sample data checks (decision 2), the source contract with async sources, the switch, and `?recipes=offline`
   - the LocalRepository round trip with ingredients and steps added and removed, loadSavedRecipes skipping unsaved ones, and the seeded copies matching the database
   - ranking (decision 5), including the T2.3 checks and the timing
   - suggestRecipes with and without the database, the time filter, clear(), selectRecipe preferring the saved copy, changeServings at 1 and 12, swapIngredient, saveRecipe both ways and its event
   - addMissingIngredients (decision 12)
   - CookingSession and CookingTimer with a fake clock; startPhoneCooking reusing or ending a session; listModes; sendTimerAlert's message and event payload; a timer finishing while another screen is open
   - consumeForRecipe (decision 17); completeSession with and without updateInventory
   - the screens: What Do I Cook? picks and button, the ideas with badges and the missing cookware chip, the closest-matches caption, the empty state, Saved and its empty text, the Recipe page rows (none, stand-in, short, on list), the servings warning and "Make it N", How to cook with AR faded, a cooking run from step 1 to "Enjoy!"
15. Docs: CLASS-MAP; SCREEN-MAP (rows 8, 11, 14, 15, 16 and 18 built, row 16 noting the route `cook-phone`, row 2's pick bar, row 21 still Phase 6, row 22's cook button); the recipes, sources/database, sources/ai-generated, sources/reel-import, cooking, modes/phone, inventory, shopping, expiry and shared/notifications READMEs; and ARCHITECTURE (the recipe database seam beside "Nutrition data", the ranking rules, cooking sessions and timers, and the timer alert under "Notifications").

If you hit a stop condition from DECISIONS or DO NOT, stop there and tell me. Otherwise don't pause between tasks.

WHAT YOU MAY CHANGE IN design-system/
- screens.css: add only, following its M and N rules.
  - Each block goes under a one-line comment naming its screen, in the prototype's order (What Do I Cook?, Recipe ideas, Recipe, How to cook, Cook with phone, Saved recipes), after the Receipt summary blocks and before the Cook with AR block.
  - Don't change existing lines.
- panpan.css: add only.
  - .pp-recipe, .pp-recipe-badge (and is-ready), .pp-filter-row, .pp-filter (and is-on), .pp-chip, .pp-qty, .pp-step-btn, .pp-step-val, .pp-pill-button, .pp-icon-button, .pp-timer and its states, .pp-list-bubble and .pp-list-bubble-flip, .pp-mock, .pp-card, .pp-shine-line, and the pp-step-in, pp-beat and pp-pop keyframes already exist. Use them before adding anything.
  - New tokens in section 1, one comment each, only for values with no token.
  - Prototype inline styles become classes (for example the days chip colours on What Do I Cook?, the dashed missing-cookware chip, the faded unowned kit chip, the step dots, the step number badge, the prepared tick box, the faded AR button).
  - A style used by a second screen moves to panpan.css (M3), at the end of its section.
  - Don't change existing lines.
- icons/icons.js: only to add a missing icon (design-system rule 5). heart, heartline, cart, done, timer, cooking, camera, list, kitchen, receipt, scales and every cookware icon should already be there. A kit name with no icon uses 'cooking', as the prototype does.
- components/: no changes, unless a Phase 1 component doesn't match bundle.js. Then fix it, add a test and report it.
- Report every CSS line you add, grouped by file and section.

DO NOT
- edit _reference/ or rewrite README.md
- create or edit any diagram (CLAUDE.md rule 16)
- add, rename or remove a diagram class, attribute or operation, or add a call between features that the diagram doesn't have. The mappings in decisions 4, 5, 6, 7, 13, 14 and 15 are how this phase stays inside V4. If you need anything else (a meal type or diet field, a Just bought or unsave operation, timer controls on the controller, a repository method for sessions or matches), stop and list it.
- import one plug-in from another, or put source- or mode-specific code in a master's core/
- build a real recipe source, an AI recipe, AR, the headset or real timer notifications, or add any library
- build later phases: Meal done, showLogMealPrompt, showMacrosPerServing and the macros chip (6); "Make something up", AIRecipeService, generateAIRecipe, showAIUnavailableMessage, reel import, the Saved upload card, showSourceReference, Cook with AR, measuring and the headset (7)
- touch LocalStorageDataSource, the `SOURCES` map in LocalRepository or the `loadSeeds?.()` call in core/app.js
- use innerHTML, or set colours, fonts, shadows or radii outside design-system/
- commit to main or push

DONE WHEN
You check (in Node and in the code):
- the design check shows 0 problems
- every test that doesn't need a page passes; list the ones that need test-runner.html
- every class you built matches its diagram entry, with nothing added
- the Phase 2 to 4 tests still pass, including the inventory undo tests, the shopping listener and the notifications contract
- CLASS-MAP marks a class built only when every one of its methods is built, and notes what is built so far for the rest (RecipeController, RecipeSuggestionView, RecipeDetailView, CookingView, NotificationService)
- SCREEN-MAP shows What Do I Cook?, Recipe ideas, Recipe, How to cook, Cook with phone and Saved recipes built
- the READMEs list each feature's events, collections, mocks and public API; ARCHITECTURE describes the recipe database seam, the ranking and the cooking timers
I check in Live Server:
- Recipes:
  - Home → What Do I Cook?: the tiles, going-off ones first with their days chips; picking and unpicking; the heart shows 2 saved
  - What do I cook?: three ideas with badges; a recipe needing a blender shows the missing cookware chip; the ≤ 15 min and ≤ 30 min chips; Clear filters
  - picking different food changes the order; binning all the chicken in the kitchen changes it again
  - pick food in the kitchen, tap the pick bar: straight to the ideas
  - Use soon → Cook with it: that food picked on What Do I Cook?
  - `?recipes=offline`: only the saved recipes, with "Showing your saved recipes"
- The Recipe page:
  - servings up and down, amounts changing; "Only enough for N people" and "Make it N"
  - the rows: none in the kitchen, using a stand-in, only some, use soon, the place; prepared ticks; the cookware chips
  - Add missing: the food on My List as 'recipe' rows, the button now "On the list", the bubble by Ingredients
  - Scan receipt: the receipt holds the missing food; Confirm shop; Back to the recipe page, now with that food
  - the heart on and off, and Saved following it
- Cooking:
  - Got it all (or Cook anyway) → How to cook with AR faded and its caption → Cook with phone
  - steps, dots, the ingredient chips, Back and Next; a timer started, paused, resumed and cancelled; a timer left running while I change step shows as a chip; at 0 the banner "Time’s up" with the Mock badge
  - Done → "Enjoy!"; the kitchen has less of each ingredient; each change in the history with Undo; food that ran out is on the shopping list
  - also ?device=se and reduced motion
- tools/test-runner.html all passing, and tools/design-check.html at 0

YOUR REPORT (once, at the end)
- what you built, and what is still a stub, with the phase that builds it
- every addition not on diagram V4 (methods, arguments, schema lines, calls between features), as a list for the V5 change list. Expect only the candidates named above (Recipe.mealType and dietaryTags, Just bought, unsave, pauseTimer, resumeTimer and cancelTimer, the scene callbacks, the ranking service's recipes and remembered state, the Recipe model in How to cook's params); say if there are others
- every CSS line you added
- how the recipe database switch works, in three lines a teammate can follow (for whoever takes a real recipe source)
- how ranking scores a recipe, in a few lines with one worked example from the seed data (I'll use it for the T2.3 evidence)
- the timing of suggestRecipes on the seed data
- every assumption you made, and anything in the diagram, the prototype or these docs that looked inconsistent (at least: proportion instead of presence in the score, the time filter against the whole time, the meal and diet chips left out, clear() keeping the picks, saveRecipe toggling, the closest-matches and AR captions, Scan receipt going through the list, Just bought left out, 'used' instead of 'plate' for cooking, Done not going on to Meal done, the cook-phone route name)
