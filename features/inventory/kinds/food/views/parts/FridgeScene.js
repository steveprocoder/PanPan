/* Helper, not on class diagram · the Fridge screen: the freezer, four shelves, the veg drawer and the door, zooming out of the kitchen's fridge */
import { h } from '../../../../../../core/dom.js';
import { FREEZER, FRIDGE_DOOR, FRIDGE_SHELVES, VEG_DRAWER, phoneSize, sceneGeometry } from './kitchen-layout.js';
import { editRow, zoomHead, zoomScreen } from './screen-parts.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/**
 * FridgeScene({ onBack, onNotBuilt }) → { el, update(tilesAt), resize(), pickBar }
 *   tilesAt(locationId, options)   the FoodTiles of a place (KitchenView)
 *   pickBar                        where KitchenView puts the pick bar
 */
export function FridgeScene({ onBack, onNotBuilt }) {
  const freezer = h('div', { class: 'pp-fridge-foods' });
  const shelves = FRIDGE_SHELVES.map(() => h('div', { class: 'pp-fridge-foods' }));
  const drawer = h('div', { class: 'pp-fridge-foods' });
  const door = h('div', { class: 'pp-side-shelf pp-fridge-door-shelf', role: 'group', 'aria-label': 'Fridge door' });
  const pickBar = h('div', { class: 'pp-pick-slot pp-fridge-picks' });
  const { el, zoom } = zoomScreen('Fridge', sceneGeometry(phoneSize().width, phoneSize().height).fridgeOrigin,
    zoomHead('Fridge', onBack),
    h('div', { class: 'pp-fridge-wrap' },
      h('div', { class: 'pp-fridge' },
        h('div', { class: 'pp-shine-line' }),
        h('div', { class: 'pp-fridge-inside' },
          h('div', { class: 'pp-fridge-freezer', role: 'group', 'aria-label': 'Freezer' },
            h('div', { class: 'pp-fridge-freezer-handle' }),
            h('div', { class: 'pp-fridge-freezer-icon' }, PanPan.Emoji({ name: 'freezer', size: 22, alt: '' })),
            freezer),
          shelves.map((shelf, i) => h('div', { class: 'pp-fridge-shelf', role: 'group', 'aria-label': `Shelf ${i + 1}` }, shelf, h('div', { class: 'pp-fridge-rail' }))),
          h('div', { class: 'pp-fridge-drawer', role: 'group', 'aria-label': 'Veg drawer' },
            h('div', { class: 'pp-fridge-drawer-handle' }),
            drawer)),
        door)),
    editRow('Add food to the fridge', onNotBuilt),
    pickBar);
  return {
    el,
    pickBar,
    update(tilesAt) {
      freezer.replaceChildren(...tilesAt(FREEZER));
      shelves.forEach((shelf, i) => shelf.replaceChildren(...tilesAt(FRIDGE_SHELVES[i])));
      drawer.replaceChildren(...tilesAt(VEG_DRAWER));
      door.replaceChildren(...tilesAt(FRIDGE_DOOR, { wide: true }).map((tile) =>
        h('div', { class: 'pp-fridge-pocket' }, tile, h('div', { class: 'pp-fridge-pocket-rail' }))));
    },
    resize() {
      const { width, height } = phoneSize();
      zoom.style.transformOrigin = sceneGeometry(width, height).fridgeOrigin;
    },
  };
}
