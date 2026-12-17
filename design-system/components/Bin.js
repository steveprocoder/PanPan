/* Helper, not on class diagram · PanPan.Bin: where food is dragged to be thrown away; its lid opens as food comes near (port of the prototype's Bin) */
import { h } from '../../core/dom.js';

/**
 * The page keeps the returned element to hit-test drops (the prototype passed a React ref instead).
 * @param {Object} props
 * @param {string} [props.tf]       a transform that squashes or grows it
 * @param {string} [props.lidTf]    the lid's transform (it tips open)
 * @param {number} [props.openOp]   how much the dark mouth shows, 0 to 1
 * @returns {HTMLDivElement} div.pp-bin
 */
export function Bin(props = {}) {
  return h('div', { class: 'pp-bin', role: 'img', 'aria-label': 'Bin', style: { transform: props.tf } },
    h('span', { class: 'pp-bin-body' }, h('span'), h('span'), h('span')),
    h('span', { class: 'pp-bin-mouth', style: { opacity: props.openOp } }),
    h('span', { class: 'pp-bin-lid', style: { transform: props.lidTf } }, h('span', { class: 'pp-bin-handle' })));
}
