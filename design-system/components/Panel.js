/* Helper, not on class diagram · PanPan.Panel: a card panel, with an optional heading (port of the prototype's Panel) */
import { h } from '../../core/dom.js';
import { cx } from './behaviours.js';

/**
 * @param {Object} props
 * @param {string} [props.heading]    shown as h2.pp-panel-heading
 * @param {*} [props.children]
 * @param {string} [props.className]
 * @returns {HTMLElement} section.pp-panel
 */
export function Panel(props = {}) {
  return h('section', { class: cx('pp-panel pp-shine', props.className) },
    props.heading ? h('h2', { class: 'pp-panel-heading section-heading' }, props.heading) : null,
    props.children);
}
