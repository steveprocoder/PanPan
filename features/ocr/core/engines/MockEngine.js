/* Helper, not on class diagram · MOCK OCR engine: plays back each scanner's mockSamples like the prototype's shoot() and readLabel(), until a real engine is added beside it (Phase 3) */

/** How readable a mock picture is, from 0 to 1 */
const QUALITY = 0.9;
/** The quality of the blurry test picture (mock:blurry), so the retake path can be tried */
const BLURRY_QUALITY = 0.2;
/** The mock path of a picture: 'mock:<kind>/<rest>', or 'mock:blurry' */
const PATH = /^mock:([a-z]+)(?:\/(.*))?$/;

/**
 * What it fakes (listed in the OCR README): the camera picture is only a path such as 'mock:receipt/0', 'mock:label/item-milk',
 * 'mock:food/2' or 'mock:blurry', and the text is canned: each scanner's mockSamples() gives { kinds, text(rest) } for the
 * paths of its kinds. Every picture scores 0.9, except 'mock:blurry' (0.2).
 */
export class MockEngine {
  name = 'mock';

  #samples = null;

  /** The printed text of a mock picture. An unknown or blurry picture has no text. */
  async readText(imagePath) {
    const [, kind, rest] = PATH.exec(String(imagePath)) ?? [];
    if (!kind || kind === 'blurry') return '';
    const sample = (await this.#all()).find((s) => s.kinds.includes(kind));
    return sample ? String(await sample.text(rest ?? '', kind)) : '';
  }

  /** 0.9 for any picture, 0.2 for 'mock:blurry' */
  async imageQuality(imagePath) {
    return /^mock:blurry\b/.test(String(imagePath)) ? BLURRY_QUALITY : QUALITY;
  }

  /** Every scanner's samples. Imported here, not at the top: the scanners import OCRService, which imports this engine. */
  async #all() {
    if (!this.#samples) {
      const { scanners } = await import('../scanners.js');
      this.#samples = await Promise.all(scanners.map((scanner) => scanner.mockSamples()));
    }
    return this.#samples;
  }
}
