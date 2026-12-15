/* Helper, not on class diagram · a food in its place: the tile with its count and going-off mark, a tick when it is picked to cook, and the food card on hover, keyboard focus or a hold */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** Hold this long with a finger to see the card; a finger that drifts further than this isn't holding; a hold's click comes within this */
const HOLD_MS = 250;
const HOLD_DRIFT = 14;
const AFTER_HOLD_MS = 500;

/**
 * FoodTile({ tile, picked, wide, onPick, onShowCard, onHideCard }) → div.pp-food-spot[data-tile] holding the tile
 *   tile        one of the scene's tiles (InventoryController)
 *   picked      it is picked to cook
 *   wide        the full 56px tile instead of the 48px one
 *   onPick(tile), onShowCard(tile, element), onHideCard(tile)
 * setPicked(spot, picked) changes the tick of a tile already in the page.
 */
export function FoodTile({ tile, picked = false, wide = false, onPick, onShowCard, onHideCard }) {
  let hold = null;
  let heldAt = 0;
  const endHold = () => {
    if (!hold) return;
    clearTimeout(hold.timer);
    if (hold.shown) {
      heldAt = Date.now();
      onHideCard(tile);
    }
    hold = null;
  };
  const button = PanPan.EmojiTile({
    name: tile.icon,
    label: tile.label,
    goingOff: tile.goingOff,
    count: tile.count,
    className: wide ? 'pp-food-tile' : 'pp-food-tile is-small',
    'aria-pressed': picked,
    onClick: () => {
      if (Date.now() - heldAt < AFTER_HOLD_MS) return; // letting go of a hold isn't a tap
      onPick(tile);
    },
    onPointerenter: (e) => { if (e.pointerType === 'mouse') onShowCard(tile, button); },
    onPointerleave: (e) => { if (e.pointerType === 'mouse') onHideCard(tile); },
    onFocus: () => { if (button.matches(':focus-visible')) onShowCard(tile, button); },
    onBlur: () => onHideCard(tile),
    onContextmenu: (e) => e.preventDefault(),
    onPointerdown: (e) => {
      if (e.pointerType === 'mouse') return;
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
