/* Helper, not on class diagram · pieces the kitchen, fridge and cupboard share: a shelf's rail and label, the header with the small plate and bin, the Edit and + row, and the see-through screen that zooms out of the kitchen */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** A wooden rail food stands on */
export const shelfRail = () => h('div', { class: 'pp-shelf-rail', 'aria-hidden': true });

/** A shelf's name on a tab over its rail; nothing when it has no name */
export const shelfTab = (name) => (name ? h('div', { class: 'pp-shelf-tab' }, h('span', {}, name)) : null);

/** Where food is dropped: the Plate or Bin, in a box that reacts as food comes near (food-drag.js) */
export const dropTarget = (name, place) => h('div', { class: `pp-drop-target is-${name} ${place}` }, name === 'bin' ? PanPan.Bin() : PanPan.Plate());

/** Back, the title, and the small plate and bin → { el, targets: { bin, plate } } */
export function zoomHead(title, onBack) {
  const targets = { plate: dropTarget('plate', 'pp-drop-plate'), bin: dropTarget('bin', 'pp-drop-bin') };
  const el = h('div', { class: 'pp-screen-head pp-zoom-head' },
    PanPan.BackButton({ onClick: onBack }),
    h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: title })),
    h('div', { class: 'pp-drop-group', role: 'group', 'aria-label': 'Drag food here to bin or eat it' },
      targets.plate, targets.bin));
  return { el, targets };
}

/** Edit (Done while editing) and + → { el, update(editing) } */
export function editRow(addLabel, { onEdit, onAdd }) {
  const edit = h('button', { type: 'button', class: 'pp-pill-button', 'aria-pressed': false, onClick: onEdit }, 'Edit');
  return {
    el: h('div', { class: 'pp-edit-row' }, edit, h('button', { type: 'button', class: 'pp-icon-button', 'aria-label': addLabel, onClick: onAdd }, '+')),
    update(editing) {
      edit.setAttribute('aria-pressed', String(editing));
      edit.textContent = editing ? 'Done' : 'Edit';
    },
  };
}

/** The line that says what to do in Edit mode; hint(null) takes it away */
export function editHint(className) {
  const el = h('div', { class: ['pp-edit-hint', className], role: 'status' });
  return { el, hint: (text) => el.replaceChildren(...(text ? [PanPan.NameLabel({ children: text })] : [])) };
}

/** The see-through milk screen over the kitchen; its content zooms out from origin, a point in px */
export function zoomScreen(name, origin, ...children) {
  const zoom = h('div', { class: 'pp-zoom', style: { transformOrigin: origin } }, children);
  return { el: h('div', { class: 'pp-veil', 'data-screen-label': name }, zoom), zoom };
}
