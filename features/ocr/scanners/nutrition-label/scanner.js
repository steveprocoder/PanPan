/* Helper, not on class diagram · the nutrition label scanner: plugs label scanning and review into the OCR master */
import { LabelScanView } from './views/LabelScanView.js';
import { LabelReviewView } from './views/LabelReviewView.js';
import { LabelScanController } from './controllers/LabelScanController.js';

export default {
  id: 'nutrition-label',
  icon: 'macros',
  route: 'scan-label',
  scanView: LabelScanView,
  reviewView: LabelReviewView,
  controller: LabelScanController,
  parse: (rawText) => {
    throw new Error('Not built yet: nutrition-label scanner.parse');
  },
  // Phase 3, Part B builds the label samples; until then it has the right shape and no text
  mockSamples: async () => ({
    kinds: ['label', 'food'],
    text() {
      throw new Error('Not built yet: nutrition-label scanner.mockSamples');
    },
  }),
};
