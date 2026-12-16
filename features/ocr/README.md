# OCR (master: scanners)

**Purpose.** Reading printed text with the camera. The shared core captures an image and reads it through an OCR engine (a mock for now). Each sort of paper is a **scanner** plug-in: receipts go into the inventory, nutrition labels go into a food's macros or the meal log. What was read is always shown for review before it is used.

## Screens

Scan Receipt (ReceiptScanView; the same screen in label or food mode is LabelScanView) · Receipt summary (ReceiptReviewView) · Old receipts (ReceiptHistoryView) · the label values inside Food macros (LabelReviewView). See `SCREEN-MAP.md`.

## Diagram classes

| Where | Classes |
|---|---|
| `core/` | OCRService «M» · ScanView «V» (parent of every scanner's scan view) |
| `scanners/receipt/` | Receipt, ReceiptLine, ReceiptParser «M» · ReceiptController «C» · ReceiptScanView, ReceiptReviewView, ReceiptHistoryView «V» |
| `scanners/nutrition-label/` | NutritionLabelParser «M» · LabelScanController «C» · LabelScanView, LabelReviewView «V» |

Imports from other features: `features/inventory/index.js` (`InventoryController`, `ExpiryEstimationService`, `FoodBatch`, `foodName`, `shortDay`, `fmtAmt`) and `features/macros/index.js` (`NutritionService`, `NutritionProfile`).

Helpers in `core/`: `CameraCapture.js` (MOCK stand-in), `motion.js`, `views/scan-message.js`, `engines/engine-contract.js`, `engines/ocr-config.js`, `engines/MockEngine.js` (MOCK), `scanner-contract.js`, `scanners.js`.

## Public API (`index.js`)

- `scanners`: the checked scanner plug-ins (`receipt`, `nutrition-label`)
- `routes`: each scanner's routes: `scan-receipt`, `receipts`, `receipt` (params `{ receiptId }`), `scan-label` (params `{ mode: 'label' | 'food', itemId }`)
- `collections`: each scanner's: `receipts`, `receiptLines`

## Collections owned

`receipts`, `receiptLines` (receipt), seeded with the prototype's three old receipts.

## Events

On `core/event-bus.js`. Payloads carry ids and numbers only.

| Event | Payload | When |
|---|---|---|
| `ocr:receipt-confirmed` | `{ receiptId, batchCount }` | Confirm shop has put the receipt's food in the kitchen and saved the receipt. The shopping feature ends an active list on it; Phase 5 uses it for "scan what the recipe needs" |
| `ocr:label-read` | `{ mode, itemId, servingGrams, kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g }` | a nutrition label was read (or its values corrected): `mode` is `label` or `food`, `itemId` the food scanned for (null in food mode), a value the label didn't give is null. Phase 6 (Food macros, My Macros) listens |

It listens for nothing. It calls `inventory:changed` indirectly: every batch added by Confirm shop comes through `InventoryController.addItem`, which emits it.

## The engine switch

1. `OCRService` reads through the engine named by `OCR_ENGINE` in `core/engines/ocr-config.js`.
2. An engine has `name`, `async readText(imagePath)` and `async imageQuality(imagePath)` (`engine-contract.js`).
3. To add a real one: a new file beside `MockEngine.js`, one line in `ENGINES`, and change `OCR_ENGINE`.

## Mocks

- **The OCR engine:** `core/engines/MockEngine.js` plays back each scanner's `mockSamples` like the prototype's `shoot()`. It keeps a scanner's samples, but asks for their text on every reading, so a receipt always prints the list as it is now. It prints made-up receipt text (every third line garbled, a carrier bag added, £2.35 a line) and scores every picture 0.9, except `mock:blurry` (0.2).
- **Nutrition labels:** `scanners/nutrition-label/data/mock-labels.js` prints a food's label as its sample values × 0.90 to 1.10 (a hash of its ids, as the prototype's `readLabel`), and plays four packaged foods in turn for Scan food. Their weights are assumed: the prototype gives none.
- **The camera:** `core/CameraCapture.js` shows a "camera feed" placeholder and hands out made-up picture paths (`mock:receipt/<n>`). A real camera (getUserMedia over HTTPS, with a file upload as the fallback) is Yaksh's package.
- Page address switches for trying the exits: `?camera=denied`, `?scan=blurry`, `?scan=nofood`.
- Shopping Day opens `scan-receipt` and `receipts`, and My List opens `scan-receipt`. `scan-label` has no way in until Phase 6: use `index.html?start=scan-label`.

## How to add a datapoint

Add one line to the model's schema (`scanners/receipt/schema/receipt.schema.js` or `receipt-line.schema.js`).

## How to add a scanner

1. Copy `_template/` to `scanners/<id>/`.
2. Fill `scanner.js`: every field in `core/scanner-contract.js` (`id`, `icon`, `route`, `scanView`, `reviewView`, `controller`, `parse`, `mockSamples`). Its scan view extends `core/views/ScanView.js`.
3. Add one import line to `core/scanners.js` and the scanner's name to its list.

Never put scanner-specific code in `core/`.

## Status

Phase 3 is built: a mock scan makes a draft receipt you can review, fix, add to and confirm into the kitchen; Old receipts lists the past ones; the nutrition label scanner reads a label into a NutritionProfile and announces it. Still stubs: LabelScanController's `confirmForItem` and `logScannedFood`, and LabelReviewView, which belong to Food macros and My Macros (Phase 6).
