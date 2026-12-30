/* Helper, not on class diagram · the loading picture while recipes are being made up: PanPan tosses your foods, over a bar that fills (_reference/prototype/Pan Toss.dc.html) */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';

/** PanPan's drawings, each its own picture so it can move. The foods are tossed between the two groups */
const BEHIND = ['legs', 'arm-left', 'arm-right', 'pan-back'];
const IN_FRONT = ['pan-front', 'mouth', 'eyes-open', 'eyes-closed'];
/** Tossed too when fewer than three foods are picked, so there is always something in the air */
const FILL_UP = ['tomato', 'mushroom', 'carrot'];
const TOSSED = 4;
/** How long catching the food and fading out takes, in ms: pp-toss-away's end in screens.css */
const AWAY = 500;

const layer = (name) => h('img', { 'data-layer': name, src: new URL(`../../../../../design-system/assets/toss-${name}.svg`, import.meta.url).href, alt: '', draggable: 'false' });

/**
 * MakingUp() → { el, start({ since, icons }, { mock }), stop({ done }) }
 *   start   shows it. since (ms) is when the recipes were asked for, so a screen opened again goes on where the bar was. Again while it shows: nothing
 *   stop    takes it away; done lets PanPan catch the food and fills the bar first, over the cards that are already there
 */
export function MakingUp() {
  const el = h('div', { class: 'pp-making', hidden: true });
  let scene = null;
  const hide = () => {
    el.hidden = true;
    el.classList.remove('is-done');
    el.replaceChildren();
    scene = null;
  };

  function start({ since, icons }, { mock = false } = {}) {
    if (scene?.dataset.state === 'loading') return;
    hide();
    const foods = [...new Set([...icons, ...(icons.length < 3 ? FILL_UP : [])])].slice(0, icons.length < 3 ? 3 : TOSSED);
    scene = h('div', { class: 'pp-toss-scene', 'data-state': 'loading', style: { '--pp-toss-gone': `${since - Date.now()}ms` } },
      h('div', { class: 'pp-toss', 'aria-hidden': true, style: { '--pp-toss-of': foods.length } },
        h('div', { class: 'pp-toss-shadow' }),
        h('div', { class: 'pp-toss-pan' }, BEHIND.map(layer)),
        h('div', {}, foods.map((name, at) => h('div', { class: 'pp-toss-food', style: { '--pp-toss-at': at } },
          h('span', { class: 'pp-toss-lift' }, PanPan.Emoji({ name, size: 48, alt: '' }))))),
        h('div', { class: 'pp-toss-pan' }, IN_FRONT.map(layer))),
      h('div', { class: 'pp-meter pp-toss-bar', role: 'progressbar', 'aria-label': 'Making something up' }, h('span', {})),
      h('p', { class: 'body pp-toss-line', role: 'status' }, 'Making something up…'),
      mock ? h('span', { class: 'pp-mock' }, 'Mock') : null);
    scene.addEventListener('animationend', (event) => { if (event.target === scene) hide(); }); // the drawings' own animations bubble up here too
    el.append(scene);
    el.hidden = false;
  }

  function stop({ done = false } = {}) {
    if (!scene || scene.dataset.state === 'ready') return;
    if (!done || !scene.isConnected) {
      hide();
      return;
    }
    scene.dataset.state = 'ready';
    el.classList.add('is-done');
    const leaving = scene;
    setTimeout(() => { if (scene === leaving) hide(); }, AWAY + 100); // when the animation's end never comes, as in a page in the background
  }

  return { el, start, stop };
}
