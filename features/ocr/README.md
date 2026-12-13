# OCR (master: scanners)

**Purpose.** Reading printed text with the camera. The shared core captures an image and reads it through an OCR engine (a mock for now). Each sort of paper is a **scanner** plug-in: receipts go into the inventory, nutrition labels go into a food's macros or the meal log. What was read is always shown for review before it is used.

## Screens

Scan Receipt (ReceiptScanView; the same screen in label or food mode is LabelScanView) · Receipt summary (ReceiptReviewView) · Old receipts (no view on the diagram) · the label values inside Food macros (LabelReviewView). See `SCREEN-MAP.md`.

## Diagram classes

| Where | Classes |
|---|---|
| `core/` | OCRService «M» · ScanView «V» (parent of every scanner's scan view) |
| `scanners/receipt/` | Receipt, ReceiptLine, ReceiptParser «M» · ReceiptController «C» · ReceiptScanView, ReceiptReviewView «V» |
| `scanners/nutrition-label/` | NutritionLabelParser «M» · LabelScanController «C» · LabelScanView, LabelReviewView «V» |

Helpers in `core/`: `CameraCapture.js`, `engines/MockEngine.js` (MOCK), `scanner-contract.js`, `scanners.js`.

## Public API (`index.js`)

- `scanners`: the checked scanner plug-ins (`receipt`, `nutrition-label`)
- `routes`: empty until Phase 3
- `collections`: empty until seed data is ported

## Collections owned

`receipts`, `receiptLines` (receipt). No seed files yet.

## Events

None yet.

## Mocks

The OCR engine: `core/engines/MockEngine.js` plays back each scanner's `mockSamples` like the prototype ("Receipt scanning" and "Nutrition label scanning" in the prototype's `MOCKS`). A real engine is added beside it later.

## How to add a datapoint

Add one line to the model's schema (`scanners/receipt/schema/receipt.schema.js` or `receipt-line.schema.js`).

## How to add a scanner

1. Copy `_template/` to `scanners/<id>/`.
2. Fill `scanner.js`: every field in `core/scanner-contract.js` (`id`, `icon`, `route`, `scanView`, `reviewView`, `controller`, `parse`, `mockSamples`). Its scan view extends `core/views/ScanView.js`.
3. Add one import line to `core/scanners.js` and the scanner's name to its list.

Never put scanner-specific code in `core/`.

## Status

Phase 0: every class is a stub. The contract and registry work; both scanners are registered.
