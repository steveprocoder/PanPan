/* Helper, not on class diagram · the Cupboard screen: its six labelled shelves, zooming out of the kitchen's wall unit; in Edit mode also the fruit bowl and open shelves, to move food between them and rename the shelves */
import { h } from '../../../../../../core/dom.js';
import { CUPBOARD_SHELVES, FRUIT_BOWL, OPEN_SHELVES, phoneSize, sceneGeometry } from './kitchen-layout.js';
import { editHint, editRow, shelfRail, shelfTab, zoomHead, zoomScreen } from './screen-parts.js';

/** The longest shelf name the field takes (StorageLocation.rename keeps to it too) */
const MAX_NAME = 16;

/**
 * CupboardScene({ onBack, onEdit, onAdd, onMoveTo, onRename }) → as FridgeScene
 *   onMoveTo(locationId)         a shelf was tapped while a food is being moved
 *   onRename(locationId, name)   a shelf's name was changed
 * The shelves are built once and only their food is redrawn, so a name being typed is never lost.
 */
export function CupboardScene({ onBack, onEdit, onAdd, onMoveTo, onRename }) {
  let moving = false;
  const head = zoomHead('Cupboard', onBack);
  const row = editRow('Add food to the cupboard', { onEdit, onAdd });
  const { el: hintEl, hint } = editHint('pp-cupboard-hint');

  const shelf = (id, canRename) => {
    const foods = h('div', { class: 'pp-cupboard-foods' });
    const tab = h('div');
    const input = canRename ? h('input', {
      type: 'text', class: 'pp-shelf-name-input', 'aria-label': 'Shelf label', maxlength: MAX_NAME, autocomplete: 'off', enterkeyhint: 'done',
      onChange: () => onRename(id, input.value), onKeydown: (e) => { if (e.key === 'Enter') input.blur(); },
    }) : null;
    const field = input && h('label', { class: 'pp-shelf-name' }, input);
    const el = h('div', {
      class: 'pp-cupboard-shelf', role: 'group',
      onClick: (e) => { if (moving && !e.target.closest('.pp-tile, .pp-shelf-name')) onMoveTo(id); },
      onKeydown: (e) => { if (moving && e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onMoveTo(id); } },
    }, foods, shelfRail(), tab);
    return {
      id, el,
      update(tiles, name, edit) {
        foods.replaceChildren(...(tiles.length ? tiles : [h('span', { class: 'caption pp-muted pp-cupboard-empty' }, 'Empty shelf')]));
        el.setAttribute('aria-label', (edit.moving ? 'Move it to: ' : '') + (name || 'Shelf'));
        el.classList.toggle('is-editing', edit.on);
        el.classList.toggle('is-target', Boolean(edit.moving));
        if (edit.moving) el.setAttribute('tabindex', '0');
        else el.removeAttribute('tabindex');
        if (edit.on && field) {
          if (document.activeElement !== input) input.value = name ?? '';
          if (!field.isConnected) tab.replaceChildren(field);
        } else tab.replaceChildren(...[shelfTab(name)].filter(Boolean));
      },
    };
  };

  const inside = CUPBOARD_SHELVES.map((id) => shelf(id, true));
  const outside = [FRUIT_BOWL, ...OPEN_SHELVES].map((id) => shelf(id, false));
  const extra = h('div', { class: 'pp-cupboard-shelves', hidden: true }, outside.map((s) => s.el));
  const pickBar = h('div', { class: 'pp-pick-slot pp-cupboard-picks' });
  const { el, zoom } = zoomScreen('Cupboard', sceneGeometry(phoneSize().width, phoneSize().height).cupboardOrigin,
    head.el,
    h('div', { class: 'pp-cupboard-wrap' },
      h('div', { class: 'pp-cupboard' },
        h('div', { class: 'pp-shine-line' }),
        h('div', { class: 'pp-cupboard-inside' }, hintEl, h('div', { class: 'pp-cupboard-shelves' }, inside.map((s) => s.el)), extra, row.el))),
    pickBar);
  return {
    el,
    pickBar,
    targets: head.targets,
    update(tilesAt, places, tiles, edit) {
      moving = Boolean(edit.moving);
      row.update(edit.on);
      hint(!edit.on ? null : moving ? 'Now tap the shelf it goes on' : 'Tap a food to edit it');
      extra.hidden = !edit.on;
      for (const s of inside) s.update(tilesAt(s.id), places[s.id], edit);
      for (const s of outside) s.update(edit.on ? tilesAt(s.id) : [], places[s.id], edit);
    },
    resize() {
      const { width, height } = phoneSize();
      zoom.style.transformOrigin = sceneGeometry(width, height).cupboardOrigin;
    },
  };
}
