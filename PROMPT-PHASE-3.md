PHASE 3: OCR (RECEIPTS AND NUTRITION LABELS)

Start in plan mode. Show me your plan before writing any files.
This phase has two parts. Build Part A, stop and report. Start Part B only when I say "Part B".

BEFORE YOU START
- `feature/phase-2-inventory` has uncommitted design system changes (the --type-* to --text-* token rename, setEmojiSource / foodSvg, slower drop timings in food-drag.js) and an untracked `Design system/PanPan 2/` folder. Don't touch them. If `git status` still shows them, stop and tell me; I'll commit or stash them first.
- Work on the branch feature/phase-3-ocr. Create it from the tip of feature/phase-2-inventory once that branch is clean. Commit in small steps as CLAUDE.md rule 17 says, starting with this file as PROMPT-PHASE-3.md. Don't push.
- Use the --text-* token names, not --type-*.
- Known data-layer issues, outside this phase (rule 12): the data source list (`SOURCES`) sits inside LocalRepository.js rather than beside config.js, and core/app.js calls `repository.source.loadSeeds?.()` on every start, which would wipe a saved source. Leave both alone; they belong to the database package (LocalStorageDataSource and `loadSeedsIfEmpty`). Mention them in your report only if Phase 3 runs into them.

READ FIRST, IN THIS ORDER
1. CLAUDE.md (it imports design-system/CLAUDE.md)
2. ARCHITECTURE.md, sections 2 to 5 and 9
3. The rules at the top of design-system/panpan.css and design-system/screens.css
4. design-system/components/CATALOGUE.md
5. CLASS-MAP.md and SCREEN-MAP.md (rows 7, 9 and 10, and the notes on ScanView, LabelScanView and LabelReviewView)
6. features/ocr/README.md, scanners/receipt/README.md, scanners/nutrition-label/README.md
7. In _reference/class-diagram/class-diagram.md, these entries:
   - OCRService, ReceiptParser, NutritionLabelParser, FoodMatchingService
   - Receipt, ReceiptLine, NutritionProfile, FoodItem, FoodCatalogue, ExpiryEstimationService
   - ScanView, ReceiptScanView, ReceiptReviewView, ReceiptHistoryView, LabelScanView, LabelReviewView
   - ReceiptController, LabelScanController, InventoryController, LocalRepository (loadReceipts, saveReceipt)
8. What Phases 1 and 2 built: core/router.js, core/app.js, core/data/LocalRepository.js, shared/catalogue/, features/ocr/core/ (the stubs and scanner-contract.js), InventoryController.addItem, ExpiryEstimationService, the food kind's search and food card parts, and the macros feature's index.js (NutritionService.forFood)
Then read the parts of _reference/prototype/ you port:
- prototype-logic.js:
  - receipts: lines 256 to 275 (lineText, printedQty, seedReceipts, fmtDate, fmtTime)
  - the MOCKS list, lines 375 to 379 (receipt and label scanning)
  - label scans: LABEL_FOODS (353 to 357) and readLabel (925 to 934)
  - receipt editing: setReceiptQty (738 to 748), addToReceipt (757 to 771), rLine and fixLine (772 to 779), confirmShop (780 to 793), hidePhoto (794 to 799)
  - the mock camera: shoot (826 to 851)
  - macroTag (857 to 860), for the "~165 kcal" tag on receipt rows
  - the render values: rc and rd (1405 to 1437), and scn (1607 to 1608)
- PanPan Prototype.dc.html: Scan Receipt (line 355), Old receipts (413), Receipt summary (440)

GOAL
- Part A: the OCR seam (engine contract, switch, MockEngine), OCRService, the camera stand-in, food matching, the receipt models, parser and seeds, and two screens: Scan receipt and Old receipts.
- Part B: Receipt summary (review, fix unsure lines, add missed food, amounts, proposed dates, the receipt photo, Confirm shop into the inventory) and the nutrition label scanner up to a parsed NutritionProfile.
- At the end, a mock scan makes a new receipt you can review, fix and confirm, and the food shows up in My Kitchen, Fridge and Cupboard, all as the prototype does.

DECISIONS ALREADY MADE (follow them; don't ask again)
1. OCR engine seam, in the same pattern as the nutrition seam (Phase 2 decision 11). Everything stays inside features/ocr/core/engines/:
   - `engine-contract.js` (helper): every engine has `name`, `async readText(imagePath) → String` (plain text, one printed line per line, in reading order) and `async imageQuality(imagePath) → number` from 0 to 1. `check(engine)` throws if one is missing.
   - `ocr-config.js` (helper): `OCR_ENGINE = 'mock'` and an `ENGINES` map, like core/data/config.js. A real engine is one new file beside MockEngine.js, one line in ENGINES and one change to the switch.
   - OCRService reads through the configured engine. `engineName` is the engine's name. `isReadable(quality)` is `quality >= 0.5`; put the 0.5 in one named constant.
   - The engine only turns an image into text. Parsing and matching stay in the scanners, so Yaksh can swap the engine without touching them.
   - The Phase 0 stubs are synchronous. Make OCRService.readText and imageQuality, MockEngine, CameraCapture.capture, and every ReceiptController and LabelScanController method that reads or saves async, and await them everywhere (CLAUDE.md rule 6 applies to engines too: a real engine is always async). isReadable and the parsers stay synchronous. The other technology stubs (AI, transcription, AR, headset, notifications) get the same change in their own phases; don't touch them now.
2. MockEngine (MOCK). It plays back the scanners' mockSamples, as the prototype's shoot() does.
   - An image path for the mock is a string such as `mock:receipt/0`, `mock:label/item-milk` or `mock:food/2`. CameraCapture's mock makes these (decision 3).
   - Receipts: the prototype builds the receipt from the shopping list, which doesn't exist until Phase 4. Until then the samples play in turn, starting with the prototype's fallback (milk, bread, eggs). Each sample is printed receipt text: a shop name line, a date and time line, one line per item (printed name, printed amount as printedQty, price), TOTAL and a card line. Port the prototype's mock rules: every third line (i % 3 === 1) comes back garbled (vowels removed, cut to 10 characters), and a CARRIER BAG line is added. Total = lines × £2.35, as the prototype does.
   - Leave one clear seam for Phase 4: a function the receipt sample builder accepts that returns the lines to print. Say in your plan where it is.
   - imageQuality is 0.9. `mock:blurry` scores 0.2, `mock:receipt/empty` prints a receipt with only non-food lines, so the retake and no-food paths can be tested.
   - Header comment says MOCK, and the README lists what it fakes.
3. CameraCapture (helper, already in core/). Phase 3 builds the prototype's stand-in only: `start(container)` shows the "camera feed" placeholder with the four corner marks and the hint, `capture()` returns a mock image path, `stop()` cleans up. A real camera (getUserMedia over HTTPS, with file upload as fallback) is Yaksh's package, milestone 1. Add a `permissionDenied` path that the mock can trigger with `?camera=denied`, so ScanView.showCameraPermissionMessage can be checked. Say how the view learns of it.
4. Confidence comes from matching, not from the engine. readText returns a String (diagram), so a line's `confidence` is FoodMatchingService's match score from 0 to 1. A line is unsure (amber) when confidence < 0.75, as in the prototype. Tune the scoring so every clean sample line scores ≥ 0.75 and every garbled one scores < 0.75, and test it on the mock samples.
5. FoodMatchingService (shared/catalogue/), all four methods:
   - normaliseName: upper case to plain words, drop amounts, prices, pack words and shop abbreviations you find in the samples (CHKN → chicken). Keep the abbreviation list as a constant.
   - matchLine: looks up learned corrections first, then FoodCatalogue.findByAlias, then FoodCatalogue.search (the prototype's lev distance). Returns the best FoodItem or null, and sets the line's confidence.
   - findIngredientCandidates(text): the best 4 FoodItems for a typed name, the same search the food form uses. Phase 5 uses it for recipe ingredients.
   - learnCorrection(printedName, itemId): kept in memory for the session, keyed by the normalised name. Saving it needs a new collection, which isn't on V4; list it as a V4 candidate and don't add it.
6. ReceiptParser:
   - parse(rawText) → Receipt with its ReceiptLines (not saved). extractLines, extractPurchaseDate and removeNonFoodLines as on the diagram. Shop name → retailerName. TOTAL → totalPrice.
   - removeNonFoodLines: lines that match no food, or match a non-food word list (BAG, CARRIER BAG, BAG FOR LIFE, SUBTOTAL, VAT, CARD, CHANGE, and the TOTAL line itself), get `foodLine: false`. The prototype keeps non-food lines on the receipt but greys them, so the Receipt keeps every printed item line and the method returns only the food ones. Say this in your report.
   - quantity and unit come from the printed amount in the item's own measure (g, ml or unit). If no amount is printed, use the item's usualPackSize.
7. Receipt and ReceiptLine:
   - Receipt.status is 'draft' or 'confirmed'. confirm() sets 'confirmed'. A confirmed receipt shows no amber lines and no dates, and can't be confirmed again (prototype).
   - The lines live in the `receiptLines` collection with `receiptId`. LocalRepository.loadReceipts() returns every Receipt with its lines, newest first. saveReceipt(receipt) writes the receipt and its lines and removes lines that were taken off.
   - Seeds: the prototype's three seed receipts (r1 to r3, 3, 10 and 17 days ago, with their times), confirmed, as `receipts.seed.js` and `receiptLines.seed.js` in scanners/receipt/data/, registered in the scanner's collections and merged by features/ocr/index.js. Ids `rcpt-1`, `line-1-01`. The BAG FOR LIFE line is foodLine false.
   - purchaseDate keeps the time of day if the schema's date type allows it. If it doesn't, stop and tell me before changing anything.
8. Proposed best-before dates (UC1 step "PanPan proposes best-before"):
   - proposeBestBefore(receipt) makes one unsaved FoodBatch per food line through ExpiryEstimationService.estimateBestBefore(item, its default place, purchaseDate). The controller holds them for the review screen. They aren't saved until Confirm shop, and leaving the screen unconfirmed drops them; reopening proposes again.
   - showBestBeforeProposal(batch) draws the date stepper on that line: a day sooner (not below today), a day later, as shortDay() shows it.
   - ReceiptLine gets no date field. If you find you need one, stop and ask.
9. Confirm shop: confirmReceipt(receipt) → int (batches added).
   - Each confirmed food line becomes a new batch through InventoryController.addItem(itemId, quantity, proposedBestBefore, the item's default place, false), imported through features/inventory/index.js. Repeat buys stay separate batches (prototype). Families that had run out are back.
   - addItem logs an 'add' transaction per batch, so each one can be undone from the history. The prototype's confirm adds nothing to the history; keep addItem's behaviour and report the difference.
   - FoodBatch.entrySource should be 'receipt'. If addItem can't set it without a new argument, leave it 'manual' and list the argument as a V4 candidate. Don't add it.
   - Emit `ocr:receipt-confirmed` { receiptId, batchCount } after saving. Phase 4 will use it to clear the shopping list (and Phase 5 for "scan what the recipe needs"); nothing listens yet.
10. Routes and navigation:
   - `scan-receipt` (ReceiptScanView), `receipts` (ReceiptHistoryView), `receipt` (ReceiptReviewView, params { receiptId }), `scan-label` (LabelScanView, params { mode: 'label' | 'food', itemId }). Plug-in scan routes keep the contract names (Phase 2 decision); receipts and receipt are the prototype keys.
   - After a receipt scan, the prototype leaves the stack as [..., receipts, receipt]: Back from the new receipt lands on Old receipts, and Back again goes to wherever the scan was opened. Plan how to do this with the router in one visible transition (for example a `replace` option on go()). Any router change gets a test and an ARCHITECTURE.md section 3 update, as in Phase 2.
   - Nothing opens the scan or Old receipts yet: Shopping Day (Phase 4) and the recipe page (Phase 5) do. Add `?start=<route>` to core/app.js (like the prototype's startScreen) so Home starts with that route on top of it. Home's buttons don't change.
11. The Mock badge (.pp-mock) shows on the scan screen and beside "What you bought" whenever OCRService.engineName is 'mock'.
12. Receipt rows show the "~N kcal" tag (macroTag) when the profile's macroTrackingEnabled is on, from NutritionService.forFood for one portion. Always with "~" until Phase 6 adds the user's own values. Tapping it logs console.info('Not built yet: macroedit').
13. Label scanning, this phase only:
   - LabelScanView (the same scan screen; title "Scan label" or "Scan food" and the hint from scn) and LabelScanController.captureLabel and editValues.
   - NutritionLabelParser: parse(rawText) → NutritionProfile per 100 g, extractServingGrams, findMissingValues (the names of the kcal, protein, carbs and fat values not found). Accept the usual UK label wording ("Energy ... kcal", "Protein", "Carbohydrate", "Fat", "per 100g", "per serving (30g)"). If a label gives only per-serving values, scale them to 100 g using the serving size.
   - Mock label text: 'label' mode prints values close to the sample database (the prototype's readLabel: the food's rough macros × 0.90 to 1.10 from a hash of its ids); 'food' mode plays LABEL_FOODS in turn.
   - After a label scan, go back and emit `ocr:label-read` { mode, itemId, servingGrams, kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g } (numbers and ids only). Phase 6 (Food macros, My Macros) listens.
   - LabelReviewView, confirmForItem and logScannedFood stay stubs: they belong to the Food macros and My Macros screens (Phase 6). Say so in the report.
14. UC1 exceptions:
   - camera denied → showCameraPermissionMessage with a button to add food by hand (`foodedit` { mode: 'add', place: 'kitchen' })
   - image not readable (isReadable false) → showRetakeMessage; the user stays on the scan screen
   - no food lines found → showNoFoodFoundMessage with the same add-by-hand button; the receipt isn't saved
   Use the prototype's gentle tone and existing classes (.pp-banner or .pp-warn). Write the wording in your plan.
15. The flash after the shutter: milk overlay for MS.quick, none when motion is reduced (prototype).

TASKS, PART A
1. The engine seam (decisions 1 and 2): engine-contract.js, ocr-config.js, MockEngine, OCRService.
2. The receipt mock samples and the scanner's mockSamples and parse fields (scanner.js), so the scanner contract still passes.
3. FoodMatchingService (decisions 4 and 5).
4. Receipt, ReceiptLine (every operation), ReceiptParser (decision 6), and the seeds (decision 7).
5. LocalRepository.loadReceipts and saveReceipt.
6. CameraCapture's stand-in (decision 3) and ScanView: showCameraPreview, showCameraPermissionMessage, showRetakeMessage.
7. ReceiptController: captureReceipt, loadReceipts, openReceipt. captureReceipt reads, checks quality, parses, matches, removes non-food, and saves the receipt as 'draft' only when it has food.
8. ReceiptScanView (route `scan-receipt`): port the Scan Receipt screen (cocoa camera panel, corner marks, hint pill, Mock badge, the 80 px shutter, flash), and showNoFoodFoundMessage.
9. ReceiptHistoryView (route `receipts`): port Old receipts (date, time · N items, total, the › mark), showReceipts and showEmptyMessage. Rows open `receipt`; until Part B that route may show a placeholder that logs console.info.
10. The `?start=` parameter and any router change (decision 10).
11. Tests, listed in tools/tests.js:
   - the engine contract and switch, isReadable, MockEngine samples (including blurry and empty)
   - normaliseName, matchLine on every sample line, the 0.75 split between clean and garbled lines, learnCorrection
   - parse, extractLines, extractPurchaseDate, removeNonFoodLines, quantities and units
   - Receipt and ReceiptLine operations, the LocalRepository round trip with lines added and removed
   - captureReceipt's three outcomes (receipt, retake, no food)
   - the datapoint test for ReceiptLine, as Phase 1 did for UserProfile
12. Docs: CLASS-MAP, SCREEN-MAP, the READMEs of ocr, receipt, nutrition-label and catalogue, and ARCHITECTURE. Fix the OCR README's "Old receipts (no view on the diagram)": V4 has ReceiptHistoryView.

STOP. Report Part A (see YOUR REPORT) and wait.

TASKS, PART B
1. ReceiptReviewView (route `receipt`), ported from Receipt summary:
   - the card: title pill = the receipt's date (fmtDate), "What you bought" with the Mock badge, the time · N items line, the rows, the search, and the Total bar
   - each row: icon, name, the ~kcal tag (decision 12), the date stepper (decision 8), and the amount stepper: steps by the item's pack, or by 1 unit, from one step up to 50 steps (setReceiptQty), through editLine and ReceiptLine.correctQuantity
   - non-food lines greyed and left out (.pp-r-row.is-nonfood)
   - highlightLowConfidenceLines: amber rows (.pp-r-row.is-low) with the "?" fix button
2. Fixing a line (showLineEditor): tapping an amber line fills the search with the matcher's best guess and shows "Which food is “PRINTED”?" with a ✕ to stop. Picking a suggestion calls ReceiptLine.assignItem and correctName, sets confidence to 1, keeps the amount if it's the same item or uses its pack otherwise (fixLine), and calls learnCorrection.
3. Adding missed food (addMissedItem → addMissedLine): the same 4 suggestions as the food form; a picked food adds a line with one pack, unless that item is already on the receipt; typed text with no match adds a greyed non-food line, as addToReceipt does. Enter picks the top suggestion; Escape clears.
4. removeLine: needed by the diagram but the prototype has no control for it. Build the method and its test, add no button, and say so.
5. Confirm shop (decision 9): the PrimaryButton with the kitchen icon, which becomes the dashed "In your kitchen" status with the pop animation (none when reduced). Every open kitchen screen refreshes on `inventory:changed`.
6. The receipt photo: "Receipt photo" button opens the tilted paper receipt over a brownie scrim (RECEIPT, the date stamp, each line's printed name and printedQty, TOTAL), tap anywhere to close, with the prototype's in and out animations (pp-receipt-in, pp-receipt-out, pp-fade, pp-fade-out) and none when reduced.
7. The label scanner (decision 13): LabelScanView on `scan-label`, NutritionLabelParser, captureLabel, editValues, the label mock samples, the event. No screen opens it until Phase 6; check it with `?start=scan-label`.
8. Tests:
   - proposals and the date stepper limits, the amount stepper limits
   - fixLine (including learnCorrection taking effect on the next scan), addMissedLine (duplicates ignored, typed text is non-food), removeLine
   - confirmReceipt: the batch count, the batches, their dates and places, the families no longer run out, confirm twice does nothing, undo of one imported batch, the event and its payload
   - NutritionLabelParser on every label sample, per-serving scaling, findMissingValues, the label mock range
9. Docs, as in Part A.

WHAT YOU MAY CHANGE IN design-system/
- screens.css: add only, following its M and N rules.
  - Each block goes under a one-line comment naming its screen, in the order the file's header gives: Scan receipt, Old receipts, Receipt summary.
  - Don't change existing lines.
- panpan.css: add only.
  - .pp-r-row, .pp-r-fix, .pp-r-q, .pp-mock, .pp-qty, .pp-step-btn, .pp-suggest, .pp-row-tag and the --cocoa, --paper, --receipt-ink, --amber-ink and --font-mono tokens already exist. Use them before adding anything.
  - New tokens in section 1, one comment each, for values with no token (for example the photo scrim and the paper's shadow).
  - The receipt photo keyframes go in section 8, each with its reduced-motion version (M7).
  - A style used by a second screen moves to panpan.css (M3), at the end of its section. The scan panel is shared by Scan receipt and Scan label, which are one screen, so it stays in screens.css.
  - Don't change existing lines.
- icons/icons.js: only to add a missing icon (design-system rule 5). receipt, camera, kitchen, done, list, timer and macros should already be there.
- components/: no changes, unless a Phase 1 component doesn't match bundle.js. Then fix it, add a test and report it.
- Report every CSS line you add, grouped by file and section.

DO NOT
- edit _reference/ or rewrite README.md
- create or edit any diagram (CLAUDE.md rule 16)
- add, rename or remove a diagram class, attribute or operation. Phase 3 needs none that I know of. If you need one (for example a date on ReceiptLine, entrySource on addItem, or a collection for learned corrections), stop and list it.
- touch the uncommitted design system changes, or commit the `Design system/` folder
- build a real camera or a real OCR engine, or add any library (Tesseract.js and the like need a group decision)
- build later phases: the shopping list and Old receipts' button on Shopping Day, clearing the list after a shop (4); "Scan what the recipe needs" and findIngredientCandidates' use in recipes (5); Food macros, My Macros, LabelReviewView, confirmForItem and logScannedFood (6)
- use innerHTML, or set colours, fonts, shadows or radii outside design-system/
- commit to main or push

DONE WHEN
You check (in Node and in the code):
- the design check shows 0 problems
- every test that doesn't need a page passes; list the ones that need test-runner.html
- every class you built matches its diagram entry, with nothing added
- the scanner contract test still passes with the real parse and mockSamples
- CLASS-MAP marks a class built only when every one of its methods is built, and notes what is built so far for the rest
- SCREEN-MAP shows scan, receipts and receipt built, and the label mode of scan built without a way in until Phase 6
- the READMEs list each feature's events, collections, mocks and public API; ARCHITECTURE describes the OCR engine seam, any router change and `?start=`
I check in Live Server:
- Part A:
  - index.html?start=scan-receipt: the scan screen against the prototype, the Mock badge, the shutter and flash
  - a scan lands on a new receipt, and Back goes to Old receipts, then Home
  - index.html?start=receipts: the three seed receipts, newest first
  - ?camera=denied, and the blurry and no-food paths (say how I trigger them)
  - also ?device=se and reduced motion
  - tools/test-runner.html all passing, and tools/design-check.html at 0
- Part B:
  - amber lines, fixing one, adding missed food, the steppers, the ~kcal tags
  - Confirm shop, then the food in My Kitchen, Fridge and Cupboard, and undo of one batch from the history
  - an old receipt opens confirmed: no dates, no amber, no Confirm
  - the receipt photo opening and closing
  - index.html?start=scan-label in both modes (the event in the console)
  - a reload puts the seed data back
  - test-runner and design-check again

YOUR REPORT (after each part)
- what you built, and what is still a stub, with the phase that builds it
- every addition not on diagram V4 (methods, arguments, schema lines, calls between features), as a list for the V5 change list. Expect none; say so if there are none.
- every CSS line you added
- how the engine switch works, in three lines a teammate can follow (for Yaksh's OCR package)
- how a scan ends up as [..., receipts, receipt] on the router
- every assumption you made, and anything in the diagram, the prototype or these docs that looked inconsistent
