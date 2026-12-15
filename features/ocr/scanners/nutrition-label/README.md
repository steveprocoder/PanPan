# Nutrition label (OCR scanner)

**Purpose.** Scan the nutrition panel on a pack (calories, protein, carbs and fat), show the values for review, then attach them to a food or log the food eaten.

## Screens

The Scan screen in label or food mode (LabelScanView) · the values shown inside Food macros (LabelReviewView).

## Diagram classes

NutritionLabelParser «M» · LabelScanController «C» · LabelScanView (extends ScanView), LabelReviewView «V». It creates `NutritionProfile` (macros feature).

## Plug-in object (`scanner.js`)

`id: 'nutrition-label'`, `icon: 'macros'`, `route: 'scan-label'`, `scanView: LabelScanView`, `reviewView: LabelReviewView`, `controller: LabelScanController`; `parse` is a stub; `mockSamples` returns a valid shape whose `text()` throws "Not built yet" (Part B builds both).

## Collections owned

None (its result is a NutritionProfile, owned by macros).

## Events

None yet.

## Mocks

Will use the OCR master's MockEngine (Part B).

## How to add a datapoint

It has no entity model of its own. NutritionProfile's fields are in `features/macros/schema/nutrition-profile.schema.js`.

## Status

Phase 3 Part A: still stubs. Part B builds NutritionLabelParser, LabelScanView and LabelScanController (`captureLabel`, `editValues`); LabelReviewView, `confirmForItem` and `logScannedFood` belong to Phase 6.
