/* Helper, not on class diagram · the receipt scanner: plugs receipt scanning and review into the OCR master */
import { ReceiptScanView } from './views/ReceiptScanView.js';
import { ReceiptReviewView } from './views/ReceiptReviewView.js';
import { ReceiptHistoryView } from './views/ReceiptHistoryView.js';
import { ReceiptController } from './controllers/ReceiptController.js';
import { ReceiptParser } from './services/ReceiptParser.js';
import { listLines } from './data/list-lines.js';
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
  // Scan receipt keeps the contract's route name; Old receipts and Receipt summary use the prototype's keys (SCREEN-MAP.md)
  routes: [
    { name: 'scan-receipt', view: ReceiptScanView, controller: ReceiptController, params: { screen: 'scan' } },
    { name: 'receipts', view: ReceiptHistoryView, controller: ReceiptController, params: { screen: 'history' } },
    { name: 'receipt', view: ReceiptReviewView, controller: ReceiptController, params: { screen: 'review' } },
  ],
  parse: (rawText) => new ReceiptParser().parse(rawText),
  collections: {
    receipts: { model: Receipt, seed: () => import('./data/receipts.seed.js') },
    receiptLines: { model: ReceiptLine, seed: () => import('./data/receiptLines.seed.js') },
  },
  mockSamples: async () => receiptSamples({ linesToPrint: () => listLines() }),   // the mock receipt prints the shopping list
};
