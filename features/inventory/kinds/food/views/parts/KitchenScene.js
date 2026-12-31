/* Helper, not on class diagram · the My Kitchen screen: the wall unit with the cupboard door, the open shelves, the counter with the fruit bowl, the fridge, and the plate, bin and history button */
import { h } from '../../../../../../core/dom.js';
import { CUPBOARD_SHELVES, FRUIT_BOWL, OPEN_SHELVES, PREVIEW, phoneSize, sceneGeometry } from './kitchen-layout.js';
import { doorSwing } from './motion.js';
import { dropTarget, shelfRail, shelfTab } from './screen-parts.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** The fruit bowl is as wide as its food: a tile each, and its rims */
const BOWL_TILE = 56;
const BOWL_RIMS = 8;
/** The bowl has room for this many side by side before the fridge; more lie over each other */
const BOWL_FOODS = 3;

const divs = (...names) => names.map((name) => h('div', { class: name }));

/**
 * KitchenScene({ onBack, onOpen, onHistory }) → { el, update(tilesAt, places, tiles), resize(), shut(), pickBar, targets, historyCount(n), dropHint(show) }
 *   onOpen('fridge' | 'cupboard')   open that screen; called once its door has swung open
 *   onHistory()                     the history button was tapped; historyCount(n) sets the number on it
 *   dropHint(show)                  the hint over the bin, shown until the first drop (food-drag.js)
 *   shut()                          the doors swing shut (the kitchen is on top again)
 * Doors: shut at rest, ajar on hover or focus, and open from a tap until the kitchen is back on top.
 */
export function KitchenScene({ onBack, onOpen, onHistory }) {
  const targets = { plate: dropTarget('plate', 'pp-kitchen-plate'), bin: dropTarget('bin', 'pp-kitchen-bin') };
  const hint = h('div', { class: 'pp-kitchen-drop-hint', hidden: true }, PanPan.NameLabel({ children: 'Drag food here' }));
  const count = h('span', { class: 'pp-badge pp-kitchen-history-count', 'aria-hidden': true, hidden: true });
  const preview = h('div', { class: 'pp-kitchen-unit-inside' });
  const badge = h('span', { class: 'pp-kitchen-unit-badge' });
  const openFoods = OPEN_SHELVES.map(() => h('div', { class: 'pp-kitchen-open-foods' }));
  const bowlFoods = h('div', { class: 'pp-kitchen-bowl-foods' });
  const bowl = h('div', { class: 'pp-kitchen-bowl', role: 'group', 'aria-label': 'Fruit bowl' },
    bowlFoods, h('div', { class: 'pp-kitchen-bowl-dish', 'aria-hidden': true }, h('div', { class: 'pp-kitchen-bowl-shine' })));
  const pickBar = h('div', { class: 'pp-pick-slot pp-kitchen-picks' });

  let opening = false;
  const open = async (screen, door) => {
    if (opening) return;
    opening = true;
    el.classList.add('is-opening');
    door.classList.add('is-open');
    let opened = false;
    try {
      await doorSwing(el);
      opened = await onOpen(screen);
    } finally {
      opening = false;
      el.classList.remove('is-opening');
      if (!opened) shut();
    }
  };
  const ajar = (door, on) => door.classList.toggle('is-ajar', on);
  const swings = (door) => ({
    onPointerenter: (e) => { if (e.pointerType === 'mouse') ajar(door(), true); },
    onPointerleave: () => ajar(door(), false),
  });

  const cupboardDoor = h('button', {
    type: 'button', class: 'pp-kitchen-cupboard-door', onClick: () => open('cupboard', cupboardDoor),
    onFocus: () => ajar(cupboardDoor, true), onBlur: () => ajar(cupboardDoor, false), ...swings(() => cupboardDoor),
  }, h('div', { class: 'pp-kitchen-cupboard-front' }, divs('pp-kitchen-cupboard-panel', 'pp-kitchen-cupboard-handle')));
  const fridgeDoor = h('button', {
    type: 'button', class: 'pp-kitchen-fridge-door', 'aria-label': 'Open the fridge', onClick: () => open('fridge', fridgeDoor),
    onFocus: () => ajar(fridgeDoor, true), onBlur: () => ajar(fridgeDoor, false),
  }, h('div', { class: 'pp-kitchen-fridge-front' },
    divs('pp-kitchen-fridge-split', 'pp-kitchen-fridge-handle is-top', 'pp-kitchen-fridge-handle is-bottom'),
    h('div', { class: 'pp-kitchen-magnet is-top' }, PanPan.Emoji({ name: 'freezer', size: 32, alt: '' })),
    h('div', { class: 'pp-kitchen-magnet is-bottom' }, PanPan.Emoji({ name: 'list', size: 32, alt: '' }))));
  // The open door turns away from the pointer, so a still target over the fridge takes the taps (as the prototype)
  const fridgeTarget = h('div', { class: 'pp-kitchen-fridge-target', 'aria-hidden': true, onClick: () => open('fridge', fridgeDoor), ...swings(() => fridgeDoor) });

  const floor = h('div', { class: 'pp-kitchen-floor' });
  const skirting = h('div', { class: 'pp-kitchen-skirting' });
  const unit = h('div', { class: 'pp-kitchen-row' },
    h('div', { class: 'pp-kitchen-unit' },
      h('div', { class: 'pp-kitchen-unit-case', 'aria-hidden': true },
        h('div', { class: 'pp-kitchen-unit-signs' }, h('span', { class: 'pp-kitchen-sign' }, 'Cupboard'), badge),
        preview),
      cupboardDoor));
  const shelves = h('div', { class: 'pp-kitchen-row' },
    OPEN_SHELVES.map((id, i) => h('div', { class: ['pp-kitchen-open', i ? 'is-right' : 'is-left'], role: 'group', 'aria-label': i ? 'Open shelf, right' : 'Open shelf, left' },
      openFoods[i], shelfRail(), divs('pp-kitchen-bracket is-left', 'pp-kitchen-bracket is-right'))));
  const counter = h('div', { class: 'pp-kitchen-counter' },
    divs('pp-kitchen-tiles', 'pp-kitchen-worktop'),
    h('div', { class: 'pp-kitchen-cabinets' },
      h('div', { class: 'pp-kitchen-cabinet' }, divs('pp-kitchen-knob is-right')),
      h('div', { class: 'pp-kitchen-cabinet' }, divs('pp-kitchen-knob is-left'))),
    divs('pp-kitchen-kick', 'pp-kitchen-end'),
    h('div', { class: 'pp-kitchen-block' }, h('div', { class: 'pp-kitchen-block-front' }, divs('pp-kitchen-block-pull'))),
    divs('pp-kitchen-block-foot'),
    h('div', { class: 'pp-kitchen-fridge', 'aria-hidden': true },
      h('div', { class: 'pp-kitchen-fridge-top' }, h('span', { class: 'pp-kitchen-sign' }, 'Fridge')),
      h('div', { class: 'pp-kitchen-fridge-inside' },
        divs('pp-kitchen-fridge-shade', 'pp-kitchen-fridge-shelf is-1', 'pp-kitchen-fridge-shelf is-2', 'pp-kitchen-fridge-shelf is-3', 'pp-kitchen-fridge-crisper'))),
    fridgeDoor, fridgeTarget, bowl,
    targets.plate, targets.bin, hint,
    h('button', { type: 'button', class: 'pp-icon-button pp-kitchen-history', 'aria-label': 'History of food you binned or ate', onClick: onHistory },
      h('span', { 'aria-hidden': true }, '↺'), count));

  const room = h('div', { class: 'pp-kitchen-room' }, divs('pp-kitchen-wall'), floor, skirting, unit, shelves, counter);
  const el = h('div', { class: 'pp-kitchen', 'data-screen-label': 'My Kitchen' },
    room,
    h('div', { class: 'pp-screen-head pp-kitchen-head' },
      PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'My Kitchen' }))),
    pickBar);

  function shut() {
    for (const door of [cupboardDoor, fridgeDoor]) door.classList.remove('is-open', 'is-ajar');
  }

  function resize() {
    const { width, height } = phoneSize();
    const at = sceneGeometry(width, height);
    room.style.width = at.width + 'px';
    room.style.height = at.height + 'px';
    room.style.transform = at.scale < 1 ? `scale(${at.scale})` : '';
    floor.style.height = at.floor + 'px';
    skirting.style.bottom = at.floor + 'px';
    unit.style.top = at.top + 'px';
    shelves.style.top = at.shelf + 'px';
    counter.style.bottom = at.bottom + 'px';
  }
  resize();

  return {
    el,
    pickBar,
    targets,
    shut,
    historyCount(n) {
      count.textContent = String(n);
      count.hidden = n === 0;
    },
    dropHint(show) { hint.hidden = !show; },
    resize,
    update(tilesAt, places, tiles) {
      const inside = tiles.filter((tile) => CUPBOARD_SHELVES.includes(tile.locationId));
      const rows = Object.entries(PREVIEW).map(([id, most]) => ({ id, foods: inside.filter((tile) => tile.locationId === id).slice(0, most) }));
      const more = inside.length - rows.reduce((n, row) => n + row.foods.length, 0);
      preview.replaceChildren(...rows.map((row) => h('div', { class: 'pp-kitchen-unit-shelf' },
        h('div', { class: 'pp-kitchen-unit-foods' }, row.foods.map(previewTile)), shelfRail(), shelfTab(places[row.id]))));
      badge.textContent = more > 0 ? `${more} more inside` : 'Tap to open';
      cupboardDoor.setAttribute('aria-label', `Open the cupboard, ${inside.length} ${inside.length === 1 ? 'food' : 'foods'} inside`);
      openFoods.forEach((foods, i) => foods.replaceChildren(...tilesAt(OPEN_SHELVES[i])));
      const fruit = tilesAt(FRUIT_BOWL, { wide: true });
      const step = fruit.length > BOWL_FOODS ? ((BOWL_FOODS - 1) * BOWL_TILE) / (fruit.length - 1) : BOWL_TILE;
      fruit.slice(0, -1).forEach((spot) => { spot.style.width = step + 'px'; });
      bowlFoods.replaceChildren(...fruit);
      bowl.style.width = Math.max(1, Math.min(BOWL_FOODS, fruit.length)) * BOWL_TILE + BOWL_RIMS + 'px';
    },
  };
}

/** A food seen through the cupboard's open door: a picture only */
function previewTile(tile) {
  return PanPan.EmojiTile({ name: tile.icon, label: tile.label, goingOff: tile.goingOff, count: tile.count, className: 'pp-food-tile is-small is-picture', tabindex: -1, 'aria-hidden': true });
}
