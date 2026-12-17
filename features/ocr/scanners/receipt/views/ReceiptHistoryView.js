/* ReceiptHistoryView «V» · diagram V4 · feature: ocr/receipt · status: built */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { fmtDate, itemsText, money } from '../services/receipt-text.js';

/**
 * Diagram: (new in V4)
 * Links on the diagram:
 *   ───> ReceiptController (association) opens a past receipt
 *
 * The Old receipts screen: a row for each receipt, newest first, with its date, how many items, the total and a ›.
 * Tapping a row opens it in the receipt screen. The prototype shows the time of day too; purchaseDate is a date, so it can't.
 */
export class ReceiptHistoryView extends View {
  #body = null;

  render() {
    this.#body = h('div', { class: 'pp-screen-body' });
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Old receipts' },
      h('div', { class: 'pp-screen-head' },
        PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Receipts' }))),
      this.#body);
    return this.el;
  }

  /** +showReceipts(List<Receipt> receipts) void */
  showReceipts(receipts) {
    this.#body.replaceChildren(...receipts.map((receipt) => {
      const date = fmtDate(receipt.purchaseDate);
      const count = itemsText(receipt.lines.length);
      return h('button', {
        type: 'button', class: 'pp-receipt-row', 'aria-label': `Receipt from ${date}, ${count}, ${money(receipt.totalPrice)}`,
        onClick: () => this.#open(receipt.receiptId),
      },
      h('div', { class: 'pp-shine-line' }),
      PanPan.Emoji({ name: 'receipt', size: 32, alt: '' }),
      h('span', { class: 'pp-receipt-row-text' }, h('span', { class: 'section-heading' }, date), h('span', { class: 'caption pp-muted' }, count)),
      h('span', { class: 'section-heading' }, money(receipt.totalPrice)),
      h('span', { class: 'section-heading pp-muted', 'aria-hidden': true }, '›'));
    }));
  }

  /** +showEmptyMessage() void · no receipts yet */
  showEmptyMessage() {
    this.#body.replaceChildren(h('div', { class: 'pp-receipt-empty' },
      PanPan.Emoji({ name: 'receipt', size: 48, alt: '' }),
      h('p', { class: 'body' }, 'No receipts yet. Scan one after you shop.')));
  }

  async #open(receiptId) {
    if (await this.controller.openReceipt(receiptId)) await router.go('receipt', { receiptId });
  }
}
