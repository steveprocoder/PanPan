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
  // Scan label (mode 'label' for a food in the kitchen, 'food' for a packaged food): nothing opens it until Phase 6,
  // so try it with index.html?start=scan-label (&mode=food)
  routes: [
    { name: 'scan-label', view: LabelScanView, controller: LabelScanController, params: { mode: 'label', itemId: null } },
  ],
  parse: (rawText) => new NutritionLabelParser().parse(rawText),
  mockSamples: async () => labelSamples(),
};
