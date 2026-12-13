/* LabelScanController «C» · diagram V3 · feature: ocr/nutrition-label · status: stub */
import { Controller } from '../../../../../core/base/Controller.js';

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   - - > OCRService (dependency) reads image
 *   - - > NutritionLabelParser (dependency) parses text
 *   - - > FoodCatalogue (dependency) attaches profile to food
 *   - - > MacroController (dependency) logs scanned food
 */
export class LabelScanController extends Controller {
  /** +captureLabel(String imagePath) NutritionProfile */
  captureLabel(imagePath) {
    throw new Error('Not built yet: LabelScanController.captureLabel');
  }

  /** +editValues(NutritionProfile profile) void */
  editValues(profile) {
    throw new Error('Not built yet: LabelScanController.editValues');
  }

  /** +confirmForItem(String itemId, NutritionProfile profile) bool */
  confirmForItem(itemId, profile) {
    throw new Error('Not built yet: LabelScanController.confirmForItem');
  }

  /** +logScannedFood(NutritionProfile profile, float grams, String mealType) MealLogEntry */
  logScannedFood(profile, grams, mealType) {
    throw new Error('Not built yet: LabelScanController.logScannedFood');
  }
}
