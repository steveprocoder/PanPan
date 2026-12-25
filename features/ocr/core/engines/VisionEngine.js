/* Helper, not on class diagram · REAL OCR engine: an AI vision model through the shared server (route and contract in ocr-config.js) */
import { loadImage, toJpeg } from './image-source.js';
import { measureQuality } from './image-quality.js';
import { normalizeText } from './ocr-text.js';

/**
 * readText() throws when the server can't be reached, answers with an error, or takes longer than timeoutMs, so that
 * FallbackEngine can hand the picture to Tesseract.js. imageQuality() is measured on the phone, so it works offline.
 *
 * new VisionEngine({ url, timeoutMs, maxSide })
 * Tests may also give: fetch, encode(path) -> Blob, online() -> bool
 */
export class VisionEngine {
  name = 'vision';
  #url;
  #timeoutMs;
  #fetch;
  #encode;
  #online;

  constructor({ url, timeoutMs = 15000, maxSide = 2000, fetch = globalThis.fetch?.bind(globalThis),
    encode = async (path) => toJpeg(await loadImage(path), maxSide),
    online = () => globalThis.navigator?.onLine !== false } = {}) {
    this.#url = url;
    this.#timeoutMs = timeoutMs;
    this.#fetch = fetch;
    this.#encode = encode;
    this.#online = online;
  }

  /** False when offline or not set up: FallbackEngine skips straight to the next engine */
  get available() {
    return Boolean(this.#url && this.#fetch) && this.#online();
  }

  async readText(imagePath) {
    if (!this.available) throw new Error('The vision OCR server is not available');
    const body = new FormData();
    body.append('image', await this.#encode(imagePath), 'photo.jpg');
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), this.#timeoutMs);
    try {
      const response = await this.#fetch(this.#url, { method: 'POST', body, signal: abort.signal });
      if (!response.ok) throw new Error(`The vision OCR server answered ${response.status}`);
      const { text } = await response.json();
      if (typeof text !== 'string') throw new Error('The vision OCR server sent no text');
      return normalizeText(text);
    } finally {
      clearTimeout(timer);
    }
  }

  async imageQuality(imagePath) {
    return measureQuality(imagePath);
  }
}
