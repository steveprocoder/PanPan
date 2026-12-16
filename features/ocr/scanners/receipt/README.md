# Receipt (OCR scanner)

**Purpose.** Scan a shopping receipt, match each line to a food, propose best-before dates, let the user fix unsure lines, then put only the confirmed lines into the inventory. Old receipts can be opened again.

## Screens

Scan Receipt (ReceiptScanView) · Receipt summary (ReceiptReviewView) · Old receipts (ReceiptHistoryView).

## Diagram classes

Receipt, ReceiptLine, ReceiptParser «M» · ReceiptController «C» · ReceiptScanView (extends ScanView), ReceiptReviewView, ReceiptHistoryView «V».

## Plug-in object (`scanner.js`)

`id: 'receipt'`, `icon: 'receipt'`, `route: 'scan-receipt'`, `scanView: ReceiptScanView`, `reviewView: ReceiptReviewView`, `controller: ReceiptController`; `parse` reads receipt text into a Receipt; `mockSamples` prints the mock receipts; `collections` and `routes` (`scan-receipt`, `receipts`, `receipt`).

## Collections owned

`receipts`, `receiptLines`, seeded by `data/receipts.seed.js` and `data/receiptLines.seed.js` (the three old receipts, confirmed). A Receipt keeps its lines in memory; they are stored in `receiptLines` with `receiptId`.

## Events

`ocr:receipt-confirmed` `{ receiptId, batchCount }`, after Confirm shop has saved. Nothing listens yet (Phase 4 clears the shopping list; Phase 5 uses it for "scan what the recipe needs").

## Mocks

`data/mock-receipts.js` is the sample text MockEngine prints. The shop line, a date line, `NAME  AMOUNT  £2.35` per item, TOTAL and a card line; every third item garbled. `linesToPrint` there is where Phase 4 passes the shopping list.

## How to add a datapoint

Add one line to `schema/receipt.schema.js` or `schema/receipt-line.schema.js`.

## Status

Phase 3 is built.

- **A scan** has three outcomes: a draft receipt, a retake message (picture under 0.5 quality), or a no-food message (nothing saved).
- **Receipt summary** shows each line with its picture, name, `~kcal` tag (always with `~`, from `NutritionService.forFood` for one portion, while macro tracking is on) and amount stepper (a pack, or 1 unit, at a time, from one step to 50). A draft also shows a proposed best-before date per food line (a day sooner, not before today, or later) and amber lines (confidence under 0.75) with a `?` to fix them.
- **Fixing a line:** tap the amber line; the search fills with the scan's guess (its family's name). The food you pick replaces it (its pack, or the same amount if it is the same food), the line is sure, and `FoodMatchingService.learnCorrection` remembers it for the session.
- **Missed food:** the same 4 suggestions as the food form; a picked food adds one pack (once); typed words with no match add a greyed non-food note. Enter takes the top suggestion, Escape clears.
- **Proposed dates** are unsaved `FoodBatch`es (`prop-<lineId>`) held by the controller until Confirm shop. Leaving the receipt unconfirmed drops them.
- **Confirm shop** adds each confirmed food line through `InventoryController.addItem` (the item's usual place, the proposed date, not opened). Repeat buys stay separate batches, and each is a history entry that can be undone. The difference from the prototype: it logs an `add` transaction for each batch. `entrySource` stays `manual` (`addItem` has no argument for it: V4 candidate).
- An old receipt opens confirmed: no dates, no amber lines, no Confirm shop.
- `removeLine` is built and tested, with no button on any screen.

- `removeNonFoodLines` marks lines with no food, or a non-food word (bag, subtotal, card ...), `foodLine: false` and returns only the food ones. The Receipt keeps every printed line, so the screen can grey them as the prototype does.
- `purchaseDate` is a date, so no time of day is kept or shown.
