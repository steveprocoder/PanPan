/* Helper, not on class diagram · a food in its place: the tile with its count and going-off mark, a tick when it is picked to cook, and the food card on hover, keyboard focus or a hold */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** Hold this long with a finger to see the card; a finger that drifts further than this isn't holding; a hold's click comes within this */
const HOLD_MS = 250;
const HOLD_DRIFT = 14;
const AFTER_HOLD_MS = 500;

/**
 * FoodTile({ tile, picked, wide, className, iconSize, onPick, onPress, onShowCard, onHideCard }) → div.pp-food-spot[data-tile] holding the tile
 *   tile        one of the scene's tiles (InventoryController)
 *   picked      it has a tick: picked to cook, or being moved
 *   wide        the full 56px tile instead of the 48px one
 *   className   another class for the tile, and iconSize its icon's size in px (Use soon's small tiles)
 *   onPick(tile)                       a tap; letting go of a hold or a drag isn't one
 *   onPress(event, tile, element)      a press that may become a drag (food-drag.js, which sends 'pp-drag-end')
 *   onShowCard(tile, element), onHideCard(tile)   for hover, focus and a hold; left out in the kitchen, where a tap opens the card
 * setPicked(spot, picked) changes the tick of a tile already in the page.
 */
export function FoodTile({ tile, picked = false, wide = false, className = '', iconSize, onPick, onPress, onShowCard, onHideCard }) {
  let hold = null;
  let heldAt = -Infinity;
  const endHold = () => {
    if (!hold) return;
    clearTimeout(hold.timer);
    if (hold.shown) {
      heldAt = Date.now();
      onHideCard?.(tile);
    }
    hold = null;
  };
  const button = PanPan.EmojiTile({
    name: tile.icon,
    label: tile.label,
    goingOff: tile.goingOff,
    count: tile.count,
    size: iconSize,
    className: ['pp-food-tile', !wide && 'is-small', className].filter(Boolean).join(' '),
    'aria-pressed': picked,
    onClick: () => {
      if (Date.now() - heldAt < AFTER_HOLD_MS) return; // letting go of a hold or a drag isn't a tap
      onPick(tile);
    },
    onPointerenter: (e) => { if (e.pointerType === 'mouse') onShowCard?.(tile, button); },
    onPointerleave: (e) => { if (e.pointerType === 'mouse') onHideCard?.(tile); },
    onFocus: () => { if (button.matches(':focus-visible')) onShowCard?.(tile, button); },
    onBlur: () => onHideCard?.(tile),
    onContextmenu: (e) => e.preventDefault(),
    'onPp-drag-end': () => { heldAt = Date.now(); },
    onPointerdown: (e) => {
      onPress?.(e, tile, button);
      if (e.pointerType === 'mouse' || !onShowCard) return;
      endHold();
      const mine = { x: e.clientX, y: e.clientY, shown: false, timer: 0 };
      mine.timer = setTimeout(() => {
        mine.shown = true;
        onShowCard(tile, button);
      }, HOLD_MS);
      hold = mine;
    },
    onPointermove: (e) => {
      if (hold && !hold.shown && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > HOLD_DRIFT) endHold();
    },
    onPointerup: endHold,
    onPointercancel: endHold,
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
