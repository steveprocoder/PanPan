/* Helper, not on class diagram · the OCR engine contract: what every engine (the mock today, a real one later) provides; check(engine) throws if something is missing */

/**
 * @typedef {Object} OCREngine
 * @property {string} name                                         the engine's name, shown as OCRService.engineName ('mock')
 * @property {(imagePath: string) => Promise<string>} readText      the printed text of the image: plain text, one printed line per line, in reading order
 * @property {(imagePath: string) => Promise<number>} imageQuality  how readable the image is, from 0 to 1
 *
 * An engine only turns an image into text. Parsing and matching stay in the scanners, so an engine can be swapped
 * without touching them. Every engine is async, as a real one always is (CLAUDE.md rule 6).
 *
 * To add a real engine: a new file beside MockEngine.js that follows this contract, one line in ENGINES in ocr-config.js,
 * and its name in OCR_ENGINE there.
 */
export function check(engine) {
  if (typeof engine?.name !== 'string' || !engine.name) throw new Error('An OCR engine needs a name');
  for (const method of ['readText', 'imageQuality']) {
    if (typeof engine[method] !== 'function') throw new Error(`OCR engine '${engine.name}' needs ${method}()`);
  }
  return engine;
}
