PHASE 4: SHOPPING, USE SOON, SETTINGS AND HOME

Start in plan mode. Show me your plan before writing any files.
Build the whole phase in one go: no stop in the middle. Work through the tasks in order, commit after each one, and report once at the end.

BEFORE YOU START
- Phase 3 is done: `feature/phase-3-ocr` has Parts A and B committed (last commit "Update the maps, READMEs and ARCHITECTURE for Phase 3 Part B", 16 Dec). If `git status` isn't clean, or if anything from my Phase 3 Live Server checks is still open, stop and tell me.
- Work on the branch feature/phase-4-shopping. Create it from the tip of feature/phase-3-ocr. Commit in small steps as CLAUDE.md rule 17 says, starting with this file as PROMPT-PHASE-4.md. Don't push.
- Use the --text-* token names, not --type-*.
- Known data-layer issues, outside this phase (rule 12): `SOURCES` sits inside LocalRepository.js, and core/app.js calls `repository.source.loadSeeds?.()` on every start. Leave both alone. Reset demo (decision 14) uses the same call; say so in your report.

WHAT THIS PHASE ASSUMES FROM PHASES 2 AND 3 (check each one in the code before you plan; if one isn't true, stop and tell me)
- Inventory (Phase 2): InventoryController.removeBatch, markUsedUp and undo are built and log transactions. `inventory:changed`, `inventory:ran-out` { familyId, transactionId } and `inventory:undone` { transactionId, transactionType } fire as the inventory README says. InventoryStore.getRunningLow() and getExpiring(days) are built. features/inventory/index.js exports InventoryController, FoodCard, placeCard, cookPicks, foodName, shortDay and fmtAmt. Honey and lemon are seeded as run out.
- OCR (Phase 3): the `scan-receipt`, `receipts` and `receipt` routes work, and a scan leaves the stack as [..., receipts, receipt]. Confirm shop emits `ocr:receipt-confirmed` { receiptId, batchCount } and nothing listens yet. The receipt mock's seam is `linesToPrint` in features/ocr/scanners/receipt/data/mock-receipts.js. Today `receiptSamples().text()` calls it synchronously, and MockEngine loads every scanner's mockSamples() once and keeps them.
- Core: router.go(name, params, { replace, below }), `keepBelow`, resume(), and `?start=<route>` in core/app.js. The router and the motion helpers treat `data-motion="reduced"` on or above .pp-phone as reduced motion.
- UserProfile (Phase 1): updatePreference is built for the four V3 flags. The other four operations are stubs. The seed has `expiryAlertDays: 2` (the prototype's start).
- NotificationService is a synchronous stub with no engine seam.
- HomeView has showNavigation built. Its `#macrosOn` is fixed at true, and the home route has no controller.

READ FIRST, IN THIS ORDER
1. CLAUDE.md (it imports design-system/CLAUDE.md)
2. ARCHITECTURE.md, sections 2 to 5 and 9, including "OCR engine" and "Receipts into the kitchen" (the seam pattern to copy for notifications)
3. The rules at the top of design-system/panpan.css and design-system/screens.css
4. design-system/components/CATALOGUE.md (ListRow, EmojiTile, Panel, TextInput, PrimaryButton)
5. CLASS-MAP.md and SCREEN-MAP.md (rows 1, 5, 6, 13 and 22)
6. The READMEs of home, shopping, expiry, settings, inventory, ocr and scanners/receipt
7. In _reference/class-diagram/class-diagram.md, these entries:
   - ShoppingList, ShoppingListEntry, ReplenishmentSuggestion, ShoppingListView, ShoppingListController
   - ExpiryAlert, NotificationService, ExpiryAlertView, ExpiryController
   - UserProfile, SettingsView, SettingsController
   - HomeView, HomeController
   - InventoryStore (getRunningLow, getExpiring), FoodFamily (runningLowGrams, isRunningLow), FoodItem (packsNeeded), InventoryController, LocalRepository (loadShoppingList, saveShoppingList, loadUserProfile, saveUserProfile)
8. What Phases 2 and 3 built: core/app.js, core/router.js, LocalRepository (loadReceipts and saveReceipt are the pattern for a model with lines), features/inventory/index.js, cook-picks.js, the food kind's ChangeToast part, food-text.js, the receipt scanner's scanner.js, mock-receipts.js and ReceiptController (its ~kcal tag), MockEngine, and features/ocr/core/engines/ (contract, config, switch)
Then read the parts of _reference/prototype/ you port:
- prototype-logic.js:
  - the MOCKS list, lines 374 to 385 ("Phone notifications", "Smartwatch")
  - EXTRA_STATE, line 389 (notify, alertDays, kept, watch, banner)
  - spend and undo, lines 550 to 566 (runOut, shopSel, shopBefore)
  - resetDemo, lines 576 to 587
  - draftRows and addMissingToList, lines 588 to 607
  - makeList, tickRow, rowQty, lines 728 to 737; addFood and addExtra, lines 749 to 756
  - confirmShop, lines 780 to 793 (the list goes after a shop)
  - shoot, lines 826 to 851 (the receipt is printed from the list, or from Shopping Day's picks)
  - armMsg, lines 954 to 959
  - expiring, expAct, msgList, pushPreview and pairWatch, lines 984 to 1012
  - the Settings switches, lines 1190 to 1193
  - Shopping Day and My List render values, lines 1310 to 1361 (sTile, sh, l, hl)
  - Use soon, the Home chips, the Settings values and the banner, lines 1544 to 1564
- PanPan Prototype.dc.html: Home (line 20, the list bubble at 25, the chip strip at 29), Shopping Day (273), My List (327), Settings (551), Use soon (875), the banner and the message toast (973 and 974)

GOAL
- The shopping list: its models, seeds and repository methods; Shopping Day (run out, running low, going off, search, Make shopping list, Scan receipt, Old receipts); My List (tick, packs, ~kcal tags, groups, Scan my receipt); the receipt mock printing the list; the list ending after Confirm shop; food that runs out going onto the list.
- Use soon (keep, used up, bin and replenish, find recipe), use-soon alerts through a notification engine seam with a mock banner, Settings, and HomeController with Home's use-soon chip, list bubble and macro preference.
- At the end, the prototype's shop loop works end to end on hardcoded data: food runs out, Shopping Day suggests it, the list is made and ticked, a mock receipt prints the list, Confirm shop restocks the kitchen and ends the list. Home shows what's going off and the list in progress, as the prototype does.

DECISIONS ALREADY MADE (follow them; don't ask again)
1. The shopping list's life. One ShoppingList is current at a time.
   - `status` is 'draft', 'active' or 'done'. 'draft' is Shopping Day's picks before a list is made (the prototype's shopSel and extras). 'active' is My List (the prototype's `list`). 'done' is a finished or deleted list.
   - LocalRepository.loadShoppingList() returns the newest list that isn't 'done', with its entries, or null. saveShoppingList(list) saves the list and its entries and removes entries taken off it, as saveReceipt does.
   - ShoppingListController.loadList() returns the current list. If there is none, it saves and returns a new empty draft.
   - Seeds: `shoppingLists.seed.js` with one draft list `list-1`, and `shoppingListEntries.seed.js` with honey and lemon (entrySource 'ran-out', 1 pack each), so Shopping Day starts with them picked, as the prototype's shopSel does. Ids for new entries come from newId().
2. Entries.
   - A food entry points at a FoodItem through `itemId`. For a family-level pick (a tile), that is the family's first item, as the prototype's firstItem() does. A typed food with no match has no itemId and shows the `list` icon.
   - displayName comes from foodName(). category is the family's foodType, or 'Other' for typed food. packCount starts at 1 (stepper 1 to 99, rowQty). amount and unit are packCount × the item's usualPackSize in its measure.
   - entrySource is 'suggestion', 'manual', 'ran-out', 'binned' or 'recipe' (Phase 5). inBasket is the tick.
   - ShoppingList.addOrMerge(entry): one entry per family (by itemId's family, or by lower-case name for typed food). Adding a family that's already there keeps the existing entry with the larger packCount. The prototype just ignores the duplicate; report the difference.
3. Suggestions (Shopping Day's three rows). ReplenishmentSuggestion has no load or save on V4's LocalRepository, so suggestions are worked out each time and never saved.
   - generateSuggestions() returns one suggestion per family and reason. Reasons and rows:
     - 'ran-out': families whose batches are all used up, most recently run out last, the last 5 shown (runOut.slice(-5))
     - 'running-low': InventoryStore.getRunningLow(), first 5
     - 'going-off': families with a batch within 2 days (the prototype's OFF, not the alert period), soonest first, 5, meal prep never
   - Ids are readable: `sug-ran-out-fam-honey`. suggestedAmount is the family's first item's usualPackSize. `accepted` is true when the current draft has an entry for that family, so a family shown in two rows is picked in both, as shopSel is.
   - respondToSuggestion(id, accepted) adds the family to the draft through addOrMerge (entrySource 'suggestion') or takes its entry off.
   - The `replenishmentSuggestions` collection stays unused. Say so in the README.
4. Shopping Day's search adds a manual entry to the draft through addManualEntry: the same 4 suggestions as the food form (FoodCatalogue.search, as Phase 3's findIngredientCandidates), or the typed text, which becomes an entry with no item. Enter picks the top suggestion, or the typed text if nothing matches. Escape clears. Added foods show as chips with ×. Duplicates are ignored, as addFood does.
5. Making, removing and deleting. V4 has no controller operation for any of these, so they map onto what V4 has:
   - Make shopping list: the button opens My List with `router.go('list', { make: true })`. ShoppingListController.enter({ make }) turns the current draft into the active list when it has entries, and does nothing if a list is already active. The prototype's makeList also opens My List, so the button stays one tap. Once a list is active, Shopping Day's picks are locked (faded and inert, the prototype's lockOp 0.45) and the button reads "Open my list" with the dot.
   - × on an added chip: editEntry(entry) with packCount 0. The controller takes a 0-pack entry off the list through ShoppingList.removeEntry. My List's stepper never goes below 1.
   - Delete this list (My List's bin, with the confirm pop-up): editEntry with packCount 0 for every entry. When the last entry leaves an active list, the controller calls ShoppingList.complete() and a new empty draft becomes current. "No list yet. Pick foods on Shopping Day, then press Make shopping list." shows.
   - List all three under "V5 candidates" in your report (makeList, removeEntry and deleteList on ShoppingListController would be clearer). If any of them can't be done this way without bending MVC, stop and tell me.
6. My List:
   - ListRow per entry: the tick (markBought → ShoppingListEntry.markBought), the pack stepper (editEntry → updatePackCount, 1 to 99), and the ~kcal tag when macro tracking is on, as Phase 3's receipt rows show it (NutritionService.forFood for one portion, always "~", tapping it logs console.info('Not built yet: macroedit')). A ticked row is struck through, in --coffee.
   - The rows are grouped by category through getGroupedEntries and showGroupedEntries, with a small caption per group, in the order the groups first appear. The prototype's list is flat. The diagram has grouping, so follow the diagram (rule 10) and report the visible difference.
   - showBasketProgress(bought, total): "N of M in the basket", from getBoughtEntries.
   - showEmptyMessage: the prototype's wording above.
   - "Scan my receipt" calls offerInventoryUpdate(), which opens `scan-receipt`. Bought food reaches the kitchen through Confirm shop (Phase 3, InventoryController.addItem), as in the prototype. Say this in the shopping README.
7. The receipt mock prints the list (the Phase 3 seam). The diagram has no line from OCR to shopping, so the mock never imports the shopping feature.
   - The receipt scanner's mockSamples passes a `linesToPrint` that reads LocalRepository.loadShoppingList() (core/, allowed). The current list's food entries (active, or the draft's picks) become { name, qty } lines. Typed entries with no item are left out, as shoot() does.
   - name is a printed name that FoodMatchingService matches back to the same item with confidence ≥ 0.75 when it isn't garbled (the item's first alias or its name, in capitals). qty is packCount × usualPackSize in the item's measure, printed as the samples print it (×6, 400G, 1KG, 1L).
   - linesToPrint becomes async. receiptSamples().text() awaits it, and MockEngine must not keep an old list: either it stops caching the samples or the receipt sample reads the list on each text() call. Say which in your plan.
   - An empty list keeps Phase 3's behaviour (the samples in turn), so its tests still pass.
   - Test that every line printed from a seeded list parses and matches back to its item, and that every third one comes back amber.
8. After a shop and when food runs out. A small listener helper in the shopping feature, started once when the feature loads (say where in your plan), handles:
   - `ocr:receipt-confirmed`: the active list is completed (status 'done', complete()), and a new empty draft becomes current. A draft is left alone, as confirmShop leaves shopSel. Emit `shopping:changed` { reason: 'completed' }.
   - `inventory:ran-out`: the family is added to the current list (draft or active) through addOrMerge, entrySource 'ran-out', unless it is already there. Keep a session-only map from transactionId to the entry it added.
   - `inventory:undone`: if that transaction added an entry and the entry isn't in the basket, take it off again (the prototype's shopBefore).
   - Every saved change emits `shopping:changed` { reason }. Shopping Day, My List and Home refresh on it and stop listening in destroy().
9. Use soon and alerts (UC2).
   - The food to use soon: InventoryStore.getExpiring(profile.expiryAlertDays), without the batches the user kept, soonest first. Food with no date is never included. Test it.
   - "Keep" is session-only, as the prototype's `kept` is. The kept set and the session's alerts live in one module that every ExpiryController shares (Home's and the Use soon screen's), like cookPicks. Say where in your plan.
   - ExpiryAlert has no load or save on V4's LocalRepository, so alerts are kept for the session and never saved. List loadExpiryAlerts and saveExpiryAlert as V5 candidates. Don't add them.
   - checkInventory(today) → List<ExpiryAlert>: no food to use soon, no alert ([]). Otherwise it returns the session's latest alert if it covers the same batches. If any batch is new to this session's alerts, it makes a new ExpiryAlert (deliveryStatus 'pending', userId, batchIds) and sends it (decision 11). So the app alerts once at start, and again only when more food starts going off (for example after raising the alert days in Settings). Binning or keeping food never re-sends.
   - ExpiryAlert.getAffectedBatches() returns the batch models the controller attached, as the store attaches its catalogue.
   - openAlert(alertId) marks the alert opened and returns its batches still to use soon.
10. Use soon actions (ExpiryAlertView, route `expiring`):
   - The card: the timer icon and "N days" heading, a row per batch (tile, name, when in tomato if ≤ 2 days, amber-ink if ≤ 5, coffee after, then place · amount), and the four buttons. Empty: the done icon and "Nothing going off soon". Holding a tile shows the food card, as the kitchen does.
   - keep → keepItem (the row goes, no message)
   - used up (plate icon) → markUsed → InventoryController.markUsedUp. Message "Used up <name>", the amount, Undo.
   - bin → discardAndReplenish: InventoryController.removeBatch, then the family goes on the current list through ShoppingListController.addManualEntry (entrySource 'binned'). The diagram's name does both, so don't ask first as the prototype's toast does. The message reads "Binned <name>" with "Added to your shopping list" and Undo. Undo puts the batch back and takes the entry off (decision 8). Report the difference from the prototype.
   - cook → findRecipe([batchId]): the batch's family is added to cookPicks (inventory's index.js), then `router.go('cook')` if that route exists, else console.info('Not built yet: cook'). Phase 5 links RecipeController.
   - The message is the prototype's msg: icon, text, sub line, Undo, gone after MS.msg (3200 ms). Build it in the expiry feature's views/parts/ on the shared .pp-toast classes. The food kind's ChangeToast is a plug-in's own file, so don't import it. If you think it should become shared, say so in the report.
11. Notification seam, the same pattern as OCR (Phase 3 decision 1). Everything stays in shared/notifications/services/:
   - `notifier-contract.js` (helper): every engine has `name`, `async notify({ kind, icon, title, text }) → bool` (kind is 'phone', 'watch' or 'timer') and `async pair(deviceType, deviceId) → bool`. `check(engine)` throws if one is missing.
   - `notifier-config.js` (helper): `NOTIFIER = 'mock'` and an `ENGINES` map. A real engine (browser notifications, Web Push) is one new file, one line in ENGINES and one change to the switch.
   - Make all four NotificationService methods async. sendPhoneAlert(alert) sends only when the profile's notificationsEnabled is on. sendSmartwatchAlert(alert) sends only when smartwatchPaired is on. On success the alert is marked delivered. On failure, markFailed() and recordFailure(alertId), and Home's chip is the fallback (UC2: undeliverable alerts show on Home). sendTimerAlert stays a stub until Phase 5.
   - NotificationService is a model, so it never loads the profile. The controller hands it the UserProfile (a constructor option). Say how in your plan.
   - MockNotifier (MOCK) draws nothing itself. It emits `notification:shown` { kind, icon, title, text } (plain strings) and returns true. `?notify=fail` makes it return false, so the failure path can be tried. pair() waits 1500 ms (none in tests or when motion is reduced) and returns true.
   - The banner is a helper view in shared/notifications/ that core/app.js mounts once (core may import shared/). It shows the prototype's .pp-banner: icon, "PanPan", the text, the Mock badge when the engine is 'mock', the pp-banner-in animation (none when reduced), gone after 4000 ms.
   - Alert wording (pushPreview): "<Food> goes off in N days", "goes off tomorrow", "goes off today", "has gone off", for the soonest food, plus ", and N more" when there are more. That last part is new wording; report it.
12. Settings (SettingsView, route `settings`), in the prototype's order and wording:
   - Animations (reducedMotion, the switch shows its opposite) and Food cards (foodCardsEnabled), through updatePreference.
   - One row the prototype lacks: "Undo pop-up", caption "Show Undo after you bin or eat food" (undoPromptEnabled). V4 has the flag and the inventory already reads it, but the prototype has no switch for it. Report it.
   - Macro tracking (macroTrackingEnabled). The daily goals inside it are MacroGoalView (Phase 6). Leave no placeholder.
   - Use-soon alerts: the notifications switch (setNotifications → UserProfile.enableNotifications) and the "Alert me" stepper, 1 to 7 days (setExpiryAlertDays → UserProfile.setExpiryAlertDays, which throws outside 1 to 7). While notifications are on: "Pair smartwatch" / "Pairing…" / "Unpair watch" with the Mock badge, and the watch face (pp-watch) when paired, showing the soonest food or "All good" / "Nothing going off". SettingsController builds the watch face's data from LocalRepository and InventoryStore.getExpiring, both of which it may use on V4.
   - Pairing: pairSmartwatch('mock-watch') → the engine's pair('watch', ...) → UserProfile.pairSmartwatch. Unpair is pairSmartwatch(null), which sets smartwatchPaired false and returns false. List unpair as a V5 candidate. pairHeadset stays a stub until Phase 7, and showPairingStatus covers the watch only for now.
   - Leave out the prototype's "Preview alert" button and its "Show mock labels" switch. SettingsController has no line to NotificationService or ExpiryController on V4, and UserProfile has no mock-labels flag. List both as V5 candidates. The alert at start (decision 9) shows the banner instead.
   - "What's mocked": the prototype's MOCKS list as a constant in the settings feature's data/ folder, each row with name, where and "Real: …", and the Mock badge in the heading.
   - Every change saves the profile and emits `settings:changed` { key }. core/app.js sets `data-motion="reduced"` on .pp-phone from reducedMotion at start and on that event, so the router and every motion helper follow it. Screens below Settings show changes through resume().
13. Alert period default. The diagram's note says the default alert period is 3 days (UC2 agrees). The seed has 2 from the prototype. Follow the diagram (rule 10): change the seed's expiryAlertDays to 3, and report it.
14. Reset demo: the ↺ button with the confirm pop-up (data-pp-popup, tap away closes). resetData() puts the seeds back through `repository.source.loadSeeds?.()`, the same call core/app.js makes, and emits `settings:reset`. The view then reloads index.html with no query, so session state (picks, kept food, learned corrections, alerts) starts fresh too. Report that resetData touches repository.source, so the database package can give it `clear()` with LocalStorageDataSource.
15. HomeController becomes the home route's controller.
   - loadHome() reads the profile (LocalRepository), the food to use soon (ExpiryController.checkInventory, which sends the start-up alert), and the current list (ShoppingListController.loadList), through those features' index.js files. MacroController (Phase 6) and ReelImportController (Phase 7) aren't wired yet.
   - HomeView: `#macrosOn` comes from the profile through HomeController instead of being fixed at true, so the My Macros button hides when tracking is off (the prototype's sizes for four buttons are already there). Navigation stays in the view.
   - showExpiringItems(batches): the use-soon chip in the strip (up to 3 icons, the tomato count badge, tomato border, the prototype's aria wording), opening `expiring`. Hidden when there's nothing.
   - showActiveListIndicator(count): the list bubble by the logo (pp-list-bubble with the dot and the pop, none when reduced), only while a list is active and has entries; count is what's left to buy (aria "Shopping list in progress, N left to buy"). It opens `list`.
   - showMacroSummary (Phase 6) and showImportShortcut (Phase 7) stay stubs.
   - refreshSummary() runs on resume() and on `inventory:changed`, `shopping:changed` and `settings:changed`, and stops listening in destroy().
16. Routes: `shopping` and `list` (ShoppingListView with ShoppingListController, params { screen: 'day' | 'list' } as the receipt routes do), `expiring` (ExpiryAlertView), `settings` (SettingsView). Home's existing buttons and the settings button then work without change. Shopping Day's "Scan receipt" and "Old receipts" open `scan-receipt` and `receipts`, so a scan from Shopping Day ends as [home, shopping, receipts, receipt].
17. Events added this phase, each listed with its payload in its README: `shopping:changed` { reason }, `notification:shown` { kind, icon, title, text }, `settings:changed` { key }, `settings:reset` {}. Payloads never carry models or DOM.

TASKS (in this order, committing as you go)
1. ShoppingList, ShoppingListEntry and ReplenishmentSuggestion: every operation (decisions 1 to 3).
2. LocalRepository.loadShoppingList and saveShoppingList, and the seeds (decision 1).
3. ShoppingListController: loadList, addManualEntry, editEntry, generateSuggestions, respondToSuggestion, markBought, offerInventoryUpdate, and enter({ make }). addMissingIngredients stays a stub (Phase 5).
4. ShoppingListView on `shopping`: port Shopping Day (the Run out panel with Running low and Going out of date, the tick on picked tiles, the going-off glow, "Nothing has run out yet", the search and its chips, Make shopping list or Open my list, Scan receipt and Old receipts), with showSuggestions.
5. ShoppingListView on `list`: port My List (decision 6), with showList, showGroupedEntries, showBasketProgress and showEmptyMessage, and the delete pop-up.
6. The receipt mock printing the list (decision 7).
7. The listener helper (decision 8) and `shopping:changed`.
8. The notification seam (decision 11): notifier-contract.js, notifier-config.js, MockNotifier, NotificationService (async), the banner helper and its mount in core/app.js.
9. ExpiryAlert (every operation), the shared expiry session module, and ExpiryController: checkInventory, openAlert, keepItem, markUsed, discardAndReplenish, findRecipe (decisions 9 and 10).
10. ExpiryAlertView on `expiring`: port Use soon, with showAffectedItems, showItemActions, showFindRecipeAction and the message toast.
11. UserProfile: setExpiryAlertDays, enableNotifications, pairSmartwatch (pairHeadset stays a stub until Phase 7). The seed change (decision 13).
12. SettingsController (everything but pairHeadset) and SettingsView on `settings`: showSettings, showAlertDaysPicker, showPairingStatus, confirmReset (decisions 12 and 14). `data-motion` in core/app.js.
13. HomeController and the HomeView changes (decision 15).
14. Tests, listed in tools/tests.js. Write each area's tests with its task, not all at the end:
   - ShoppingList, ShoppingListEntry and ReplenishmentSuggestion operations, and the datapoint test for ShoppingListEntry
   - the LocalRepository round trip with entries added and removed, and loadShoppingList skipping 'done' lists
   - generateSuggestions on the seed stock (honey and lemon run out and picked; running low; going off), respondToSuggestion both ways, a family in two rows
   - addManualEntry (item, typed text, duplicates), editEntry including packCount 0, deleting the list, make with and without picks, make twice
   - markBought and the basket count
   - the list printed on a mock receipt, parsed and matched back (decision 7)
   - receipt confirmed ends the active list and leaves a draft alone; ran-out adds an entry; undo takes it off unless it is in the basket
   - the notifier contract and switch; sendPhoneAlert and sendSmartwatchAlert with the settings on and off; the failure path; the event payload
   - ExpiryAlert operations; checkInventory with no food, the alert period, food without a date, kept food, and not re-sending the same batches but sending when new ones appear
   - each Use soon action, including bin adding to the list and Undo taking it off, and findRecipe adding the pick
   - UserProfile's new operations and their limits; each SettingsController method; the reset
   - HomeController: the chip, the bubble count, the macros button hidden when tracking is off, refreshing on each event
15. Docs: CLASS-MAP; SCREEN-MAP (rows 1, 5, 6, 13 and 22, and rows 7 and 9: Shopping Day now opens them); the shopping, expiry, settings, home, inventory, ocr and receipt READMEs; a notifications README in shared/notifications/ (contract, switch, mock, events, how a real engine plugs in); and ARCHITECTURE (the notification seam, the banner, data-motion from Settings).

If you hit a stop condition from DECISIONS or DO NOT, stop there and tell me. Otherwise don't pause between tasks.

WHAT YOU MAY CHANGE IN design-system/
- screens.css: add only, following its M and N rules.
  - Each block goes under a one-line comment naming its screen, in the file's order: Shopping Day and My List with Shopping, after the Fridge blocks and before the receipt blocks; Use soon and then Settings near the end, before the specimen page. Home's additions go with the existing Home blocks.
  - Don't change existing lines.
- panpan.css: add only.
  - .pp-switch, .pp-switch-knob, .pp-banner, .pp-watch, .pp-exp-row, .pp-exp-actions, .pp-mock-row, .pp-mock, .pp-list-bubble, .pp-dot, .pp-step-row, .pp-step-btn, .pp-step-val, .pp-chip, .pp-badge, .pp-meter, .pp-confirm, .pp-confirm-btn, .pp-toast, .pp-suggest, .pp-check, .pp-card, .pp-shine-line and the pp-banner-in and pp-pop keyframes already exist, as do Home's .pp-home-chip and .pp-home-meter in screens.css. Use them before adding anything.
  - New tokens in section 1, one comment each, only for values with no token.
  - Prototype inline styles become classes (for example the locked picks' 0.45 fade, the row rules between Settings rows, the when colours on Use soon rows).
  - A style used by a second screen moves to panpan.css (M3), at the end of its section.
  - Don't change existing lines.
- icons/icons.js: only to add a missing icon (design-system rule 5). cart, list, camera, receipt, timer, done, plate, bin, cooking, kitchen and settings should already be there.
- components/: no changes, unless a Phase 1 component doesn't match bundle.js. Then fix it, add a test and report it.
- Report every CSS line you add, grouped by file and section.

DO NOT
- edit _reference/ or rewrite README.md
- create or edit any diagram (CLAUDE.md rule 16)
- add, rename or remove a diagram class, attribute or operation, or add a call between features that the diagram doesn't have. The mappings in decisions 5, 9, 12 and 14 are how this phase stays inside V4. If you need anything else (a repository method for alerts or suggestions, a makeList or unpair operation, a mock-labels flag), stop and list it.
- import one plug-in from another, or the shopping feature from the OCR feature
- build a real notification engine, a service worker or push, or add any library
- build later phases: addMissingIngredients and recipe rows on the list, Just bought, RecipeController and the cook screen (5); MacroGoalView, the daily goals, the macros chip on Home, showMacroSummary and the macroedit screen (6); headset pairing, the From TikTok shortcut, showImportShortcut and Intro (7)
- touch LocalStorageDataSource, the `SOURCES` map or the `loadSeeds?.()` call in core/app.js
- use innerHTML, or set colours, fonts, shadows or radii outside design-system/
- commit to main or push

DONE WHEN
You check (in Node and in the code):
- the design check shows 0 problems
- every test that doesn't need a page passes; list the ones that need test-runner.html
- every class you built matches its diagram entry, with nothing added
- the Phase 3 tests still pass, including the scanner contract and the receipt mock samples
- CLASS-MAP marks a class built only when every one of its methods is built, and notes what is built so far for the rest
- SCREEN-MAP shows Home (summary), Shopping Day, My List, Settings and Use soon built, and Scan receipt and Old receipts opened from Shopping Day
- the READMEs list each feature's events, collections, mocks and public API; ARCHITECTURE describes the notification seam and the banner
I check in Live Server:
- Shopping:
  - Shopping Day from Home: honey and lemon picked under Run out; the running low and going off rows; picking and unpicking; search, chips and ×
  - Make shopping list, then My List: groups, ticks, packs, ~kcal tags, the basket count; Shopping Day locked with "Open my list"
  - Scan my receipt: the new receipt lists my list's food (every third line amber); Confirm shop; the list is gone and the kitchen restocked; Back lands on Old receipts, then My List or Shopping Day
  - bin the last of a food in the kitchen: it shows up on the list; Undo takes it off
  - delete the list from My List
  - also ?device=se and reduced motion
- Use soon, alerts, Settings and Home:
  - the alert banner shortly after start, with the Mock badge; ?notify=fail shows no banner and the Home chip still shows the food
  - Home's use-soon chip and list bubble; Use soon's four actions, the message and Undo; bin adds to the list
  - Settings: every switch and the stepper; raising the alert days and going Home brings a new banner for the new food; pairing the watch and the watch face; Animations off removes the shuffle and drops; Macro tracking off hides My Macros on Home and macros on the food card; Reset demo
  - a reload puts the seed data back
- tools/test-runner.html all passing, and tools/design-check.html at 0

YOUR REPORT (once, at the end)
- what you built, and what is still a stub, with the phase that builds it
- every addition not on diagram V4 (methods, arguments, schema lines, calls between features), as a list for the V5 change list. Expect only the candidates named above; say if there are others
- every CSS line you added
- how the notification switch works, in three lines a teammate can follow (for whoever takes the notifications package)
- how the receipt mock reads the list without importing the shopping feature, and how MockEngine avoids an old list
- every assumption you made, and anything in the diagram, the prototype or these docs that looked inconsistent (at least: grouped list, addOrMerge keeping the larger pack, bin adding to the list without asking, the Undo pop-up row, the alert days default, the alert wording, the missing Preview and mock-labels controls)
