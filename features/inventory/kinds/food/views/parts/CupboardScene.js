/* Helper, not on class diagram · the Cupboard screen: its six labelled shelves, zooming out of the kitchen's wall unit */
import { h } from '../../../../../../core/dom.js';
import { CUPBOARD_SHELVES, phoneSize, sceneGeometry } from './kitchen-layout.js';
import { editRow, shelfRail, shelfTab, zoomHead, zoomScreen } from './screen-parts.js';

/** CupboardScene({ onBack, onNotBuilt }) → { el, update(tilesAt, places), resize(), pickBar }, as FridgeScene */
export function CupboardScene({ onBack, onNotBuilt }) {
  const shelves = h('div', { class: 'pp-cupboard-shelves' });
  const pickBar = h('div', { class: 'pp-pick-slot pp-cupboard-picks' });
  const { el, zoom } = zoomScreen('Cupboard', sceneGeometry(phoneSize().width, phoneSize().height).cupboardOrigin,
    zoomHead('Cupboard', onBack),
    h('div', { class: 'pp-cupboard-wrap' },
      h('div', { class: 'pp-cupboard' },
        h('div', { class: 'pp-shine-line' }),
        h('div', { class: 'pp-cupboard-inside' },
          shelves,
          editRow('Add food to the cupboard', onNotBuilt)))),
    pickBar);
  return {
    el,
    pickBar,
    update(tilesAt, places) {
      shelves.replaceChildren(...CUPBOARD_SHELVES.map((id) => {
        const tiles = tilesAt(id);
        return h('div', { class: 'pp-cupboard-shelf', role: 'group', 'aria-label': places[id] || 'Shelf' },
          h('div', { class: 'pp-cupboard-foods' }, tiles.length ? tiles : h('span', { class: 'caption pp-muted pp-cupboard-empty' }, 'Empty shelf')),
          shelfRail(),
          shelfTab(places[id]));
      }));
    },
    resize() {
      const { width, height } = phoneSize();
      zoom.style.transformOrigin = sceneGeometry(width, height).cupboardOrigin;
    },
  };
}
