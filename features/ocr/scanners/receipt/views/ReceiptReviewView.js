/* ReceiptReviewView «V» · diagram V2 · feature: ocr/receipt · status: stub */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { fmtDate, itemsText } from '../services/receipt-text.js';

/**
 * Links on the diagram:
 *   ───> ReceiptController (association) reviews and confirms
 *
 * Phase 3, Part A: only a placeholder that shows the receipt's date and how many lines were read, so a scan can be followed to it.
 * Part B builds the Receipt summary screen: the rows, fixing, the steppers, Confirm shop and the receipt photo.
 */
export class ReceiptReviewView extends View {
  #title = null;
  #note = null;

  render() {
    this.#title = h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Receipt' }));
    this.#note = h('p', { class: 'body' }, '');
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Receipt summary' },
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }), this.#title),
      h('div', { class: 'pp-screen-body' }, this.#note));
    return this.el;
  }

  /** +showReceipt(Receipt receipt) void · placeholder (Part B) */
  showReceipt(receipt) {
    console.info('Not built yet: the receipt review (Phase 3, Part B)');
    this.#title.replaceChildren(PanPan.TitlePill({ children: fmtDate(receipt.purchaseDate) }));
    this.#note.textContent = `${itemsText(receipt.lines.length)} read. Reviewing a receipt comes next.`;
  }

  /** +highlightLowConfidenceLines(List<ReceiptLine> lines) void */
  highlightLowConfidenceLines(lines) {
    throw new Error('Not built yet: ReceiptReviewView.highlightLowConfidenceLines');
  }

  /** +showLineEditor(ReceiptLine line) void */
  showLineEditor(line) {
    throw new Error('Not built yet: ReceiptReviewView.showLineEditor');
  }

  /** +showBestBeforeProposal(FoodBatch batch) void */
  showBestBeforeProposal(batch) {
    throw new Error('Not built yet: ReceiptReviewView.showBestBeforeProposal');
  }

  /** +addMissedItem() void */
  addMissedItem() {
    throw new Error('Not built yet: ReceiptReviewView.addMissedItem');
  }
}
