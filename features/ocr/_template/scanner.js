/* Helper, not on class diagram · TEMPLATE: a new OCR scanner. Copy this folder to features/ocr/scanners/<id>/, fill every field, then add it to core/scanners.js */
// import { MyScanView } from './views/MyScanView.js';          // extends ../../../core/views/ScanView.js
// import { MyReviewView } from './views/MyReviewView.js';
// import { MyScanController } from './controllers/MyScanController.js';

export default {
  id: 'my-scanner',       // short name
  icon: 'camera',         // a PanPan.Emoji name
  route: 'scan-my-thing', // the name of its scan screen
  scanView: null,         // its scan view class
  reviewView: null,       // its review view class
  controller: null,       // its controller class
  parse: (rawText) => null,          // OCR text to a structured result
  mockSamples: async () => [],       // the mock scans MockEngine plays back
};
