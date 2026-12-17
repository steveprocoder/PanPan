/* Helper, not on class diagram · camera access shared by every scanner's scan view: start the preview, take a picture, stop. MOCK: a stand-in "camera feed" and made-up picture paths until Yaksh's real camera (Phase 3) */
import { h } from '../../../core/dom.js';

/** Pictures taken so far this session, by kind, so the mock receipts and foods play in turn across visits to the scan screen */
const taken = { receipt: 0, food: 0 };

/**
 * What it fakes (listed in the OCR README): the feed is a placeholder, and capture() returns a path MockEngine understands:
 * 'mock:receipt/<n>', 'mock:label/<itemId>' or 'mock:food/<n>'. A real camera (getUserMedia over HTTPS, with a file upload
 * as the fallback) is a new class with the same three methods.
 * The mock can be steered from the page address, to try the exits (the same names work for any scanner):
 *   ?camera=denied   start() fails with permissionDenied, as when the user said no to the camera
 *   ?scan=blurry     capture() takes a picture too blurry to read
 *   ?scan=nofood     capture() takes a receipt with no food on it
 *
 * new CameraCapture({ kind, target, hint, search })
 *   kind     'receipt', 'label' or 'food'
 *   target   the id of the food a label is scanned for ('label' only)
 *   hint     the line shown under the frame
 *   search   the page address's query, when it isn't the page's own (tests)
 */
export class CameraCapture {
  permissionDenied = false;

  #kind;
  #target;
  #hint;
  #query;
  #shown = [];

  constructor({ kind = 'receipt', target = null, hint = '', search = globalThis.location?.search ?? '' } = {}) {
    this.#kind = kind;
    this.#target = target;
    this.#hint = hint;
    this.#query = new URLSearchParams(search);
  }

  /** Show the "camera feed" placeholder in container, with the frame's four corner marks and the hint. Resolves false, drawing nothing, when the camera is denied. */
  async start(container) {
    this.permissionDenied = this.#query.get('camera') === 'denied';
    if (this.permissionDenied) return false;
    this.#shown = [
      h('div', { class: 'pp-scan-label' }, 'camera feed'),
      h('div', { class: 'pp-scan-frame' }, ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((corner) => h('div', { class: `pp-scan-corner is-${corner}` }))),
      h('div', { class: 'pp-scan-hint' }, h('span', { class: 'caption' }, this.#hint)),
    ];
    container.append(...this.#shown);
    return true;
  }

  /** Take a picture: the path of a mock one. */
  async capture() {
    const steer = this.#query.get('scan');
    if (steer === 'blurry') return 'mock:blurry';
    if (steer === 'nofood') return `mock:${this.#kind}/empty`;
    if (this.#kind === 'label') return `mock:label/${this.#target ?? 'none'}`;
    const n = taken[this.#kind] ?? 0;
    taken[this.#kind] = n + 1;
    return `mock:${this.#kind}/${n}`;
  }

  /** Take the feed away. */
  stop() {
    for (const el of this.#shown) el.remove();
    this.#shown = [];
  }
}
