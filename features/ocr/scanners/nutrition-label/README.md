# Nutrition label (OCR scanner)

**Purpose.** Scan the nutrition panel on a pack (calories, protein, carbs and fat), show the values for review, then attach them to a food or log the food eaten.

## Screens

The Scan screen in label or food mode (LabelScanView) · the values shown inside Food macros (LabelReviewView).

## Diagram classes

NutritionLabelParser «M» · LabelScanController «C» · LabelScanView (extends ScanView), LabelReviewView «V». It creates `NutritionProfile` (macros feature).

## Plug-in object (`scanner.js`)

`id: 'nutrition-label'`, `icon: 'macros'`, `route: 'scan-label'`, `scanView: LabelScanView`, `reviewView: LabelReviewView`, `controller: LabelScanController`; `parse` reads label text into a NutritionProfile per 100 g; `mockSamples` prints the mock labels; `routes`: `scan-label` (params `{ mode: 'label' | 'food', itemId }`). Nothing opens it until Phase 6: try `index.html?start=scan-label` or `index.html?start=scan-label&mode=food`.

## Collections owned

None (its result is a NutritionProfile, owned by macros).

## Events

`ocr:label-read` `{ mode, itemId, servingGrams, kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g }`, after a label is read (and again after `editValues`). `mode` is `label` (a food in the kitchen, `itemId` is that food) or `food` (a packaged food, `itemId` null); a value the label didn't give is null. Nothing listens until Phase 6.

## Mocks

`data/mock-labels.js` is the sample text MockEngine prints. Label mode: the food's sample values per 100 g × 0.90 to 1.10 (a hash of its ids, as the prototype's `readLabel`), with the serving size under it. Food mode: the prototype's four `LABEL_FOODS` in turn, per serving. The prototype gives no weights, so their grams are assumed (60, 120, 200 and 25 g) so a per-serving label can be scaled to 100 g.

## How to add a datapoint

It has no entity model of its own. NutritionProfile's fields are in `features/macros/schema/nutrition-profile.schema.js`.

## Status

Phase 3 is built except what belongs to Phase 6: LabelReviewView, `confirmForItem` and `logScannedFood`.

- **NutritionLabelParser** reads the usual UK wording ("Energy 1033kJ / 247kcal", "Protein", "Carbohydrate(s)", "Fat", "per 100g", "per serving (30g)", "Serving size 30g"). A per-serving label is scaled to 100 g with the serving size. A value the label doesn't give is null (never 0), and `findMissingValues` names it (`kcalPer100g`, `proteinPer100g`, `carbohydratePer100g`, `fatPer100g`). Kilojoules alone are converted to kcal.
- **LabelScanController.captureLabel** says retake for a blurry picture and "no nutrition found" for a page with none; otherwise it announces what it read and the view goes back. **editValues** refuses a value that isn't a number from 0 up, and announces the corrected label.
- The event has no product name: Phase 6's Scan food will need one.
