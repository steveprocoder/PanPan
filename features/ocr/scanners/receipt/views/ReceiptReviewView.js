/* ReceiptReviewView «V» · diagram V2 · feature: ocr/receipt · status: built */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { motionReduced, waitFor } from '../../../core/motion.js';
import { fmtDate, itemsText, money, stamp } from '../services/receipt-text.js';

/**
 * Diagram: (V2)
 * Links on the diagram:
 *   ───> ReceiptController (association) reviews and confirms
 *
 * Receipt summary: "What you bought" with a row for each line (its picture, name, ~kcal tag, proposed use-by date and amount),
 * a search for food the scan missed (or, on an amber line, for the right food), the total, Confirm shop and Receipt photo.
 * The controller shows it with showReceipt(receipt, scene), then marks the unsure lines (highlightLowConfidenceLines) and
 * draws each proposed date (showBestBeforeProposal). scene, and what its actions do, are in ReceiptController (not on V4).
 * Everything that reads or changes data goes through scene.actions; the receipt photo only opens and closes this screen's overlay.
 */
export class ReceiptReviewView extends View {
  #scene = null;
  #receipt = null;
  #wasConfirmed = null;
  #fixingId = null;
  #chosen = null;
  #photo = null;
  #title = null;
  #mock = null;
  #meta = null;
  #list = null;
  #fixRow = null;
  #fixText = null;
  #input = null;
  #suggestions = null;
  #search = null;
  #total = null;
  #confirmSlot = null;
  #photoButton = null;

  render() {
    this.#title = h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Receipt' }));
    this.#mock = h('span', { class: 'pp-mock', hidden: true }, 'Mock');
    this.#meta = h('div', { class: 'caption pp-muted' });
    this.#list = h('ul', { class: 'pp-receipt-list' });
    this.#fixText = h('span', { class: 'caption' });
    this.#fixRow = h('div', { class: 'pp-receipt-fixing', hidden: true }, this.#fixText,
      h('button', { type: 'button', class: 'pp-confirm-btn', 'aria-label': 'Stop fixing', onClick: () => this.#stopFixing() }, '✕'));
    this.#input = PanPan.TextInput({
      className: 'pp-receipt-input', placeholder: 'Add something missing', 'aria-label': 'Add something missing from this receipt',
      autocomplete: 'off', enterkeyhint: 'done', onInput: () => this.#drawSuggestions(), onKeydown: (e) => this.#key(e),
    });
    this.#suggestions = h('div', { class: 'pp-suggest-row', role: 'group', 'aria-label': 'Suggestions' });
    this.#search = h('div', { class: 'pp-receipt-search' },
      this.#fixRow,
      h('div', { class: 'pp-receipt-searchbox' }, PanPan.Emoji({ name: 'search', size: 24, alt: '' }), this.#input),
      this.#suggestions);
    this.#total = h('span', { class: 'section-heading' });
    this.#confirmSlot = h('div', { class: 'pp-receipt-action' });
    this.#photoButton = PanPan.PrimaryButton({
      onClick: () => this.#openPhoto(),
      children: [PanPan.Emoji({ name: 'camera', size: 24, alt: '' }), h('span', {}, 'Receipt photo')],
    });
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Receipt summary' },
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }), this.#title),
      h('div', { class: 'pp-screen-body' },
        h('section', { class: 'pp-card pp-receipt-card' },
          h('div', { class: 'pp-shine-line' }),
          h('div', { class: 'pp-receipt-head' },
            h('div', { class: 'pp-receipt-head-title' }, h('h2', { class: 'section-heading' }, 'What you bought'), this.#mock),
            this.#meta),
          this.#list,
          this.#search,
          h('div', { class: 'pp-receipt-total' }, h('span', { class: 'section-heading' }, 'Total'), this.#total)),
        h('div', { class: 'pp-receipt-actions' }, this.#confirmSlot, h('div', { class: 'pp-receipt-action' }, this.#photoButton))));
    return this.el;
  }

  /** +showReceipt(Receipt receipt) void · the whole screen, drawn again (the scroll, the typing and the focus stay as they were) */
  showReceipt(receipt, scene) {
    const focused = this.el.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const scroll = this.#list.scrollTop;
    this.#receipt = receipt;
    this.#scene = scene;
    this.#title.replaceChildren(PanPan.TitlePill({ children: fmtDate(receipt.purchaseDate) }));
    this.#mock.hidden = !scene.mock;
    this.#meta.textContent = itemsText(receipt.lines.length);
    this.#total.textContent = money(receipt.totalPrice);
    this.#list.replaceChildren(...scene.rows.map((row) => this.#row(row)));
    this.#list.scrollTop = scroll;
    if (scene.fixing == null && this.#fixingId != null) this.#leaveFixing();
    this.#search.hidden = scene.confirmed; // what is in the kitchen is changed there
    this.#drawConfirm(scene.confirmed);
    this.#wasConfirmed = scene.confirmed;
    this.#drawSuggestions();
    if (focused) this.el.querySelector(`[data-key="${focused}"]`)?.focus();
  }

  /** +highlightLowConfidenceLines(List<ReceiptLine> lines) void · the unsure lines get an amber edge and a ? to fix them */
  highlightLowConfidenceLines(lines) {
    for (const { lineId } of lines) {
      const li = this.#li(lineId);
      const row = this.#scene.rows.find((r) => r.lineId === lineId);
      if (!li || !row) continue;
      li.classList.add('is-low');
      li.querySelector('[data-role="name"]').replaceWith(h('button', {
        type: 'button', class: 'pp-r-fix', 'data-role': 'name', 'data-key': `${lineId}:fix`, 'aria-label': `Not sure this is ${row.label}. Fix it`,
        onClick: () => this.#scene.actions.fix(lineId),
      }, h('span', { class: 'body pp-ellipsis' }, row.label), h('span', { class: 'pp-r-q', 'aria-hidden': true }, '?')));
    }
  }

  /** +showLineEditor(ReceiptLine line) void · the search fills with the scan's best guess and asks which food the printed name is */
  showLineEditor(line) {
    if (this.#fixingId !== line.lineId) {
      this.#fixingId = line.lineId;
      this.#input.value = this.#scene.guessOf(line);
    }
    this.#fixText.textContent = `Which food is “${line.printedName}”?`;
    this.#fixRow.hidden = false;
    this.#input.placeholder = 'Which food is it?';
    this.#input.setAttribute('aria-label', 'Which food is this line?');
    this.#drawSuggestions();
    this.#input.focus();
  }

  /** +showBestBeforeProposal(FoodBatch batch) void · the date stepper on that line: a day sooner (not before today), a day later */
  showBestBeforeProposal(batch) {
    const lineId = this.#scene.lineIdOf(batch);
    const li = this.#li(lineId);
    const row = this.#scene.rows.find((r) => r.lineId === lineId);
    if (!li || !row) return;
    const { text, canSooner } = this.#scene.dateOf(batch);
    let chip = li.querySelector('.pp-receipt-date');
    if (!chip) {
      chip = h('span', { class: 'pp-chip pp-qty pp-receipt-date', role: 'group', 'aria-label': `Use by for ${row.label}` },
        PanPan.Emoji({ name: 'timer', size: 18, alt: '' }),
        h('button', { type: 'button', class: 'pp-step-btn', 'data-key': `${lineId}:sooner`, 'aria-label': 'A day sooner', onClick: () => this.#scene.actions.sooner(lineId) }, '−'),
        h('span', { class: 'pp-step-val caption' }),
        h('button', { type: 'button', class: 'pp-step-btn', 'data-key': `${lineId}:later`, 'aria-label': 'A day later', onClick: () => this.#scene.actions.later(lineId) }, '+'));
      li.querySelector('.pp-receipt-extras').append(chip);
    }
    chip.querySelector('.pp-step-val').textContent = text;
    chip.querySelector('[aria-label="A day sooner"]').disabled = !canSooner;
  }

  /** +addMissedItem() void · adds what the search holds: the food you tapped, else the best match, else what you typed as a note with no food */
  async addMissedItem() {
    const text = this.#input.value.trim();
    const chosen = this.#chosen ?? this.#scene.search(text)[0]?.itemId;
    this.#chosen = null;
    if (!text && !chosen) return;
    if (chosen) await this.#scene.actions.addFood(chosen);
    else await this.#scene.actions.addTyped(text);
    this.#clearSearch();
  }

  /** One line: its picture, name, ~kcal tag and date (the date comes with showBestBeforeProposal) and, for food, the amount stepper */
  #row(row) {
    const { lineId } = row;
    return h('li', { class: ['pp-r-row', !row.isFood && 'is-nonfood'], 'data-line': lineId },
      PanPan.Emoji({ name: row.icon, size: 32, alt: '' }),
      h('div', { class: 'pp-receipt-row-body' },
        h('span', { class: 'body pp-ellipsis', 'data-role': 'name' }, row.label),
        h('div', { class: 'pp-receipt-extras' }, row.tag
          ? h('button', { type: 'button', class: 'pp-row-tag pp-receipt-tag', 'aria-label': row.tagLabel, onClick: () => router.go('macroedit', { itemId: row.itemId }) },
            PanPan.Emoji({ name: 'macros', size: 20, alt: '' }), row.tag)
          : null)),
      row.isFood ? h('span', { class: 'pp-qty', role: 'group', 'aria-label': `How much ${row.label.toLowerCase()}` },
        row.locked ? null : h('button', { type: 'button', class: 'pp-step-btn', 'data-key': `${lineId}:less`, disabled: row.atMin, 'aria-label': 'One fewer', onClick: () => this.#scene.actions.less(lineId) }, '−'),
        h('span', { class: 'pp-step-val body', 'aria-live': 'polite' }, row.amount),
        row.locked ? null : h('button', { type: 'button', class: 'pp-step-btn', 'data-key': `${lineId}:more`, disabled: row.atMax, 'aria-label': 'One more', onClick: () => this.#scene.actions.more(lineId) }, '+')) : null);
  }

  #li(lineId) {
    return this.#list.querySelector(`[data-line="${lineId}"]`);
  }

  /** Confirm shop, or once it is confirmed the dashed "In your kitchen" (with a pop the moment it changes) */
  #drawConfirm(confirmed) {
    this.#confirmSlot.replaceChildren(confirmed
      ? h('div', { class: ['pp-receipt-done', this.#wasConfirmed === false && 'is-new'], role: 'status' },
        PanPan.Emoji({ name: 'done', size: 22, alt: '' }), h('span', { class: 'pp-fit' }, 'In your kitchen'))
      : PanPan.PrimaryButton({
        onClick: (e) => {
          e.currentTarget.disabled = true; // a second tap must not add the shop twice
          return this.#scene.actions.confirm();
        },
        children: [PanPan.Emoji({ name: 'kitchen', size: 24, alt: '' }), h('span', {}, 'Confirm shop')],
      }));
  }

  /** The suggestions for what is typed: the best 4 foods, and the typed words as a note with no food when nothing matches them */
  #drawSuggestions() {
    const text = this.#input.value.trim();
    const found = text ? this.#scene.search(text) : [];
    const fixing = this.#fixingId != null;
    const keepKeyboard = (e) => e.preventDefault(); // keeps the phone's keyboard up until a food is picked
    const typed = !fixing && text && !found.some((food) => food.label.toLowerCase() === text.toLowerCase());
    this.#suggestions.replaceChildren(...[
      ...found.map(({ itemId, icon, label }, i) => h('button', {
        type: 'button', class: ['pp-suggest', i === 0 && 'is-top'], 'aria-label': `Add ${label}`, onMousedown: keepKeyboard,
        onClick: () => this.#pick(itemId),
      }, PanPan.Emoji({ name: icon, size: 26, alt: '' }), h('span', {}, label))),
      typed ? h('button', {
        type: 'button', class: 'pp-suggest is-typed', 'aria-label': `Add ${text} without a picture`, onMousedown: keepKeyboard,
        onClick: () => this.#scene.actions.addTyped(text).then(() => this.#clearSearch()),
      }, PanPan.Emoji({ name: 'list', size: 26, alt: '' }), h('span', {}, text)) : null,
    ].filter(Boolean));
  }

  /** A suggestion was tapped: it is the food for the line being fixed, or food the scan missed */
  async #pick(itemId) {
    if (this.#fixingId != null) {
      await this.#scene.actions.fixPick(itemId);
      this.#clearSearch();
      return;
    }
    this.#chosen = itemId;
    await this.addMissedItem();
  }

  /** Enter takes the best suggestion (or, adding, the typed words); Escape clears the search and stops fixing */
  async #key(e) {
    if (e.key === 'Escape') {
      this.#stopFixing();
      return;
    }
    if (e.key !== 'Enter') return;
    if (this.#fixingId == null) {
      await this.addMissedItem();
      return;
    }
    const first = this.#scene.search(this.#input.value.trim())[0];
    if (first) await this.#pick(first.itemId);
  }

  #stopFixing() {
    if (this.#fixingId != null) this.#scene.actions.cancelFix();
    this.#leaveFixing();
    this.#clearSearch();
  }

  #leaveFixing() {
    this.#fixingId = null;
    this.#fixRow.hidden = true;
    this.#input.placeholder = 'Add something missing';
    this.#input.setAttribute('aria-label', 'Add something missing from this receipt');
  }

  #clearSearch() {
    this.#input.value = '';
    this.#drawSuggestions();
  }

  /** The receipt photo: the paper receipt tilts in over a dark scrim; a tap anywhere closes it */
  #openPhoto() {
    if (this.#photo) return;
    const rule = () => h('div', { class: 'pp-receipt-rule' });
    this.#photo = h('button', {
      type: 'button', class: 'pp-receipt-photo', 'data-pp-popup': true, 'aria-label': 'Close receipt photo', onClick: () => this.#closePhoto(),
      onKeydown: (e) => { if (e.key === 'Escape') this.#closePhoto(); },
    },
    h('div', { class: 'pp-receipt-paper', 'data-pp-dismiss': true },
      h('div', { class: 'pp-receipt-title' }, 'RECEIPT'),
      h('div', { class: 'pp-receipt-stamp' }, stamp(this.#receipt.purchaseDate)),
      rule(),
      ...this.#scene.rows.map((row) => h('div', { class: 'pp-receipt-line' }, h('span', {}, row.printed), h('span', {}, row.qty))),
      rule(),
      h('div', { class: 'pp-receipt-line is-total' }, h('span', {}, 'TOTAL'), h('span', {}, money(this.#receipt.totalPrice)))));
    this.el.append(this.#photo);
    this.#photo.focus();
  }

  async #closePhoto() {
    const photo = this.#photo;
    if (!photo || photo.classList.contains('is-closing')) return;
    if (!motionReduced(this.el)) {
      photo.classList.add('is-closing');
      await waitFor(this.el, '--duration-pop', 220);
    }
    photo.remove();
    this.#photo = null;
    this.#photoButton.focus();
  }
}
