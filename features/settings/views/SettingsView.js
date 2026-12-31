/* SettingsView «V» · diagram V3 · feature: settings · status: built */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { router } from '../../../core/router.js';
import { PanPan } from '../../../design-system/components/index.js';
import { MacroGoalView } from '../../macros/index.js';
import { MOCKS } from '../data/mocks.js';

/** The one watch the mock can pair */
const WATCH_ID = 'mock-watch';
const MIN_DAYS = 1;
const MAX_DAYS = 7;

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   ───> SettingsController (association) changes settings
 *
 * Settings, in the prototype's order: animations, food cards and the undo pop-up; macro tracking with the daily goals (macros' MacroGoalView, there while it is on); recipe requests and what PanPan has learned (not in the prototype); use-soon alerts with their period and the
 * watch; what's mocked; Reset demo. With an account: who is logged in and Log out come first, and Reset demo is Start again. Exploring without an account: Log in comes first. The screen is built once, and the show methods only change what it says, so a switch slides and keeps
 * its focus. The extra arguments of showSettings and showPairingStatus are not on V4 (see SettingsController).
 *
 * new SettingsView(controller)                 Reset demo opens the app again, without the address's parameters
 * new SettingsView(controller, { restart, goals })    another way to start again, and another MacroGoalView (tests)
 */
export class SettingsView extends View {
  #restart;
  #goals;
  #goalsBox = null;
  #days = null;
  #paired = false;
  #switches = {};
  #dayText = null;
  #fewer = null;
  #more = null;
  #alertsOn = null;
  #pairButton = null;
  #pairText = null;
  #pairMock = null;
  #watch = null;
  #resetCard = null;
  #resetButton = null;
  #confirm = null;
  #account = null;
  #accountCard = null;
  #email = null;
  #accountButton = null;
  #logIn = null;
  #requests = null;
  #asks = null;
  #askBox = null;
  #askButton = null;
  #askNote = null;
  #askList = [];
  #learned = null;
  #learnedText = null;
  #forgetButton = null;

  constructor(controller, { restart = () => location.assign(location.pathname), goals = new MacroGoalView() } = {}) {
    super(controller);
    this.#restart = restart;
    this.#goals = goals;
  }

  destroy() {
    this.#goals.destroy();
    super.destroy();
  }

  render() {
    const prefer = (key, on = (value) => value) => (value) => this.controller?.updatePreference(key, on(value));
    this.#dayText = h('span', { class: 'pp-step-val body', 'aria-live': 'polite' });
    this.#fewer = h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': 'Fewer days', onClick: () => this.#stepDays(-1) }, '−');
    this.#more = h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': 'More days', onClick: () => this.#stepDays(1) }, '+');
    this.#pairText = h('span', {}, 'Pair smartwatch');
    this.#pairButton = h('button', { type: 'button', class: 'pp-pill-button pp-set-pair', onClick: () => this.#pair() }, PanPan.Emoji({ name: 'timer', size: 22, alt: '' }), this.#pairText);
    this.#pairMock = h('span', { class: 'pp-mock', hidden: true }, 'Mock');
    this.#watch = h('div', { class: 'pp-set-watch' });
    this.#alertsOn = h('div', { class: 'pp-set-alerts' }, h('div', { class: 'pp-set-pairing' }, this.#pairButton, this.#pairMock), this.#watch);
    this.#resetButton = h('button', { type: 'button', class: 'pp-icon-button', 'aria-label': 'Reset demo', onClick: () => this.confirmReset() }, h('span', { 'aria-hidden': true }, '↺'));
    this.#resetCard = this.#card(this.#row('Reset demo', 'Put the kitchen, lists and receipts back to the start', this.#resetButton));

    this.#email = h('div', { class: 'caption pp-muted pp-ellipsis' });
    this.#accountButton = h('button', { type: 'button', class: 'pp-pill-button', onClick: () => (this.#account ? this.#logOut() : this.#leaveDemo()) });
    this.#accountCard = this.#card(h('div', { class: 'pp-set-row' },
      h('div', { class: 'pp-set-text' }, h('div', { class: 'body pp-set-name' }, 'My account'), this.#email),
      this.#accountButton));
    this.#accountCard.hidden = true;

    this.#goalsBox = h('div', { class: 'pp-set-more', hidden: true }, this.#goals.render());

    this.#asks = h('ul', { class: 'pp-set-asks', 'aria-label': 'Recipe requests' });
    this.#askBox = PanPan.TextInput({ placeholder: 'Don’t mix fish and cheese', 'aria-label': 'A recipe request', autocomplete: 'off',
      onKeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) this.#addRequest(); } });
    this.#askButton = h('button', { type: 'button', class: 'pp-pill-button', onClick: () => this.#addRequest() }, 'Add');
    this.#askNote = h('div', { class: 'caption pp-muted', role: 'status' });

    this.#learnedText = h('span', { role: 'status' });
    this.#forgetButton = h('button', { type: 'button', class: 'pp-pill-button', 'aria-label': 'Forget the recipes you turned down', onClick: () => this.#learned?.forget() }, 'Forget');

    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Settings' },
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Settings' }))),
      h('div', { class: 'pp-screen-body' },
        this.#accountCard,
        this.#card(
          this.#switch('reducedMotion', 'Animations', 'Screen and button movement', prefer('reducedMotion', (on) => !on)),
          this.#switch('foodCardsEnabled', 'Food cards', "Show a food's details when you hover or tap it", prefer('foodCardsEnabled')),
          this.#switch('undoPromptEnabled', 'Undo pop-up', 'Show Undo after you bin or eat food', prefer('undoPromptEnabled'))),
        this.#card(this.#switch('macroTrackingEnabled', 'Macro tracking', 'My Macros on Home, and macros on every food', prefer('macroTrackingEnabled')), this.#goalsBox),
        this.#card(
          this.#row('Recipe requests', 'For “Make something up”. Gemini sees these, so leave out anything private.', null),
          this.#asks, h('div', { class: 'pp-set-add' }, this.#askBox, this.#askButton), this.#askNote,
          this.#row('What PanPan has learned', this.#learnedText, this.#forgetButton)),
        this.#card(
          this.#switch('notificationsEnabled', 'Use-soon alerts', 'Notifications about food going off', (on) => this.controller?.setNotifications(on), 'Use-soon notifications'),
          h('div', { class: 'pp-set-more' },
            h('div', { class: 'pp-step-row', role: 'group', 'aria-label': 'Alert period' }, h('span', { class: 'pp-step-label body' }, 'Alert me'), this.#fewer, this.#dayText, this.#more),
            this.#alertsOn)),
        this.#card(h('div', { class: 'pp-set-more' },
          h('div', { class: 'pp-set-mocks' }, h('h2', { class: 'body pp-set-name' }, 'What’s mocked'), h('span', { class: 'pp-mock' }, 'Mock')),
          h('div', {}, MOCKS.map(({ name, where, real }) => h('div', { class: 'pp-mock-row' },
            h('div', { class: 'body pp-set-name' }, name), h('div', { class: 'caption pp-muted' }, where), h('div', { class: 'caption' }, `Real: ${real}`)))))),
        this.#resetCard,
        h('div', { class: 'caption pp-muted pp-set-foot' }, 'PanPan prototype')));
    return this.el;
  }

  /** +showSettings(UserProfile profile) void · every switch as it is saved. Animations shows the opposite of reducedMotion */
  showSettings(profile, { mock = false, account = null, logIn = null, requests = null, learned = null } = {}) {
    if (!this.el) return; // closed while the profile was loading
    for (const [key, button] of Object.entries(this.#switches)) button.setAttribute('aria-checked', String(key === 'reducedMotion' ? !profile[key] : profile[key]));
    this.#goalsBox.hidden = !profile.macroTrackingEnabled;
    this.#alertsOn.hidden = !profile.notificationsEnabled;
    this.#pairMock.hidden = !mock;
    this.#showAccount(account, logIn);
    this.#requests = requests;
    this.#showRequests(profile.recipeRequests);
    this.#learned = learned;
    const count = profile.recipeTurnedDown.length;
    this.#learnedText.textContent = count ? `${count} ${count === 1 ? 'recipe' : 'recipes'} you turned down` : 'Nothing yet';
    this.#forgetButton.disabled = !count;
  }

  /** The number changes at once, so quick taps add up; it is saved after */
  #stepDays(by) {
    const days = this.#days + by;
    this.showAlertDaysPicker(days);
    return this.controller?.setExpiryAlertDays(days);
  }

  /** +showAlertDaysPicker(int days) void · "Alert me 3 days", from 1 to 7 */
  showAlertDaysPicker(days) {
    if (!this.el) return;
    this.#days = days;
    this.#dayText.textContent = days === 1 ? '1 day' : `${days} days`;
    this.#fewer.disabled = days <= MIN_DAYS;
    this.#more.disabled = days >= MAX_DAYS;
  }

  /** +showPairingStatus(String deviceType, bool paired) void · the watch's button, and its face when it is paired. The headset comes in Phase 7 */
  showPairingStatus(deviceType, paired, face) {
    if (!this.el || deviceType !== 'watch') return;
    this.#paired = paired;
    this.#pairButton.disabled = false;
    this.#pairText.textContent = paired ? 'Unpair watch' : 'Pair smartwatch';
    this.#watch.replaceChildren(...(paired && face ? [this.#watchFace(face)] : []));
  }

  /** +confirmReset() void · asks first; a tap outside or ✕ changes nothing */
  confirmReset() {
    if (this.#confirm) return;
    this.#confirm = h('div', { class: 'pp-set-confirm' },
      h('div', { class: 'pp-confirm is-new', role: 'dialog', 'aria-label': this.#account ? 'Empty everything for good?' : 'Reset the demo?', 'data-pp-popup': true, onKeydown: (e) => { if (e.key === 'Escape') this.#closeConfirm(); } },
        h('span', { class: 'pp-set-reset-sign', 'aria-hidden': true }, '↺'),
        h('button', { type: 'button', class: 'pp-confirm-btn', 'aria-label': 'Yes, reset', onClick: () => this.#reset() }, PanPan.Emoji({ name: 'done', size: 22, alt: '' })),
        h('button', { type: 'button', class: 'pp-confirm-btn', 'aria-label': 'Cancel', 'data-pp-dismiss': true, onClick: () => this.#closeConfirm() }, '✕')));
    this.#resetCard.append(this.#confirm);
    this.#confirm.querySelector('[data-pp-dismiss]').focus();
  }

  /** Each request with its ✕. The rows are only made again when the list has changed, so a ✕ keeps its focus */
  #showRequests(list) {
    const full = list.length >= (this.#requests?.most ?? Infinity);
    this.#askBox.maxLength = this.#requests?.longest ?? 80;
    this.#askBox.disabled = full;
    this.#askButton.disabled = full;
    this.#askNote.textContent = full ? 'That’s the most. Remove one first.' : '';
    if (list.length === this.#askList.length && list.every((text, i) => text === this.#askList[i])) return;
    this.#askList = [...list];
    this.#asks.replaceChildren(...list.map((text) => h('li', { class: 'pp-set-ask' }, h('span', { class: 'body' }, text),
      h('button', { type: 'button', class: 'pp-icon-button', 'aria-label': `Remove ${text}`, onClick: () => this.#removeRequest(text) }, h('span', { 'aria-hidden': true }, '✕')))));
  }

  #addRequest() {
    const text = this.#askBox.value;
    this.#askBox.value = '';
    this.#askBox.focus();
    this.#requests?.add(text);
  }

  async #removeRequest(text) {
    await this.#requests?.remove(text);
    if (this.el) this.#askBox.focus(); // its ✕ is gone
  }

  #closeConfirm() {
    this.#confirm?.remove();
    this.#confirm = null;
    this.#resetButton.focus();
  }

  async #reset() {
    this.#closeConfirm();
    await this.controller?.resetData();
    this.#restart();
  }

  #showAccount(account, logIn) {
    this.#account = account;
    this.#logIn = logIn;
    this.#accountCard.hidden = !account && !logIn;
    this.#accountButton.textContent = account ? 'Log out' : 'Log in';
    if (!account) {
      this.#email.textContent = 'Just exploring: changes aren’t kept';
      return;
    }
    this.#email.textContent = account.email;
    const [name, caption] = this.#resetCard.querySelector('.pp-set-text').children;
    name.textContent = 'Start again';
    caption.textContent = 'Empty your kitchen, lists and receipts for good';
    this.#resetButton.setAttribute('aria-label', 'Start again');
  }

  /** Exploring without an account: open the app again at the login screen */
  #leaveDemo() {
    this.#logIn();
    this.#restart();
  }

  async #logOut() {
    try {
      await this.#account.logOut();
    } catch (error) {
      this.#email.textContent = error.message; // still logged in
      return;
    }
    this.#restart();
  }

  /** Pair the watch (it says so while it waits) or unpair it; showPairingStatus says how it went */
  async #pair() {
    this.#pairButton.disabled = true;
    if (!this.#paired) this.#pairText.textContent = 'Pairing…';
    await this.controller?.pairSmartwatch(this.#paired ? null : WATCH_ID);
  }

  #card(...children) {
    return h('section', { class: 'pp-card pp-set-card' }, h('div', { class: 'pp-shine-line' }), children);
  }

  #row(name, caption, control) {
    return h('div', { class: 'pp-set-row' }, h('div', { class: 'pp-set-text' }, h('div', { class: 'body pp-set-name' }, name), h('div', { class: 'caption pp-muted' }, caption)), control);
  }

  /** A setting with its switch; key is the profile's field, onChange gets the new value (on or off) */
  #switch(key, name, caption, onChange, label = name) {
    const button = h('button', {
      type: 'button', role: 'switch', class: 'pp-switch', 'aria-checked': false, 'aria-label': label,
      onClick: () => onChange(button.getAttribute('aria-checked') !== 'true'),
    }, h('span', { class: 'pp-switch-knob', 'aria-hidden': true }));
    this.#switches[key] = button;
    return this.#row(name, caption, button);
  }

  #watchFace({ icon, name, when }) {
    return h('div', { class: 'pp-watch', role: 'img', 'aria-label': `Watch alert: ${name}, ${when}` },
      h('div', { class: 'pp-watch-face' },
        PanPan.Emoji({ name: icon, size: 34, alt: '' }),
        h('span', { class: 'pp-watch-name' }, name),
        h('span', { class: 'pp-watch-when' }, when),
        h('span', { class: 'pp-watch-btns' }, h('span', {}, PanPan.Emoji({ name: 'done', size: 20, alt: '' })), h('span', {}, PanPan.Emoji({ name: 'bin', size: 20, alt: '' })))));
  }
}
