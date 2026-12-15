# Receipt (OCR scanner)

**Purpose.** Scan a shopping receipt, match each line to a food, propose best-before dates, let the user fix unsure lines, then put only the confirmed lines into the inventory. Old receipts can be opened again.

## Screens

Scan Receipt (ReceiptScanView) · Receipt summary (ReceiptReviewView) · Old receipts (ReceiptHistoryView).

## Diagram classes

Receipt, ReceiptLine, ReceiptParser «M» · ReceiptController «C» · ReceiptScanView (extends ScanView), ReceiptReviewView, ReceiptHistoryView «V».

## Plug-in object (`scanner.js`)

`id: 'receipt'`, `icon: 'receipt'`, `route: 'scan-receipt'`, `scanView: ReceiptScanView`, `reviewView: ReceiptReviewView`, `controller: ReceiptController`; `parse` and `mockSamples` are stubs until Phase 3.

## Collections owned

`receipts`, `receiptLines`. No seed file yet.

## Events

None yet.

## Mocks

Uses the OCR master's MockEngine (Phase 3).

## How to add a datapoint

Add one line to `schema/receipt.schema.js` or `schema/receipt-line.schema.js`.

## Status

Phase 0: stubs.
