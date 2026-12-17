/* Helper, not on class diagram · PanPan.Emoji: every icon, drawn from icons/icons.js as a data: URL image (port of the prototype's Emoji) */
import { h } from '../../core/dom.js';
import { EMOJI, iconSrc } from '../icons/icons.js';
import { cx } from './behaviours.js';

/**
 * @param {Object} props
 * @param {string} [props.name]       an icon name from icons.js ('tomato', 'settings')
 * @param {string} [props.code]       or an icon code ('1f345'), as the prototype allowed
 * @param {number} [props.size=36]    width and height in px
 * @param {string} [props.alt]        defaults to the name; '' when a label next to it already says it
 * @param {string} [props.className]
 * @returns {HTMLImageElement} img.pp-emoji
 */
export function Emoji(props = {}) {
  const size = props.size || 36;
  return h('img', {
    class: cx('pp-emoji', props.className),
    src: iconSrc(props.code || EMOJI[props.name] || props.name),
    alt: props.alt !== undefined ? props.alt : (props.name || ''),
    width: size,
    height: size,
    draggable: 'false',
  });
}
