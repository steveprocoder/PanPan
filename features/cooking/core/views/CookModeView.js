/* CookModeView «V» · diagram V4 · feature: cooking · status: built */
import { View } from '../../../../core/base/View.js';
import { h } from '../../../../core/dom.js';
import { router } from '../../../../core/router.js';
import { PanPan } from '../../../../design-system/components/index.js';

/**
 * Diagram: (new in V4)
 * Note on diagram: The How to cook screen. Modes come from the cooking modes that can run on this phone.
 * Links on the diagram:
 *   ───> CookingController (association) starts phone cooking
 *   ───> ARController (association) starts AR cooking
 *
 * The prototype's two big buttons. Cook with AR does nothing until Phase 7: while that mode can't run it is faded, and the line under it
 * says to use the phone (UC5). The second argument of showModes, `scene`, is not on V4 (see CookingController).
 */
const BUTTONS = [
  { id: 'ar', icon: 'camera', label: 'Cook with AR', unavailable: 'AR isn’t ready on this phone. Cook with your phone instead.' },
  { id: 'phone', icon: 'list', label: 'Cook with phone' },
];

export class CookModeView extends View {
  #buttons = new Map();

  render() {
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'How to cook' });
    return this.el;
  }

  /** +showModes(List<String> modeIds) void · the recipe, and a button for each way of cooking; those that can run are ready to tap */
  showModes(modeIds, { title, hero, meta, recipe, servings }) {
    if (!this.el) return;
    const start = { phone: () => this.controller?.startPhoneCooking(recipe, servings) };
    this.#buttons = new Map(BUTTONS.map(({ id, icon, label }) => [id, h('div', { class: 'pp-mode', 'data-mode': id },
      PanPan.PrimaryButton({
        className: 'pp-mode-button', disabled: !modeIds.includes(id), onClick: start[id],
        children: [PanPan.Emoji({ name: icon, size: 36, alt: '' }), h('span', {}, label)],
      }))]));
    this.el.replaceChildren(
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: title }))),
      h('div', { class: 'pp-screen-body pp-mode-body' },
        h('div', { class: 'pp-hero-icons', 'aria-hidden': true }, hero.map((name) => PanPan.Emoji({ name, size: 48, alt: '' }))),
        h('div', { class: 'body pp-muted pp-mode-meta' }, meta),
        ...this.#buttons.values()));
  }

  /** +showModeUnavailable(String modeId) void · why that button can't be used. A mode with no button here (the headset) changes nothing */
  showModeUnavailable(modeId) {
    const spot = this.#buttons.get(modeId);
    const words = BUTTONS.find(({ id }) => id === modeId)?.unavailable;
    if (!this.el || !spot || !words || spot.childElementCount > 1) return;
    const id = `mode-note-${modeId}`;
    spot.querySelector('button').disabled = true;
    spot.querySelector('button').setAttribute('aria-describedby', id);
    spot.append(h('div', { class: 'caption pp-muted pp-mode-note', id }, words));
  }
}
