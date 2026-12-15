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

Helpers in `core/`: `CameraCapture.js` (MOCK stand-in), `motion.js`, `views/scan-message.js`, `engines/engine-contract.js`, `engines/ocr-config.js`, `engines/MockEngine.js` (MOCK), `scanner-contract.js`, `scanners.js`.

## Public API (`index.js`)

- `scanners`: the checked scanner plug-ins (`receipt`, `nutrition-label`)
- `routes`: each scanner's routes: `scan-receipt`, `receipts`, `receipt` (`scan-label` comes in Part B)
- `collections`: each scanner's: `receipts`, `receiptLines`

## Collections owned

`receipts`, `receiptLines` (receipt), seeded with the prototype's three old receipts.

## Events

None emitted yet. Part B emits `ocr:receipt-confirmed` and `ocr:label-read`.

## The engine switch

1. `OCRService` reads through the engine named by `OCR_ENGINE` in `core/engines/ocr-config.js`.
2. An engine has `name`, `async readText(imagePath)` and `async imageQuality(imagePath)` (`engine-contract.js`).
3. To add a real one: a new file beside `MockEngine.js`, one line in `ENGINES`, and change `OCR_ENGINE`.

## Mocks

- **The OCR engine:** `core/engines/MockEngine.js` plays back each scanner's `mockSamples` like the prototype's `shoot()`. It prints made-up receipt text (every third line garbled, a carrier bag added, £2.35 a line) and scores every picture 0.9, except `mock:blurry` (0.2).
- **The camera:** `core/CameraCapture.js` shows a "camera feed" placeholder and hands out made-up picture paths (`mock:receipt/<n>`). A real camera (getUserMedia over HTTPS, with a file upload as the fallback) is Yaksh's package.
- Page address switches for trying the exits: `?camera=denied`, `?scan=blurry`, `?scan=nofood`.
- Screens open with `?start=<route>` (for example `index.html?start=scan-receipt`) because nothing opens them yet.

## How to add a datapoint

Add one line to the model's schema (`scanners/receipt/schema/receipt.schema.js` or `receipt-line.schema.js`).

## How to add a scanner

1. Copy `_template/` to `scanners/<id>/`.
2. Fill `scanner.js`: every field in `core/scanner-contract.js` (`id`, `icon`, `route`, `scanView`, `reviewView`, `controller`, `parse`, `mockSamples`). Its scan view extends `core/views/ScanView.js`.
3. Add one import line to `core/scanners.js` and the scanner's name to its list.

Never put scanner-specific code in `core/`.

## Status

Phase 3, Part A: OCRService, MockEngine, ScanView, ReceiptScanView, ReceiptHistoryView, Receipt, ReceiptLine and ReceiptParser are built, and ReceiptController can capture, load and open receipts. ReceiptReviewView is a placeholder and the nutrition label scanner is still a stub (Part B).
