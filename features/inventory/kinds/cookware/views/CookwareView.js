/* CookwareView «V» · diagram V3 · feature: inventory/cookware · status: built */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { on } from '../../../../../core/event-bus.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';

/** The longest name the field takes (InventoryController.addCustomCookware keeps to it too) */
const MAX_NAME = 30;

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   ───> InventoryController (association) ticks owned cookware
 *
 * My Inventory: the 12 pieces of cookware to tick, then your own under them, and a field to add more.
 */
export class CookwareView extends View {
  #count = null;
  #tiles = null;
  #own = null;
  #card = null;
  #stop = null;

  render() {
    this.#count = h('span', { class: 'caption pp-muted', 'aria-live': 'polite' });
    this.#tiles = h('div', { class: 'pp-cookware-grid' });
    this.#own = h('div', { class: 'pp-cookware-own' });
    this.#card = h('section', { class: 'pp-card pp-cookware' },
      h('div', { class: 'pp-shine-line' }),
      h('div', { class: 'pp-cookware-head' }, h('h2', { class: 'section-heading' }, 'Your cookware'), this.#count),
      h('div', { class: 'pp-cookware-list' }, this.#tiles, this.#own));
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'My Inventory' },
      h('div', { class: 'pp-screen-head' },
        PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'My Inventory' }))),
      h('div', { class: 'pp-screen-body' }, this.#card));
    this.showAddCustomItem();
    this.#stop = on('inventory:changed', () => this.controller?.loadInventory());
    return this.el;
  }

  destroy() {
    this.#stop?.();
    this.#stop = null;
    super.destroy();
  }

  /** +showCookware(List<CookwareItem> items) void · your own cookware is only shown while you own it */
  showCookware(items) {
    if (!this.el) return; // closed while it was loading
    const focused = this.#card.contains(document.activeElement) ? document.activeElement.closest('[data-cookware]')?.dataset.cookware : null;
    const owned = items.filter((item) => item.owned).length;
    this.#count.textContent = owned + (owned === 1 ? ' thing' : ' things');
    this.#tiles.replaceChildren(...items.filter((item) => !item.custom).map((item) => this.#tile(item)));
    this.#own.replaceChildren(...items.filter((item) => item.custom && item.owned).map((item) => this.#chip(item)));
    if (focused) [...this.#card.querySelectorAll('[data-cookware]')].find((el) => el.dataset.cookware === focused)?.querySelector('button').focus();
  }

  /** +showAddCustomItem() void · the field for cookware that isn't in the list */
  showAddCustomItem() {
    const add = async () => {
      const name = input.value;
      input.value = '';
      await this.controller?.addCustomCookware(name);
    };
    const input = PanPan.TextInput({
      placeholder: 'Add something else', 'aria-label': 'Add other cookware', autocomplete: 'off', enterkeyhint: 'done', maxlength: MAX_NAME,
      onKeydown: (e) => {
        if (e.key === 'Enter') add();
        else if (e.key === 'Escape') input.value = '';
      },
    });
    this.#card.querySelector('.pp-cookware-add-row')?.remove();
    this.#card.append(h('div', { class: 'pp-cookware-add-row' }, input,
      h('button', { type: 'button', class: 'pp-cookware-add', 'aria-label': 'Add to your cookware', onClick: add }, '+')));
  }

  #tile({ cookwareId, cookwareName, owned }) {
    const name = capital(cookwareName);
    return h('div', { class: ['pp-cookware-item', owned && 'is-owned'], 'data-cookware': cookwareId },
      h('div', { class: 'pp-cookware-tile' },
        PanPan.EmojiTile({ name: cookwareName, label: name + (owned ? ', you have this' : ''), 'aria-pressed': owned, onClick: () => this.controller?.setCookwareOwned(cookwareId, !owned) }),
        owned ? h('span', { class: 'pp-cookware-tick' }, PanPan.Emoji({ name: 'done', size: 20, alt: '' })) : null),
      h('span', { class: 'pp-cookware-name pp-fit', 'aria-hidden': true }, name));
  }

  #chip({ cookwareId, cookwareName }) {
    return h('span', { class: 'pp-cookware-chip' },
      PanPan.Emoji({ name: 'cooking', size: 24, alt: '' }), cookwareName,
      h('button', { type: 'button', class: 'pp-cookware-remove', 'aria-label': 'Remove ' + cookwareName, onClick: () => this.controller?.setCookwareOwned(cookwareId, false) }, '✕'));
  }
}
