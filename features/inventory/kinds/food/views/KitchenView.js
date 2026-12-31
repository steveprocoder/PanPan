/* KitchenView «V» · diagram V4 · feature: inventory/food · status: built */
import { View } from '../../../../../core/base/View.js';
import { clear, h } from '../../../../../core/dom.js';
import { on } from '../../../../../core/event-bus.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { MESSAGE_MS, messageSpot } from '../../../../../shared/notifications/views/message.js';
import { cookPicks } from './parts/cook-picks.js';
import { CupboardScene } from './parts/CupboardScene.js';
import { FoodCard, placeCard } from './parts/FoodCard.js';
import { FoodTile, setPicked } from './parts/FoodTile.js';
import { FridgeScene } from './parts/FridgeScene.js';
import { HistoryPanel } from './parts/HistoryPanel.js';
import { KitchenScene } from './parts/KitchenScene.js';
import { editMode } from './parts/edit-mode.js';
import { dropHint, foodDrag } from './parts/food-drag.js';
import { CAPS, placeText } from './parts/kitchen-layout.js';

const SCENES = { kitchen: KitchenScene, fridge: FridgeScene, cupboard: CupboardScene };

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   ───> InventoryController (association) manages kitchen stock, eats and bins food
 *
 * My Kitchen, Fridge and Cupboard: three routes, each with its own KitchenView. The scene from the controller says which place
 * to draw; parts/ holds one file per place. The fridge and cupboard lie over the kitchen, which stays in the page behind them.
 * Food is dragged to the bin or plate (parts/food-drag.js). In Edit mode (parts/edit-mode.js) a tap opens Add or edit food instead
 * of picking, and the cupboard moves food between shelves.
 * Opening a screen reads and changes no data, so the view calls the router itself (CLAUDE.md rule 2).
 */
export class KitchenView extends View {
  /** -String selectedLocationId · the place of the food whose card is showing */
  selectedLocationId = null;

  /** -List<String> pickedFamilyIds · the picks every kitchen screen shares (parts/cook-picks.js) */
  get pickedFamilyIds() {
    return cookPicks.list();
  }

  #scene = null;
  #batches = [];
  #history = [];
  #panel = null;
  #message = messageSpot();
  #drag = null;
  #parts = null;
  #card = null;
  #stops = [];
  #onResize = () => {
    this.#parts?.resize();
    this.#hideCard();
  };

  render() {
    this.el = h('div', { class: 'pp-screen' });
    this.#stops = [
      on('inventory:changed', () => this.controller?.loadInventory()),
      on('macros:numbers-changed', () => this.controller?.loadInventory()),
      on('inventory:picks-changed', () => this.#showPicks()),
    ];
    this.#drag = foodDrag({
      frame: this.el,
      targets: () => this.#parts.targets,
      onStart: () => this.#hideCard(),
      onDrop: (tile, target) => (target === 'bin' ? this.controller?.removeBatch(tile.batchIds[0]) : this.controller?.eatPortion(tile.batchIds[0])),
      onChange: (dragging) => this.#parts.dropHint?.(!dragging && !dropHint.seen),
    });
    window.addEventListener('resize', this.#onResize);
    return this.el;
  }

  destroy() {
    for (const stop of this.#stops) stop();
    this.#stops = [];
    window.removeEventListener('resize', this.#onResize);
    this.#drag?.cancel();
    this.#message.hide();
    super.destroy();
  }

  /**
   * +showKitchen(List<FoodBatch> batches) void
   * scene: not on diagram V4 (a change for the team to agree). What to draw, worked out by InventoryController (see #sceneOf there): the place,
   * the place names, a tile for each family in each place with its food card, and the user's preferences.
   * The first call builds the screen; later ones change only the food, so the zoom and the doors don't start again.
   */
  showKitchen(batches, scene) {
    if (!this.el) return; // closed while the food was loading
    this.#scene = scene;
    this.#batches = batches;
    this.#hideCard();
    // The last of a food has gone: it can't be picked any more (and undo doesn't pick it again, as in the prototype)
    for (const id of cookPicks.list()) if (!scene.families.some((family) => family.familyId === id)) cookPicks.remove(id);
    if (!this.#parts) {
      this.#parts = SCENES[scene.place]({
        onBack: () => {
          editMode.stop();
          router.back();
        },
        onOpen: (screen) => (this.el && router.current === scene.place ? router.go(screen) : false),
        onHistory: () => this.#openHistory(),
        onEdit: () => {
          editMode.toggle();
          this.#redraw();
        },
        onAdd: () => router.go('foodedit', { mode: 'add', place: scene.place }),
        onMoveTo: (locationId) => this.#moveTo(locationId),
        onRename: (locationId, name) => this.#scene.renamePlace(locationId, name),
      });
      clear(this.el).append(this.#parts.el);
    }
    this.#redraw();
    if (router.current === scene.place) this.#parts.shut?.();
  }

  /** Draw the food again in the screen that is already there, keeping the focus */
  #redraw() {
    const focused = this.el.contains(document.activeElement) ? document.activeElement.closest('[data-tile]')?.dataset.tile : null;
    this.#parts.update((locationId, options) => this.#tilesAt(locationId, options), this.#scene.places, this.#scene.tiles, editMode);
    if (focused) [...this.el.querySelectorAll('[data-tile]')].find((spot) => spot.dataset.tile === focused)?.querySelector('button').focus();
    this.#parts.dropHint?.(!dropHint.seen);
    this.#showPicks();
  }

  /** +showFoodCard(FoodFamily family) void · the card for that family's food in selectedLocationId, beside its tile */
  showFoodCard(family) {
    if (!this.el) return; // closed while a finger was still holding the food
    this.#hideCard({ keepPlace: true });
    const tile = this.#scene?.tiles.find((t) => t.familyId === family?.familyId && t.locationId === this.selectedLocationId);
    const spot = tile && [...this.el.querySelectorAll('[data-tile]')].find((s) => s.dataset.tile === tile.id);
    if (!spot || !this.#scene.showCards) return;
    this.#card = FoodCard({ data: tile.card, where: placeText(tile.locationId, this.#scene.places), showMacros: this.#scene.showMacros });
    this.el.append(this.#card);
    placeCard(this.#card, spot.firstChild, this.el);
  }

  /** +showCookBar(List<FoodFamily> picks) void · the picked foods and the Cook button; no bar when nothing is picked */
  showCookBar(picks) {
    const slot = this.#parts.pickBar;
    if (!picks.length || editMode.on) {
      clear(slot);
      return;
    }
    const foods = picks.length === 1 ? 'food' : 'foods';
    slot.replaceChildren(PanPan.PickBar({
      label: 'Picked to cook: ' + picks.map((family) => family.familyName).join(', '),
      icons: picks.map((family) => ({ name: family.iconName, aria: 'Unpick ' + family.familyName, rm: () => cookPicks.toggle(family.familyId) })),
      n: picks.length,
      cookAria: `Find recipes with your ${picks.length} picked ${foods}`,
      onCook: () => router.go('recipes', { make: true }), // it asks the AI at once, as What Do I Cook? does
    }));
  }

  /**
   * +showHistory(List<InventoryTransaction> items) void · the latest changes, newest first: the number on the history button,
   * the rows of the history pop-up when it is open, and the message with Undo when the newest change has just happened.
   */
  showHistory(items) {
    if (!this.el) return;
    this.#history = items;
    this.#parts.historyCount?.(items.filter((item) => !item.reversed).length);
    this.#panel?.update(items, this.#scene.changes);
    this.#announce(items[0]);
  }

  #openHistory() {
    if (this.#panel) return;
    this.#hideCard();
    this.#message.hide();
    const opener = document.activeElement;
    this.#panel = HistoryPanel({
      onUndo: (transactionId) => this.controller?.undo(transactionId),
      onClose: () => {
        if (!this.#panel) return; // a tap outside can close it twice (behaviours.js)
        this.#panel.el.remove();
        this.#panel = null;
        this.#parts.el.removeAttribute('inert');
        opener?.focus();
      },
    });
    this.#panel.update(this.#history, this.#scene.changes);
    this.el.append(this.#panel.el);
    this.#parts.el.setAttribute('inert', '');
    this.#panel.focus();
  }

  /** Say what the newest change did, for what is left of MESSAGE_MS. Only the screen on top says it; bin and plate only if the user wants the undo pop-up */
  #announce(item) {
    const left = item ? MESSAGE_MS - (Date.now() - Date.parse(item.occurredAt)) : 0;
    if (this.#message.id && this.#message.id === item?.transactionId && !item.reversed) return;
    this.#message.hide();
    const onTop = !router.current || router.current === this.#scene.place;
    const wanted = ['add', 'edit'].includes(item?.transactionType) || this.#scene.showUndo;
    if (!item || item.reversed || left <= 0 || !onTop || !wanted || this.#panel) return;
    const { icon, text, sub, locationId, undoLabel } = this.#scene.changes[item.transactionId];
    this.#message.show(this.el, {
      id: item.transactionId, icon, text, undoLabel,
      sub: locationId ? placeText(locationId, this.#scene.places) : sub,
      onUndo: () => this.controller?.undo(item.transactionId),
    }, left);
  }

  /** A tap: pick the food to cook, or in Edit mode open its most urgent batch in Add or edit food. While a food is being moved, a food stands for its shelf */
  #tap(tile) {
    if (editMode.moving && this.#scene.place === 'cupboard') this.#moveTo(tile.locationId);
    else if (editMode.on) router.go('foodedit', { mode: 'edit', batchId: tile.batchIds[0] });
    else cookPicks.toggle(tile.familyId);
  }

  /** Put the food being moved in this place, if there is room. Tapping the place it is already in stops the move */
  async #moveTo(locationId) {
    const tile = this.#scene.tiles.find((t) => t.id === editMode.moving);
    if (tile && tile.locationId !== locationId) {
      const others = this.#scene.tiles.filter((t) => t.locationId === locationId && t.familyId !== tile.familyId);
      if (others.length >= CAPS[locationId]) return;
    }
    editMode.stopMoving();
    if (tile && tile.locationId !== locationId) {
      for (const batch of this.#batches.filter((b) => tile.batchIds.includes(b.batchId))) {
        batch.locationId = locationId;
        await this.controller?.editBatch(batch);
      }
    }
    if (this.el) this.#redraw();
  }

  /** A tick means picked to cook; in the cupboard's Edit mode it marks the food being moved instead */
  #ticked(tileId, familyId) {
    return editMode.on && this.#scene.place === 'cupboard' ? editMode.moving === tileId : cookPicks.has(familyId);
  }

  /** The FoodTiles of one place */
  #tilesAt(locationId, { wide = false } = {}) {
    return this.#scene.tiles.filter((tile) => tile.locationId === locationId).map((tile) => FoodTile({
      tile,
      wide,
      picked: this.#ticked(tile.id, tile.familyId),
      onPick: () => this.#tap(tile),
      onPress: (e, pressed, element) => this.#drag.press(e, pressed, element),
      onShowCard: () => {
        if (this.#drag.active) return;
        this.selectedLocationId = tile.locationId;
        this.showFoodCard(this.#scene.families.find((family) => family.familyId === tile.familyId));
      },
      onHideCard: () => this.#hideCard(),
    }));
  }

  /** Ticks and the pick bar, from the shared picks; only food still in the kitchen counts */
  #showPicks() {
    if (!this.#scene || !this.#parts) return;
    for (const spot of this.el.querySelectorAll('[data-tile]')) setPicked(spot, this.#ticked(spot.dataset.tile, spot.dataset.family));
    this.showCookBar(this.pickedFamilyIds.map((id) => this.#scene.families.find((family) => family.familyId === id)).filter(Boolean));
  }

  #hideCard({ keepPlace = false } = {}) {
    this.#card?.remove();
    this.#card = null;
    if (!keepPlace) this.selectedLocationId = null;
  }
}
