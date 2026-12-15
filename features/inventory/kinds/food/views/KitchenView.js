/* KitchenView «V» · diagram V4 · feature: inventory/food · status: stub */
import { View } from '../../../../../core/base/View.js';
import { clear, h } from '../../../../../core/dom.js';
import { on } from '../../../../../core/event-bus.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { cookPicks } from './parts/cook-picks.js';
import { CupboardScene } from './parts/CupboardScene.js';
import { FoodCard, placeCard } from './parts/FoodCard.js';
import { FoodTile, setPicked } from './parts/FoodTile.js';
import { FridgeScene } from './parts/FridgeScene.js';
import { KitchenScene } from './parts/KitchenScene.js';
import { placeText } from './parts/kitchen-layout.js';

const SCENES = { kitchen: KitchenScene, fridge: FridgeScene, cupboard: CupboardScene };

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   ───> InventoryController (association) manages kitchen stock, eats and bins food
 *
 * My Kitchen, Fridge and Cupboard: three routes, each with its own KitchenView. The scene from the controller says which place
 * to draw; parts/ holds one file per place. The fridge and cupboard lie over the kitchen, which stays in the page behind them.
 * Built: showKitchen, showFoodCard, showCookBar (Phase 2, Part A). showHistory comes in Part B.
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
      on('inventory:picks-changed', () => this.#showPicks()),
    ];
    window.addEventListener('resize', this.#onResize);
    return this.el;
  }

  destroy() {
    for (const stop of this.#stops) stop();
    this.#stops = [];
    window.removeEventListener('resize', this.#onResize);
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
    this.#hideCard();
    if (!this.#parts) {
      this.#parts = SCENES[scene.place]({
        onBack: () => router.back(),
        onOpen: (screen) => (this.el && router.current === scene.place ? router.go(screen) : false),
        onNotBuilt: (what) => console.info(`Not built yet: ${what}`),
      });
      clear(this.el).append(this.#parts.el);
    }
    const focused = this.el.contains(document.activeElement) ? document.activeElement.closest('[data-tile]')?.dataset.tile : null;
    this.#parts.update((locationId, options) => this.#tilesAt(locationId, options), scene.places, scene.tiles);
    if (focused) [...this.el.querySelectorAll('[data-tile]')].find((spot) => spot.dataset.tile === focused)?.querySelector('button').focus();
    if (router.current === scene.place) this.#parts.shut?.();
    this.#showPicks();
  }

  /** +showFoodCard(FoodFamily family) void · the card for that family's food in selectedLocationId, beside its tile */
  showFoodCard(family) {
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
    if (!picks.length) {
      clear(slot);
      return;
    }
    const foods = picks.length === 1 ? 'food' : 'foods';
    slot.replaceChildren(PanPan.PickBar({
      label: 'Picked to cook: ' + picks.map((family) => family.familyName).join(', '),
      icons: picks.map((family) => ({ name: family.iconName, aria: 'Unpick ' + family.familyName, rm: () => cookPicks.toggle(family.familyId) })),
      n: picks.length,
      cookAria: `Find recipes with your ${picks.length} picked ${foods}`,
      onCook: () => console.info('Not built yet: cook'),
    }));
  }

  /** +showHistory(List<InventoryTransaction> items) void */
  showHistory(items) {
    throw new Error('Not built yet: KitchenView.showHistory');
  }

  /** The FoodTiles of one place */
  #tilesAt(locationId, { wide = false } = {}) {
    return this.#scene.tiles.filter((tile) => tile.locationId === locationId).map((tile) => FoodTile({
      tile,
      wide,
      picked: cookPicks.has(tile.familyId),
      onPick: () => cookPicks.toggle(tile.familyId),
      onShowCard: () => {
        this.selectedLocationId = tile.locationId;
        this.showFoodCard(this.#scene.families.find((family) => family.familyId === tile.familyId));
      },
      onHideCard: () => this.#hideCard(),
    }));
  }

  /** Ticks and the pick bar, from the shared picks; only food still in the kitchen counts */
  #showPicks() {
    if (!this.#scene || !this.#parts) return;
    for (const spot of this.el.querySelectorAll('[data-tile]')) setPicked(spot, cookPicks.has(spot.dataset.family));
    this.showCookBar(this.pickedFamilyIds.map((id) => this.#scene.families.find((family) => family.familyId === id)).filter(Boolean));
  }

  #hideCard({ keepPlace = false } = {}) {
    this.#card?.remove();
    this.#card = null;
    if (!keepPlace) this.selectedLocationId = null;
  }
}
