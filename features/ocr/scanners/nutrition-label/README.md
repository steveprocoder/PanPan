# Nutrition label (OCR scanner)

**Purpose.** Scan the nutrition panel on a pack (calories, protein, carbs and fat), show the values for review, then attach them to a food or log the food eaten.

## Screens

The Scan screen in label or food mode (LabelScanView) · Food macros (LabelReviewView): what one portion of a food holds, changed by hand or by its label.

## Diagram classes

NutritionLabelParser «M» · LabelScanController «C» · LabelScanView (extends ScanView), LabelReviewView «V». It creates `NutritionProfile` (macros feature).

## Plug-in object (`scanner.js`)

`id: 'nutrition-label'`, `icon: 'macros'`, `route: 'scan-label'`, `scanView: LabelScanView`, `reviewView: LabelReviewView`, `controller: LabelScanController`; `parse` reads label text into a NutritionProfile per 100 g; `mockSamples` prints the mock labels; `routes`: `scan-label` (params `{ mode: 'label' | 'food', itemId }`; Food macros opens `label`, My Macros `food`) and `macroedit` (Food macros, params `{ itemId }`; opened by the Macros button on Add or edit food and the calorie tags on My List and Receipt summary).

## Collections owned

None (its result is a NutritionProfile, owned by macros).

## Events

- `ocr:label-read` `{ mode, itemId, name, unit, servingGrams, kcalPer100g, proteinPer100g, carbohydratePer100g, fatPer100g, mock }`, after a label is read. `mode` is `label` (a food in the kitchen, `itemId` is that food; Food macros listens) or `food` (a packaged food; My Macros listens). A packaged food has a `name` and a `unit` ("bar"), and `itemId` is the food in the catalogue it is most like, for its picture, or null. A value the label didn't give is null. `mock` says the mock engine made it up.
- `macros:numbers-changed` `{ itemId }`, after Food macros saves a food's own numbers. The kitchen shows its food card again.

## Mocks

`data/mock-labels.js` is the sample text MockEngine prints. Label mode: the food's sample values per 100 g × 0.90 to 1.10 (a hash of its ids, as the prototype's `readLabel`), with the serving size under it. Food mode: the prototype's four `LABEL_FOODS` in turn, per serving. The prototype gives no weights, so their grams are assumed (60, 120, 200 and 25 g) so a per-serving label can be scaled to 100 g.

## How to add a datapoint

It has no entity model of its own. NutritionProfile's fields are in `features/macros/schema/nutrition-profile.schema.js`.

## Status

Built: scanning in Phase 3, Food macros in Phase 6.

- **NutritionLabelParser** reads the usual UK wording ("Energy 1033kJ / 247kcal", "Protein", "Carbohydrate(s)", "Fat", "per 100g", "per serving (30g)", "Serving size 30g"). A per-serving label is scaled to 100 g with the serving size. A value the label doesn't give is null (never 0), and `findMissingValues` names it (`kcalPer100g`, `proteinPer100g`, `carbohydratePer100g`, `fatPer100g`). Kilojoules alone are converted to kcal.
- **LabelScanController.captureLabel** says retake for a blurry picture and "no nutrition found" for a page with none; otherwise it announces what it read and the view goes back. **editValues** refuses a value that isn't a number from 0 up.
- **Food macros** (`services/food-numbers.js`): the portion steps by ½ (counted), 25 ml or 10 g and scales the four numbers; calories step by 10, the others by 1. **confirmForItem** makes them the food's own, used everywhere, until the app reloads: V4's LocalRepository has no operation to save them.
- **logScannedFood** works, but no screen calls it: My Macros logs a scan itself, once you have said how much.
