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

None emitted yet. Part B emits `ocr:receipt-confirmed` { receiptId, batchCount }.

## Mocks

`data/mock-receipts.js` is the sample text MockEngine prints. The shop line, a date line, `NAME  AMOUNT  £2.35` per item, TOTAL and a card line; every third item garbled. `linesToPrint` there is where Phase 4 passes the shopping list.

## How to add a datapoint

Add one line to `schema/receipt.schema.js` or `schema/receipt-line.schema.js`.

## Status

Phase 3, Part A: scanning (`captureReceipt`), matching, Old receipts and the seeds are built. A scan has three outcomes: a draft receipt, a retake message (picture under 0.5 quality), or a no-food message (nothing saved). The receipt screen is a placeholder; editing lines, proposed dates and Confirm shop come in Part B.

- `removeNonFoodLines` marks lines with no food, or a non-food word (bag, subtotal, card ...), `foodLine: false` and returns only the food ones. The Receipt keeps every printed line, so the screen can grey them as the prototype does.
- `purchaseDate` is a date, so no time of day is kept or shown.
