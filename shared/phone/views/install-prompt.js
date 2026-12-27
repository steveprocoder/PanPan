/* Helper, not on class diagram · the pop-up at the bottom that suggests adding PanPan to the phone's Home Screen, with the steps for an iPhone or an Android phone */
import { h } from '../../../core/dom.js';
import { PanPan } from '../../../design-system/components/index.js';
import * as appInstaller from '../services/install.js';

const ICON = new URL('../../../design-system/assets/app-icon-192.png', import.meta.url).href;

/** The words on the phone's own buttons are bold */
const tap = (text) => h('strong', {}, text);
const STEPS = {
  ios: () => [
    ['Tap ', tap('Share'), ' ', PanPan.Emoji({ name: 'share', size: 24, alt: '' }), ' (it may be behind ', tap('•••'), ')'],
    ['Scroll down to ', tap('Add to Home Screen')],
    ['Tap ', tap('Add')],
  ],
  android: () => [
    ['Open your browser’s menu, ', tap('⋮')],
    ['Tap ', tap('Add to Home screen'), ' or ', tap('Install app')],
    ['Tap ', tap('Install')],
  ],
};

/**
 * mountInstallPrompt(phone, { preview }) shows it on a phone's browser, until it is closed once or PanPan is installed. core/app.js calls it when Home is open.
 * preview is 'ios' or 'android' (index.html?install=ios): show that one anywhere, to look at it. installer is given by tests only. Returns the pop-up, or null
 */
export function mountInstallPrompt(phone, { preview = null, installer = appInstaller } = {}) {
  const kind = Object.hasOwn(STEPS, preview ?? '') ? preview : installer.phoneKind();
  if (!kind) return null;
  if (kind !== preview && (installer.isInstalled() || installer.wasClosed())) return null;

  const closeForGood = () => {
    installer.close();
    box.remove();
  };
  const steps = h('ol', { class: 'pp-install-steps' }, STEPS[kind]().map((step) => h('li', {}, step)));
  const button = PanPan.PrimaryButton({ children: 'Install', onClick: async () => {
    button.disabled = true;
    if (await installer.install().catch(() => false)) closeForGood();
    else showOffer(); // the offer is used up: the steps still work
  } });
  function showOffer() {
    button.disabled = false;
    button.hidden = !installer.canInstall();
    steps.hidden = !button.hidden;
  }

  const box = h('section', { class: 'pp-install is-new', 'aria-label': 'Add PanPan to your Home Screen' },
    h('div', { class: 'pp-install-head' },
      h('img', { class: 'pp-install-icon', src: ICON, alt: '' }),
      h('div', { class: 'pp-install-text' }, h('div', { class: 'body pp-install-title' }, 'Get the PanPan app'), h('div', { class: 'caption pp-muted' }, 'Add it to your Home Screen')),
      h('button', { type: 'button', class: 'pp-icon-button', 'aria-label': 'Close', onClick: closeForGood }, '✕')),
    steps, button);
  showOffer();
  installer.whenOffered(showOffer);
  phone.append(box);
  return box;
}
