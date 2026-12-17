/* LabelScanView «V» · diagram V3 · feature: ocr/nutrition-label · status: built */
import { ScanView } from '../../../core/views/ScanView.js';
import { showScanMessage } from '../../../core/views/scan-message.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { router } from '../../../../../core/router.js';

/**
 * Diagram: (new in V3)
 * Extends ScanView (diagram: ScanView <|── LabelScanView).
 * Links on the diagram:
 *   ───> LabelScanController (association) captures label
 *
 * The same scan screen as the receipt's, in label mode ("Scan label": the label of a food in the kitchen) or food mode
 * ("Scan food": a packaged food). The controller says which in showCameraPreview({ mock, mode, itemId }), after the screen is drawn,
 * so the title and hint change then (prototype: scn). A label that was read closes this screen; the values go on in the
 * 'ocr:label-read' event, which Food macros and My Macros (Phase 6) show for review.
 */
export class LabelScanView extends ScanView {
  #mode = 'label';
  #itemId = null;

  get scanTitle() { return this.#mode === 'food' ? 'Scan food' : 'Scan label'; }
  get scanHint() { return this.#mode === 'food' ? 'Fit the food’s nutrition label in the frame' : 'Fit the nutrition label in the frame'; }
  get pictureKind() { return this.#mode; }
  get pictureTarget() { return this.#itemId; }

  async showCameraPreview(scene = {}) {
    this.#mode = scene.mode === 'food' ? 'food' : 'label';
    this.#itemId = scene.itemId ?? null;
    this.el.querySelector('.pp-screen-title').replaceChildren(PanPan.TitlePill({ children: this.scanTitle }));
    this.el.dataset.screenLabel = this.scanTitle;
    await super.showCameraPreview(scene);
  }

  async onCapture(imagePath) {
    if (await this.controller.captureLabel(imagePath)) await router.back();
  }

  /** +showNoNutritionFoundMessage() void · the label was read, but no nutrition is on it: you stay to try again */
  showNoNutritionFoundMessage() {
    showScanMessage(this.el, 'No nutrition label found there. Fit the whole label in the frame and try again.');
  }
}
