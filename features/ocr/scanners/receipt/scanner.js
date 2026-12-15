/* Helper, not on class diagram · the receipt scanner: plugs receipt scanning and review into the OCR master */
import { ReceiptScanView } from './views/ReceiptScanView.js';
import { ReceiptReviewView } from './views/ReceiptReviewView.js';
import { ReceiptController } from './controllers/ReceiptController.js';
import { ReceiptParser } from './services/ReceiptParser.js';
import { receiptSamples } from './data/mock-receipts.js';
import { Receipt } from './models/Receipt.js';
import { ReceiptLine } from './models/ReceiptLine.js';

export default {
  id: 'receipt',
  icon: 'receipt',
  route: 'scan-receipt',
  scanView: ReceiptScanView,
  reviewView: ReceiptReviewView,
  controller: ReceiptController,
  parse: (rawText) => new ReceiptParser().parse(rawText),
  collections: {
    receipts: { model: Receipt, seed: () => import('./data/receipts.seed.js') },
    receiptLines: { model: ReceiptLine, seed: () => import('./data/receiptLines.seed.js') },
  },
  mockSamples: async () => receiptSamples(),   // Phase 4: receiptSamples({ linesToPrint }) prints the shopping list
};
