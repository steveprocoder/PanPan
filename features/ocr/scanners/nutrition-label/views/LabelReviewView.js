/* LabelReviewView «V» · diagram V3 · feature: ocr/nutrition-label · status: stub */
import { View } from '../../../../../core/base/View.js';

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   ───> LabelScanController (association) reviews and confirms
 */
export class LabelReviewView extends View {
  /** +showValues(NutritionProfile profile) void */
  showValues(profile) {
    throw new Error('Not built yet: LabelReviewView.showValues');
  }

  /** +highlightMissingValues(List<String> fields) void */
  highlightMissingValues(fields) {
    throw new Error('Not built yet: LabelReviewView.highlightMissingValues');
  }

  /** +showServingSize(float grams) void */
  showServingSize(grams) {
    throw new Error('Not built yet: LabelReviewView.showServingSize');
  }
}
