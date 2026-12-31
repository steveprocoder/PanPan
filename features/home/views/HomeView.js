/* HomeView «V» · diagram V4 · feature: home · status: stub */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { on } from '../../../core/event-bus.js';
import { router } from '../../../core/router.js';
import { PanPan } from '../../../design-system/components/index.js';

/**
 * Diagram: (changed in V4)
 * Links on the diagram:
 *   ───> HomeController (association) loads the home summary
 *
 * The start screen, as the prototype's Home: the settings button, the logo and wordmark, the chip strip
 * (.pp-home-strip:empty hides it when it has no chip), the bubble of the list in progress, and the five main buttons.
 * Built: everything but showImportShortcut (Phase 7).
 *
 * Navigation reads and changes no data, so the view calls the router itself (CLAUDE.md rule 2). While Home is on top it asks the
 * controller for a new summary when the kitchen, the list, the food log or the settings change; otherwise the controller does that on the way back.
 * The extra arguments of the show methods are explained in HomeController.
 */

/** The logo, wherever the page that shows Home lives. */
const LOGO = new URL('../../../design-system/assets/panpan-logo.png', import.meta.url).href;

/** The main buttons, in the prototype's order. screen is the route name (the prototype's key, SCREEN-MAP.md). */
const BUTTONS = [
  { label: 'My Kitchen', icon: 'kitchen', screen: 'kitchen' },
  { label: 'What Do I Cook?', icon: 'cooking', screen: 'cook' },
  { label: 'Shopping Day', icon: 'cart', screen: 'shopping' },
  { label: 'My Macros', icon: 'macros', screen: 'macros' },
  { label: 'My Inventory', icon: 'saucepan', screen: 'inventory' },
];

/* Sizes from the phone's height, as the prototype's renderVals() works them out */
const HOME_BTN_MAX = 96;          // the tallest a button gets, px
const BTN_SHARE_MACROS_ON = 0.085; // five buttons when macro tracking is on, so each is a little shorter
const BTN_SHARE_MACROS_OFF = 0.105;
const LOGO_PER_BTN = 1.5;         // the logo's height, in button heights
const EMOJI_PER_BTN = 0.36;       // each button's icon, in button heights (the label's size is in screens.css)
const PHONE_H = 844;              // if the phone's height can't be read

const CHIP_ICONS = 3;             // the use-soon chip shows the first few foods, and how many there are
const CHANGES = ['inventory:changed', 'shopping:changed', 'macros:changed', 'settings:changed'];

export class HomeView extends View {
  #macrosOn = true; // until the controller has read the preference
  #buttons = null;
  #logo = null;
  #logoWrap = null;
  #strip = null;
  #macros = null;
  #useSoon = null;
  #bubble = null;
  #stops = [];
  #onResize = () => this.#size();

  render() {
    this.#logo = h('img', { class: 'pp-home-logo', src: LOGO, alt: 'PanPan logo' });
    this.#buttons = h('div', { class: 'pp-home-buttons' });
    this.el = h('div', { class: 'pp-screen pp-home' },
      h('button', { type: 'button', class: 'pp-icon-button pp-home-settings', 'aria-label': 'Settings', onClick: () => this.#open('settings') },
        PanPan.Emoji({ name: 'settings', size: 30, alt: '' })),
      h('div', { class: 'pp-home-top' },
        this.#logoWrap = h('div', { class: 'pp-home-logo-wrap' }, this.#logo),
        h('div', { class: 'wordmark pp-home-wordmark' }, 'PanPan')),
      this.#strip = h('div', { class: 'pp-home-strip' }),
      this.#buttons);
    this.showNavigation();
    window.addEventListener('resize', this.#onResize);
    const refresh = () => { if (!router.current || router.current === 'home') this.controller?.refreshSummary(); };
    this.#stops = CHANGES.map((name) => on(name, refresh));
    return this.el;
  }

  destroy() {
    window.removeEventListener('resize', this.#onResize);
    for (const stop of this.#stops) stop();
    this.#stops = [];
    super.destroy();
  }

  /** +showNavigation() void · the main buttons, each opening its screen. My Macros is there while macro tracking is on */
  showNavigation({ macrosOn = this.#macrosOn } = {}) {
    if (!this.el) return; // closed while the summary was loading
    if (this.#buttons.childElementCount && macrosOn === this.#macrosOn) return; // as they are: a pressed or focused button stays itself
    this.#macrosOn = macrosOn;
    const buttons = BUTTONS.filter((button) => this.#macrosOn || button.screen !== 'macros');
    this.#buttons.replaceChildren(...buttons.map((button) => PanPan.PrimaryButton({
      className: 'pp-home-btn',
      onClick: () => this.#open(button.screen),
      children: [PanPan.Emoji({ name: button.icon, size: 28, alt: '' }), h('span', {}, button.label)],
    })));
    this.#size();
  }

  /** +showExpiringItems(List<FoodBatch> batches) void · the chip with the first foods and how many; it opens Use soon. No chip when nothing goes off */
  showExpiringItems(batches, { days, icons = [] } = {}) {
    if (!this.el) return;
    if (!batches.length) {
      this.#useSoon?.remove();
      this.#useSoon = null;
      return;
    }
    if (!this.#useSoon) this.#strip.append(this.#useSoon = h('button', { type: 'button', class: 'pp-chip pp-home-chip pp-home-soon', onClick: () => this.#open('expiring') }));
    const count = batches.length;
    this.#useSoon.setAttribute('aria-label', `${count} ${count === 1 ? 'food goes' : 'foods go'} off within ${days} ${days === 1 ? 'day' : 'days'}`);
    this.#useSoon.replaceChildren(...icons.slice(0, CHIP_ICONS).map((name) => PanPan.Emoji({ name, size: 22, alt: '' })), h('span', { class: 'pp-badge' }, String(count)));
  }

  /** +showActiveListIndicator(int count) void · the bubble by the logo: a list is in progress, with count left to buy. null: no list, no bubble */
  showActiveListIndicator(count) {
    if (!this.el) return;
    if (count === null) {
      this.#bubble?.remove();
      this.#bubble = null;
      return;
    }
    if (!this.#bubble) {
      this.#bubble = h('button', { type: 'button', class: 'pp-list-bubble pp-home-bubble', onClick: () => this.#open('list') },
        PanPan.Emoji({ name: 'list', size: 28, alt: '' }), h('span', { class: 'pp-dot', 'aria-hidden': true }));
      this.#logoWrap.append(this.#bubble);
    }
    this.#bubble.setAttribute('aria-label', `Shopping list in progress, ${count} left to buy`);
  }

  /** +showMacroSummary(DailyMacroSummary summary) void · the first chip: today's calories and how far they are towards the goal; it opens My Macros. null: macro tracking is off, no chip */
  showMacroSummary(summary, scene) {
    if (!this.el) return;
    if (!summary) {
      this.#macros?.remove();
      this.#macros = null;
      return;
    }
    if (!this.#macros) this.#strip.prepend(this.#macros = h('button', { type: 'button', class: 'pp-chip pp-home-chip', onClick: () => this.#open('macros') }));
    const { kcal, goal, share, over } = scene;
    this.#macros.setAttribute('aria-label', `Today ${kcal} of ${goal} kcal. Open My Macros`);
    this.#macros.replaceChildren(PanPan.Emoji({ name: 'macros', size: 22, alt: '' }), h('span', {}, `${kcal} / ${goal}`),
      h('span', { class: 'pp-meter pp-home-meter', 'aria-hidden': true }, h('span', { style: { width: `${share}%`, background: over ? 'var(--tomato)' : 'var(--caramel)' } })));
  }

  /** +showImportShortcut() void */
  showImportShortcut() {
    throw new Error('Not built yet: HomeView.showImportShortcut');
  }

  /** Open a screen if it is built yet. */
  #open(screen) {
    if (router.has(screen)) router.go(screen);
    else console.info(`Not built yet: ${screen}`);
  }

  /** Button, logo and icon sizes from the phone's height (layout numbers worked out while the app runs). */
  #size() {
    const phoneH = document.querySelector('.pp-phone')?.clientHeight || PHONE_H;
    const buttonH = Math.min(HOME_BTN_MAX, Math.round(phoneH * (this.#macrosOn ? BTN_SHARE_MACROS_ON : BTN_SHARE_MACROS_OFF)));
    const emoji = Math.round(buttonH * EMOJI_PER_BTN);
    this.#buttons.style.setProperty('--pp-home-btn-h', buttonH + 'px');
    this.#logo.style.height = Math.round(buttonH * LOGO_PER_BTN) + 'px';
    for (const img of this.#buttons.querySelectorAll('.pp-emoji')) {
      img.setAttribute('width', emoji);
      img.setAttribute('height', emoji);
    }
  }
}
