/* Helper, not on class diagram · reads through the first engine that works: the vision model first, Tesseract.js when it is offline or fails */
import { check } from './engine-contract.js';

/**
 * An engine is skipped when its `available` is false, and passed over when it throws. When every engine fails the
 * picture has no text (''), so the scanner treats it like an unreadable photo. lastUsed says which engine read the last one.
 *
 * new FallbackEngine(name, [engine, ...], { log })
 */
export class FallbackEngine {
  name;
  lastUsed = null;
  #engines;
  #log;

  constructor(name, engines, { log = (...args) => console.warn(...args) } = {}) {
    this.name = name;
    this.#engines = engines.map(check);
    this.#log = log;
  }

  async readText(imagePath) {
    for (const engine of this.#engines) {
      if (engine.available === false) continue;
      try {
        const text = await engine.readText(imagePath);
        this.lastUsed = engine.name;
        return text;
      } catch (error) {
        this.#log(`OCR engine '${engine.name}' failed; trying the next one.`, error);
      }
    }
    this.lastUsed = null;
    return '';
  }

  async imageQuality(imagePath) {
    for (const engine of this.#engines) {
      try {
        return await engine.imageQuality(imagePath);
      } catch (error) {
        this.#log(`OCR engine '${engine.name}' could not score the photo.`, error);
      }
    }
    return 0;
  }
}
