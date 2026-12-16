/* ShoppingListView «V» · diagram V2 · feature: shopping · status: built */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { on } from '../../../core/event-bus.js';
import { MyList } from './parts/MyList.js';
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
  #mine = null;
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

  /** +showList(ShoppingList list) void · My List. Its rows come with showGroupedEntries, its count with showBasketProgress */
  showList(list, scene) {
    if (!this.el) return; // closed while the list was loading
    this.#myList().show(scene);
  }

  /** +showGroupedEntries(Map groups) void · a row for each entry, under its group's name */
  showGroupedEntries(groups) {
    if (this.el) this.#myList().groups(groups);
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

  /** +showBasketProgress(int bought, int total) void · "2 of 5 in the basket" */
  showBasketProgress(bought, total) {
    if (this.el) this.#myList().progress(bought, total);
  }

  /** +showEmptyMessage() void · My List with no list yet */
  showEmptyMessage() {
    if (this.el) this.#myList().empty();
  }

  /** My List's screen, built the first time something is shown on it */
  #myList() {
    if (!this.#mine) {
      this.#mine = MyList({
        onTick: (entryId, bought) => this.controller?.markBought(entryId, bought),
        onScan: () => this.controller?.offerInventoryUpdate(),
      });
      this.el.replaceChildren(this.#mine.el);
    }
    return this.#mine;
  }
}
