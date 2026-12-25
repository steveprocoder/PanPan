/* Helper, not on class diagram · which OCR engine OCRService reads through, and which camera CameraCapture uses: one change here (CHOSEN_ENGINE) */
import { MockEngine } from './MockEngine.js';
import { VisionEngine } from './VisionEngine.js';
import { TesseractEngine } from './TesseractEngine.js';
import { FallbackEngine } from './FallbackEngine.js';

/**
 * The shared server's OCR route. PROPOSED contract, to confirm with whoever owns the server:
 *   POST url, multipart form with one field 'image' (a JPEG)  ->  200 { "text": "<plain text, one printed line per line, in reading order>" }
 * The server holds the model's API key and its prompt; the app never sees them. The prompt should ask for every printed line
 * as printed (no corrections, no added £), each item's name and price kept on one line.
 */
export const VISION = {
  url: '/api/ocr/read',
  timeoutMs: 15000, // then Tesseract.js takes over
  maxSide: 2000,    // px, longest side of the JPEG that is sent
};

/** Self-hosted Tesseract.js: every file is served by the app, nothing is fetched from a CDN. */
export const TESSERACT = {
  moduleUrl: '/vendor/tesseract/tesseract.esm.min.js', // from node_modules/tesseract.js/dist/
  workerPath: '/vendor/tesseract/worker.min.js',       // from node_modules/tesseract.js/dist/
  corePath: '/vendor/tesseract/core/',                 // every tesseract-core*.wasm.js from node_modules/tesseract.js-core/
  langPath: '/vendor/tesseract/lang/',                 // eng.traineddata.gz
  lang: 'eng',
};

/** The engine for each name. OCRService builds it with `new ENGINES[name]()`, so a configured engine is wrapped. */
export const ENGINES = {
  mock: MockEngine,
  vision: configured(() => new FallbackEngine('vision', [new VisionEngine(VISION), new TesseractEngine(TESSERACT)])),
  tesseract: configured(() => new TesseractEngine(TESSERACT)),
};

/**
 * THE SWITCH.
 *   'mock'       MockEngine and the mock camera (plays back each scanner's mockSamples)
 *   'vision'     the real camera; the AI vision model through the shared server, Tesseract.js when offline or the server fails
 *   'tesseract'  the real camera; Tesseract.js only (fully offline)
 * Stays 'mock' until the fixtures pass (tests/fixture-check.js): the receipt scanner's screen tests expect the mock camera.
 */
const CHOSEN_ENGINE = 'mock';

/** The engine in use: CHOSEN_ENGINE, unless the page address asks for another (?ocr=vision), to try a real engine on a phone without a commit */
export const OCR_ENGINE = engineAsked() ?? CHOSEN_ENGINE;

function engineAsked() {
  const name = new URLSearchParams(globalThis.location?.search ?? '').get('ocr');
  return name && Object.hasOwn(ENGINES, name) ? name : null;
}

/** A constructor that hands back a ready-made engine: `new` returns the object the function returns. */
function configured(make) {
  return function ConfiguredEngine() { return make(); };
}