/* Helper, not on class diagram · the receipt scanner: plugs receipt scanning and review into the OCR master */
import { ReceiptScanView } from './views/ReceiptScanView.js';
import { ReceiptReviewView } from './views/ReceiptReviewView.js';
import { ReceiptController } from './controllers/ReceiptController.js';

export default {
  id: 'receipt',
  icon: 'receipt',
  route: 'scan-receipt',
  scanView: ReceiptScanView,
  reviewView: ReceiptReviewView,
  controller: ReceiptController,
  parse: (rawText) => {
    throw new Error('Not built yet: receipt scanner.parse');
  },
  mockSamples: async () => {
    throw new Error('Not built yet: receipt scanner.mockSamples');
  },
};
