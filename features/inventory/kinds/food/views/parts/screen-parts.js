/* Helper, not on class diagram · pieces the kitchen, fridge and cupboard share: a shelf's rail and label, the header with the small plate and bin, the Edit and + row, and the see-through screen that zooms out of the kitchen */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';

/** A wooden rail food stands on */
export const shelfRail = () => h('div', { class: 'pp-shelf-rail', 'aria-hidden': true });

/** A shelf's name on a tab over its rail; nothing when it has no name */
export const shelfTab = (name) => (name ? h('div', { class: 'pp-shelf-tab' }, h('span', {}, name)) : null);

/** Back, the title, and the small plate and bin. Food is dragged to them from Part B on */
export function zoomHead(title, onBack) {
  return h('div', { class: 'pp-screen-head pp-zoom-head' },
    PanPan.BackButton({ onClick: onBack }),
    h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: title })),
    h('div', { class: 'pp-drop-group', role: 'group', 'aria-label': 'Drag food here to bin or eat it' },
      h('div', { class: 'pp-drop-plate' }, PanPan.Plate()),
      h('div', { class: 'pp-drop-bin' }, PanPan.Bin())));
}

/** Edit and + (Part B makes them work) */
export function editRow(addLabel, onNotBuilt) {
  return h('div', { class: 'pp-edit-row' },
    h('button', { type: 'button', class: 'pp-pill-button', 'aria-pressed': false, onClick: () => onNotBuilt('edit mode') }, 'Edit'),
    h('button', { type: 'button', class: 'pp-icon-button', 'aria-label': addLabel, onClick: () => onNotBuilt('foodedit') }, '+'));
}

/** The see-through milk screen over the kitchen; its content zooms out from origin, a point in px */
export function zoomScreen(name, origin, ...children) {
  const zoom = h('div', { class: 'pp-zoom', style: { transformOrigin: origin } }, children);
  return { el: h('div', { class: 'pp-veil', 'data-screen-label': name }, zoom), zoom };
}
