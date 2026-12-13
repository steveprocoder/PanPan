/* Helper, not on class diagram · PanPan.Plate: where food is dragged to be eaten (kitchen, fridge and cupboard) (port of the prototype's Plate) */
import { h } from '../../core/dom.js';

/**
 * The page keeps the returned element to hit-test drops (the prototype passed a React ref instead).
 * @param {Object} props
 * @param {string} [props.tf]   a transform that squashes or grows it as food comes near
 * @returns {HTMLDivElement} div.pp-plate
 */
export function Plate(props = {}) {
  return h('div', { class: 'pp-plate', role: 'img', 'aria-label': 'Plate', style: { transform: props.tf } },
    h('span', { class: 'pp-plate-rim' }),
    h('span', { class: 'pp-plate-well' }));
}
