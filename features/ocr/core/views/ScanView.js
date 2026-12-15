/* ScanView «V» · diagram V3 · feature: ocr · status: built */
import { View } from '../../../../core/base/View.js';
import { h } from '../../../../core/dom.js';
import { PanPan } from '../../../../design-system/components/index.js';
import { router } from '../../../../core/router.js';
import { CameraCapture } from '../CameraCapture.js';
import { motionReduced, waitFor } from '../motion.js';
import { clearScanMessage, showScanMessage } from './scan-message.js';

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   <|── ReceiptScanView (inheritance)
 *   <|── LabelScanView (inheritance)
 *
 * The scan screen, as the prototype's: the camera feed with its frame and hint, and the round shutter. A scanner's scan view
 * extends it, sets scanTitle, scanHint and pictureKind (and pictureTarget), and says what to do with a picture in onCapture(path).
 * The controller opens it with showCameraPreview({ mock }): mock is true while OCRService.engineName is 'mock', which shows the
 * Mock badge (not on V4: the view may not ask the service itself).
 * A shutter press flashes milk for --duration-quick (not when motion is reduced), takes the picture and hands its path on.
 */
export class ScanView extends View {
  #feed = null;
  #shutter = null;
  #camera = null;
  #busy = false;

  /** The screen's title: 'Scan receipt' */
  get scanTitle() { return 'Scan'; }
  /** The line under the frame */
  get scanHint() { return ''; }
  /** What the camera takes: 'receipt', 'label' or 'food' */
  get pictureKind() { return 'receipt'; }
  /** The food a label is scanned for, if any */
  get pictureTarget() { return null; }

  render() {
    this.#feed = h('div', { class: 'pp-scan-feed' });
    this.#shutter = h('button', { type: 'button', class: 'pp-shutter', 'aria-label': 'Take photo', disabled: true, onClick: () => this.#shoot() },
      PanPan.Emoji({ name: 'camera', size: 40, alt: '' }));
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': this.scanTitle },
      h('div', { class: 'pp-screen-head' },
        PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: this.scanTitle }))),
      h('div', { class: 'pp-screen-body pp-scan-body' }, this.#feed, this.#shutter));
    return this.el;
  }

  /** What to do with a picture's path. A scanner's scan view says; it may answer with a message (showRetakeMessage ...) or open the next screen. */
  async onCapture(imagePath) {}

  /** The picture is taken from here on: the shutter flashes and takes it. */
  async #shoot() {
    if (this.#busy || !this.#camera) return;
    this.#busy = true;
    this.#shutter.disabled = true;
    clearScanMessage(this.el);
    const flash = motionReduced(this.el) ? null : h('div', { class: 'pp-scan-flash' });
    if (flash) this.#feed.append(flash);
    try {
      await waitFor(this.el, '--duration-quick', 140);
      await this.onCapture(await this.#camera.capture());
    } finally {
      flash?.remove();
      this.#busy = false;
      this.#shutter.disabled = false;
    }
  }

  /** +showCameraPreview() void · the feed starts, with the Mock badge when scene.mock; if the camera is denied, the message comes instead */
  async showCameraPreview({ mock = false } = {}) {
    this.#camera?.stop();
    this.#feed.replaceChildren(mock ? h('span', { class: 'pp-mock' }, 'Mock') : null);
    this.#camera = new CameraCapture({ kind: this.pictureKind, target: this.pictureTarget, hint: this.scanHint });
    const started = await this.#camera.start(this.#feed);
    this.#shutter.disabled = !started;
    if (!started) this.showCameraPermissionMessage();
  }

  /** +showCameraPermissionMessage() void · the camera is off: how to turn it on, or add the food by hand */
  showCameraPermissionMessage() {
    showScanMessage(this.el, "PanPan can't reach your camera. Turn it on in your phone's settings, or add your food by hand.", { addByHand: true });
  }

  /** +showRetakeMessage() void · the photo can't be read: you stay here to try again */
  showRetakeMessage() {
    showScanMessage(this.el, 'That photo is a bit blurry. Hold steady and try again.');
  }

  destroy() {
    this.#camera?.stop();
    super.destroy();
  }
}
