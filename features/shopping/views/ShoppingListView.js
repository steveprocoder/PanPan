/* ShoppingListView «V» · diagram V2 · feature: shopping · status: stub */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { on } from '../../../core/event-bus.js';
import { ShoppingDay } from './parts/ShoppingDay.js';

/**
 * Links on the diagram:
 *   ───> ShoppingListController (association) manages list
 *
 * Shopping Day and My List: two routes, each with its own ShoppingListView. Which one it is comes from the first thing the controller
 * shows: showSuggestions() is Shopping Day, showList() or showEmptyMessage() is My List. parts/ holds one file per screen.
 * While it is open it loads again whenever the list changes ('shopping:changed').
 * The second argument of showSuggestions and showList, `scene`, is not on V4 (see ShoppingListController).
 * Opening a screen reads and changes no data, so the view calls the router itself (CLAUDE.md rule 2).
 */
export class ShoppingListView extends View {
  #day = null;
  #stop = null;

  render() {
    this.el = h('div', { class: 'pp-screen' });
    this.#stop = on('shopping:changed', () => this.controller?.loadList());
    return this.el;
  }

  destroy() {
    this.#stop?.();
    this.#stop = null;
    super.destroy();
  }

  /** +showList(ShoppingList list) void */
  showList(list) {
    throw new Error('Not built yet: ShoppingListView.showList');
  }

  /** +showGroupedEntries(Map groups) void */
  showGroupedEntries(groups) {
    throw new Error('Not built yet: ShoppingListView.showGroupedEntries');
  }

  /** +showSuggestions(List<ReplenishmentSuggestion> items) void · Shopping Day: what ran out, is running low or is going off, with a tick on what is on the list */
  showSuggestions(items, scene) {
    if (!this.el) return; // closed while the kitchen was loading
    if (!this.#day) {
      this.#day = ShoppingDay({ onRespond: (suggestionId, accepted) => this.controller?.respondToSuggestion(suggestionId, accepted) });
      this.el.replaceChildren(this.#day.el);
    }
    this.#day.update(items, scene);
  }

  /** +showBasketProgress(int bought, int total) void */
  showBasketProgress(bought, total) {
    throw new Error('Not built yet: ShoppingListView.showBasketProgress');
  }

  /** +showEmptyMessage() void */
  showEmptyMessage() {
    throw new Error('Not built yet: ShoppingListView.showEmptyMessage');
  }
}
