/* HomeView «V» · diagram V2 · feature: home · status: stub */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { router } from '../../../core/router.js';
import { PanPan } from '../../../design-system/components/index.js';

/**
 * Links on the diagram:
 *   ───> ExpiryController (association) shows expiring items
 *   ───> ReelImportController (association) opens video import
 *   ───> MacroController (association) shows daily macros
 *
 * The start screen, as the prototype's Home: the settings button, the logo and wordmark, the chip strip
 * (empty until Phases 4 to 7 fill it; .pp-home-strip:empty hides it) and the five main buttons.
 * Built: showNavigation. The other show...() methods come with their data (Phases 4 to 7).
 *
 * Home has no controller on the diagram. Navigation reads and changes no data, so the view calls the router
 * itself (CLAUDE.md rule 2). If the team adds a HomeController, #open() and #macrosOn move into it.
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

export class HomeView extends View {
  #macrosOn = true; // the prototype's default; hidden when tracking is off once Home has a controller
  #buttons = null;
  #logo = null;
  #onResize = () => this.#size();

  render() {
    this.#logo = h('img', { class: 'pp-home-logo', src: LOGO, alt: 'PanPan logo' });
    this.#buttons = h('div', { class: 'pp-home-buttons' });
    this.el = h('div', { class: 'pp-screen pp-home' },
      h('button', { type: 'button', class: 'pp-icon-button pp-home-settings', 'aria-label': 'Settings', onClick: () => this.#open('settings') },
        PanPan.Emoji({ name: 'settings', size: 30, alt: '' })),
      h('div', { class: 'pp-home-top' },
        h('div', { class: 'pp-home-logo-wrap' }, this.#logo),
        h('div', { class: 'wordmark pp-home-wordmark' }, 'PanPan')),
      h('div', { class: 'pp-home-strip' }),
      this.#buttons);
    this.showNavigation();
    window.addEventListener('resize', this.#onResize);
    return this.el;
  }

  destroy() {
    window.removeEventListener('resize', this.#onResize);
    super.destroy();
  }

  /** +showNavigation() void · the main buttons, each opening its screen */
  showNavigation() {
    const buttons = BUTTONS.filter((button) => this.#macrosOn || button.screen !== 'macros');
    this.#buttons.replaceChildren(...buttons.map((button) => PanPan.PrimaryButton({
      className: 'pp-home-btn',
      onClick: () => this.#open(button.screen),
      children: [PanPan.Emoji({ name: button.icon, size: 28, alt: '' }), h('span', {}, button.label)],
    })));
    this.#size();
  }

  /** +showExpiringItems(List<FoodBatch> batches) void */
  showExpiringItems(batches) {
    throw new Error('Not built yet: HomeView.showExpiringItems');
  }

  /** +showActiveListIndicator(int count) void */
  showActiveListIndicator(count) {
    throw new Error('Not built yet: HomeView.showActiveListIndicator');
  }

  /** +showMacroSummary(DailyMacroSummary summary) void */
  showMacroSummary(summary) {
    throw new Error('Not built yet: HomeView.showMacroSummary');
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
