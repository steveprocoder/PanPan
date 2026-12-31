/* Helper, not on class diagram · the nutrition label scanner: plugs label scanning and review into the OCR master */
import { LabelScanView } from './views/LabelScanView.js';
import { LabelReviewView } from './views/LabelReviewView.js';
import { LabelScanController } from './controllers/LabelScanController.js';
import { NutritionLabelParser } from './services/NutritionLabelParser.js';
import { labelSamples } from './data/mock-labels.js';

export default {
  id: 'nutrition-label',
  icon: 'macros',
  route: 'scan-label',
  scanView: LabelScanView,
  reviewView: LabelReviewView,
  controller: LabelScanController,
  // scan-label: Scan label (mode 'label', from Food macros) and Scan food (mode 'food', from My Macros). macroedit: Food macros, for the food
  // in itemId (the prototype's own first one if none is given: index.html?start=macroedit)
  routes: [
    { name: 'scan-label', view: LabelScanView, controller: LabelScanController, params: { mode: 'label', itemId: null } },
    { name: 'macroedit', view: LabelReviewView, controller: LabelScanController, params: { mode: 'review', itemId: 'item-chicken-breast' } },
  ],
  parse: (rawText) => new NutritionLabelParser().parse(rawText),
  mockSamples: async () => labelSamples(),
};
