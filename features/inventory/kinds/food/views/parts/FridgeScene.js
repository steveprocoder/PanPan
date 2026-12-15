/* Helper, not on class diagram · the Fridge screen: the freezer, four shelves, the veg drawer and the door, zooming out of the kitchen's fridge */
import { h } from '../../../../../../core/dom.js';
import { FREEZER, FRIDGE_DOOR, FRIDGE_SHELVES, VEG_DRAWER, phoneSize, sceneGeometry } from './kitchen-layout.js';
import { editHint, editRow, zoomHead, zoomScreen } from './screen-parts.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/**
 * FridgeScene({ onBack, onEdit, onAdd }) → { el, update(tilesAt, places, tiles, edit), resize(), pickBar, targets }
 *   tilesAt(locationId, options)   the FoodTiles of a place (KitchenView)
 *   edit                           edit-mode.js: is Edit mode on
 *   pickBar                        where KitchenView puts the pick bar
 *   targets                        { bin, plate } for food-drag.js
 */
export function FridgeScene({ onBack, onEdit, onAdd }) {
  const head = zoomHead('Fridge', onBack);
  const row = editRow('Add food to the fridge', { onEdit, onAdd });
  const { el: hintEl, hint } = editHint('pp-fridge-hint');
  const freezer = h('div', { class: 'pp-fridge-foods' });
  const shelves = FRIDGE_SHELVES.map(() => h('div', { class: 'pp-fridge-foods' }));
  const drawer = h('div', { class: 'pp-fridge-foods' });
  const door = h('div', { class: 'pp-side-shelf pp-fridge-door-shelf', role: 'group', 'aria-label': 'Fridge door' });
  const pickBar = h('div', { class: 'pp-pick-slot pp-fridge-picks' });
  const { el, zoom } = zoomScreen('Fridge', sceneGeometry(phoneSize().width, phoneSize().height).fridgeOrigin,
    head.el,
    hintEl,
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
    row.el,
    pickBar);
  return {
    el,
    pickBar,
    targets: head.targets,
    update(tilesAt, places, tiles, edit) {
      row.update(edit.on);
      hint(edit.on ? 'Tap a food to edit it' : null);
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
