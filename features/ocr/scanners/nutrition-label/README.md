# Nutrition label (OCR scanner)

**Purpose.** Scan the nutrition panel on a pack (calories, protein, carbs and fat), show the values for review, then attach them to a food or log the food eaten.

## Screens

The Scan screen in label or food mode (LabelScanView) · the values shown inside Food macros (LabelReviewView).

## Diagram classes

NutritionLabelParser «M» · LabelScanController «C» · LabelScanView (extends ScanView), LabelReviewView «V». It creates `NutritionProfile` (macros feature).

## Plug-in object (`scanner.js`)

`id: 'nutrition-label'`, `icon: 'macros'`, `route: 'scan-label'`, `scanView: LabelScanView`, `reviewView: LabelReviewView`, `controller: LabelScanController`; `parse` and `mockSamples` are stubs until Phase 3.

## Collections owned

None (its result is a NutritionProfile, owned by macros).

## Events

None yet.

## Mocks

Uses the OCR master's MockEngine (Phase 3).

## How to add a datapoint

It has no entity model of its own. NutritionProfile's fields are in `features/macros/schema/nutrition-profile.schema.js`.

## Status

Phase 0: stubs.
