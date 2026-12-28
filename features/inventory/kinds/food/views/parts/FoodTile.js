/* Helper, not on class diagram · a food in its place: the tile with its count and going-off mark, and a tick when it is picked */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** The click that ends a drag comes within this, in ms */
const AFTER_DRAG_MS = 500;

/**
 * FoodTile({ tile, picked, wide, className, iconSize, onTap, onPress }) → div.pp-food-spot[data-tile] holding the tile
 *   tile        one of the scene's tiles (InventoryController)
 *   picked      it has a tick: picked to cook, or being moved
 *   wide        the full 56px tile instead of the 48px one
 *   className   another class for the tile, and iconSize its icon's size in px (Use soon's small tiles)
 *   onTap(tile, element)               a tap; letting go of a drag isn't one. It opens the food's card (food-cards.js)
 *   onPress(event, tile, element)      a press that may become a drag (food-drag.js, which sends 'pp-drag-end')
 * setPicked(spot, picked) changes the tick of a tile already in the page.
 */
export function FoodTile({ tile, picked = false, wide = false, className = '', iconSize, onTap, onPress }) {
  let draggedAt = -Infinity;
  const button = PanPan.EmojiTile({
    name: tile.icon,
    label: tile.label,
    goingOff: tile.goingOff,
    count: tile.count,
    size: iconSize,
    className: ['pp-food-tile', !wide && 'is-small', className].filter(Boolean).join(' '),
    'aria-pressed': picked,
    onClick: () => { if (Date.now() - draggedAt >= AFTER_DRAG_MS) onTap(tile, button); },
    onContextmenu: (e) => e.preventDefault(),
    'onPp-drag-end': () => { draggedAt = Date.now(); },
    onPointerdown: (e) => onPress?.(e, tile, button),
  });
  const spot = h('div', { class: 'pp-food-spot', 'data-tile': tile.id, 'data-family': tile.familyId }, button);
  setPicked(spot, picked);
  return spot;
}

/** Tick or untick a tile in place, so it keeps its focus and its card */
export function setPicked(spot, picked) {
  spot.querySelector('.pp-food-tile').setAttribute('aria-pressed', String(picked));
  const tick = spot.querySelector('.pp-pick-tick');
  if (picked && !tick) spot.append(h('span', { class: 'pp-pick-tick' }, PanPan.Emoji({ name: 'done', size: 20, alt: '' })));
  if (!picked) tick?.remove();
}
