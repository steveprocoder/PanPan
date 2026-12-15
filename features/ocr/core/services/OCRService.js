/* OCRService «M» · diagram V3 · feature: ocr · status: built */
import { check } from '../engines/engine-contract.js';
import { ENGINES, OCR_ENGINE } from '../engines/ocr-config.js';

/** A picture scoring at least this is readable (the prototype's 0.5) */
export const MIN_READABLE_QUALITY = 0.5;

/**
 * Diagram: (V3: renamed from ReceiptOCRService)
 * Note on diagram: Mock engine for now. Receipt and nutrition label scanning both use it.
 *
 * Reads text through the one engine ocr-config.js names. It only turns a picture into text: parsing and matching stay
 * in the scanners.
 * new OCRService()         the engine in ocr-config.js
 * new OCRService(engine)   another one (tests)
 */
export class OCRService {
  /** -String engineName */
  engineName = null;

  #engine;

  constructor(engine = null) {
    if (!engine && !ENGINES[OCR_ENGINE]) throw new Error(`No OCR engine called '${OCR_ENGINE}' (engines/ocr-config.js)`);
    this.#engine = check(engine ?? new ENGINES[OCR_ENGINE]());
    this.engineName = this.#engine.name;
  }

  /** +readText(String imagePath) String */
  async readText(imagePath) {
    return this.#engine.readText(imagePath);
  }

  /** +imageQuality(String imagePath) float */
  async imageQuality(imagePath) {
    return this.#engine.imageQuality(imagePath);
  }

  /** +isReadable(float quality) bool */
  isReadable(quality) {
    return quality >= MIN_READABLE_QUALITY;
  }
}
