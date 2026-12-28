/* ExpiryAlertView «V» · diagram V2 · feature: expiry · status: built */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { router } from '../../../core/router.js';
import { PanPan } from '../../../design-system/components/index.js';
import { FoodTile, foodCards } from '../../inventory/index.js';
import { MESSAGE_MS, MessageToast } from './parts/MessageToast.js';

/**
 * Links on the diagram:
 *   ───> ExpiryController (association) applies item action
 *
 * Use soon: a row for each food within the alert period, soonest first, with four buttons: keep it, it is used up, bin it, cook with it.
 * Tapping a tile opens the food card, which has the same four actions in words. The controller calls showAffectedItems, then showItemActions for each food
 * and showFindRecipeAction. The second argument of showAffectedItems, `scene`, is not on V4 (see ExpiryController).
 */
export class ExpiryAlertView extends View {
  #scene = null;
  #heading = null;
  #rows = null;
  #cards = null;
  #toast = null;
  #focused = null;
  /** The last message shown, so drawing the food again doesn't bring one back that has gone */
  #said = null;

  render() {
    this.#heading = h('h2', { class: 'section-heading' });
    this.#rows = h('div');
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Use soon' },
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Use soon' }))),
      h('div', { class: 'pp-screen-body pp-scroll-tiles' },
        h('section', { class: 'pp-card pp-pad pp-exp-card' },
          h('div', { class: 'pp-shine-line' }),
          h('div', { class: 'pp-exp-head' }, PanPan.Emoji({ name: 'timer', size: 28, alt: '' }), this.#heading),
          this.#rows)));
    this.#cards = foodCards(this.el);
    return this.el;
  }

  destroy() {
    this.#hideMessage();
    super.destroy();
  }

  /** +showAffectedItems(List<FoodBatch> batches) void · the food to use soon, or "Nothing going off soon", and the message about what was just done */
  showAffectedItems(batches, scene) {
    if (!this.el) return; // closed while the kitchen was loading
    this.#scene = scene;
    this.#focused = this.#focus();
    this.#cards.hide();
    this.#heading.textContent = scene.heading;
    this.#rows.replaceChildren(...(batches.length ? batches.map((batch) => this.#row(batch.batchId)) : [
      h('div', { class: 'pp-exp-empty' }, PanPan.Emoji({ name: 'done', size: 32, alt: '' }), h('span', { class: 'body pp-muted' }, 'Nothing going off soon')),
    ]));
    this.#showMessage(scene.message);
  }

  /** +showItemActions(FoodBatch batch) void · keep, used up and bin, under that food */
  showItemActions({ batchId }) {
    const actions = this.#actionsOf(batchId);
    if (!actions) return;
    const { label } = this.#scene.rows[batchId];
    actions.append(
      this.#button('keep', 'done', `Keep ${label}`, () => this.controller?.keepItem(batchId)),
      this.#button('used', 'plate', `Used up ${label}`, () => this.controller?.markUsed(batchId)),
      this.#button('bin', 'bin', `Bin ${label}`, () => this.controller?.discardAndReplenish(batchId)));
    this.#refocus(actions);
  }

  /** +showFindRecipeAction() void · the cook button beside every food's other actions */
  showFindRecipeAction() {
    if (!this.el) return;
    for (const row of this.#rows.querySelectorAll('[data-batch]')) {
      const { batch: batchId } = row.dataset;
      row.querySelector('.pp-exp-actions').append(this.#button('cook', 'cooking', `Cook with ${this.#scene.rows[batchId].label}`, () => this.controller?.findRecipe([batchId])));
    }
  }

  #row(batchId) {
    const { label, when, urgency, where, tile } = this.#scene.rows[batchId];
    const spot = FoodTile({
      tile, wide: true, className: 'pp-exp-tile', iconSize: 26,
      onTap: (tapped, button) => { if (this.#scene.showCards) this.#cards.tap(tapped, () => this.#showCard(batchId, button)); },
    });
    spot.querySelector('button').removeAttribute('aria-pressed'); // this tile only shows its card; it isn't picked
    return h('div', { class: 'pp-exp-row', 'data-batch': batchId },
      h('div', { class: 'pp-exp-food' }, spot,
        h('div', { class: 'pp-exp-names' },
          h('div', { class: 'body pp-ellipsis' }, label),
          h('div', { class: 'caption pp-ellipsis' }, h('span', { class: ['pp-exp-when', urgency] }, when), h('span', { class: 'pp-muted' }, ` · ${where}`)))),
      h('div', { class: 'pp-exp-actions' }));
  }

  #button(action, icon, label, onClick) {
    return h('button', { type: 'button', class: 'pp-icon-button', 'data-action': action, 'aria-label': label, onClick }, PanPan.Emoji({ name: icon, size: 24, alt: '' }));
  }

  #actionsOf(batchId) {
    return this.el && [...this.#rows.children].find((row) => row.dataset.batch === batchId)?.querySelector('.pp-exp-actions');
  }

  /** Which button of which row has the focus: its food is about to go, so the one that takes its place gets it */
  #focus() {
    const button = this.#rows.contains(document.activeElement) ? document.activeElement.closest('[data-action]') : null;
    return button && { action: button.dataset.action, at: [...this.#rows.children].indexOf(button.closest('[data-batch]')) };
  }

  #refocus(actions) {
    if (!this.#focused || actions.closest('[data-batch]') !== this.#rows.children[Math.min(this.#focused.at, this.#rows.children.length - 1)]) return;
    actions.querySelector(`[data-action="${this.#focused.action}"]`)?.focus();
  }

  /** The row's four buttons again, in words */
  #showCard(batchId, button) {
    const { label, tile } = this.#scene.rows[batchId];
    const act = (icon, text, name, onClick) => ({ icon, text, label: name, onClick });
    this.#cards.show(tile, button, {
      where: tile.where, showMacros: this.#scene.showMacros,
      actions: [
        act('cooking', 'Cook with this', `Cook with ${label}`, () => this.controller?.findRecipe([batchId])),
        act('done', 'Keep it', `Keep ${label}`, () => this.controller?.keepItem(batchId)),
        act('plate', 'Used up', `Used up ${label}`, () => this.controller?.markUsed(batchId)),
        act('bin', 'Bin', `Bin ${label}`, () => this.controller?.discardAndReplenish(batchId)),
      ],
    });
  }

  /** A new message replaces the last one and goes after MESSAGE_MS */
  #showMessage(message) {
    if (message && this.#toast?.id === message.id) return;
    this.#hideMessage();
    if (!message || message.id === this.#said) return;
    this.#said = message.id;
    const el = MessageToast({
      ...message,
      onUndo: () => {
        this.#hideMessage();
        this.#scene.undo();
      },
    });
    this.el.append(el);
    this.#toast = { id: message.id, el, timer: setTimeout(() => this.#hideMessage(), MESSAGE_MS) };
  }

  #hideMessage() {
    clearTimeout(this.#toast?.timer);
    this.#toast?.el.remove();
    this.#toast = null;
  }
}
