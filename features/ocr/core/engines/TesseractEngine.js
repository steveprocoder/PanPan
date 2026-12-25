/* Helper, not on class diagram · REAL OCR engine, offline: self-hosted Tesseract.js (file locations in ocr-config.js) */
import { canvasToBlob, drawScaled, grayPixels, loadImage } from './image-source.js';
import { measureQuality } from './image-quality.js';
import { normalizeText } from './ocr-text.js';

/** Tesseract reads small print best with a photo of about this size (px, longest side) */
const READ_SIDE = 2000;
/**
 * Page segmentation 4 (one column of text of varying sizes) keeps a receipt's name and price on one line;
 * preserve_interword_spaces keeps the gap between them.
 */
const PARAMETERS = { tessedit_pageseg_mode: '4', preserve_interword_spaces: '1', user_defined_dpi: '300' };

/**
 * Tesseract.js is only downloaded (from the app's own server) the first time a picture is read, so the mock and the
 * vision engine never pay for it. One worker is kept for the session.
 *
 * new TesseractEngine({ moduleUrl, workerPath, corePath, langPath, lang })
 */
export class TesseractEngine {
  name = 'tesseract';
  #options;
  #worker = null;

  constructor(options = {}) {
    this.#options = options;
  }

  async readText(imagePath) {
    const picture = await prepare(await loadImage(imagePath));
    const worker = await this.#ready();
    const { data } = await worker.recognize(picture);
    return normalizeText(data.text);
  }

  async imageQuality(imagePath) {
    return measureQuality(imagePath);
  }

  /** Free the worker (e.g. when leaving the scan screens for good) */
  async terminate() {
    const worker = await this.#worker?.catch(() => null);
    this.#worker = null;
    await worker?.terminate();
  }

  #ready() {
    this.#worker ??= (async () => {
      const { moduleUrl, workerPath, corePath, langPath, lang = 'eng' } = this.#options;
      const module = await import(/* @vite-ignore */ moduleUrl);
      const Tesseract = module.default ?? module;
      const worker = await Tesseract.createWorker(lang, 1, { workerPath, corePath, langPath });
      await worker.setParameters(PARAMETERS);
      return worker;
    })();
    this.#worker.catch(() => { this.#worker = null; });
    return this.#worker;
  }
}

/** Grey, about READ_SIDE px, contrast stretched (the darkest 1% black, the lightest 1% white); Tesseract does its own thresholding. */
async function prepare(image) {
  const { canvas, ctx, width, height } = drawScaled(image, READ_SIDE, READ_SIDE);
  const gray = grayPixels(ctx, width, height);
  const counts = new Uint32Array(256);
  for (const v of gray) counts[v]++;
  const [low, high] = [percentile(counts, gray.length, 0.01), percentile(counts, gray.length, 0.99)];
  const range = Math.max(1, high - low);
  const pixels = ctx.getImageData(0, 0, width, height);
  for (let i = 0; i < gray.length; i++) {
    const v = Math.min(255, Math.max(0, ((gray[i] - low) * 255) / range));
    pixels.data[4 * i] = pixels.data[4 * i + 1] = pixels.data[4 * i + 2] = v;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvasToBlob(canvas, 'image/png');
}

function percentile(counts, total, p) {
  let seen = 0;
  for (let v = 0; v < 256; v++) {
    seen += counts[v];
    if (seen >= total * p) return v;
  }
  return 255;
}
