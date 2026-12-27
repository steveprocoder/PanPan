/* Helper, not on class diagram · tests for the install pop-up and turning the phone (they need a page): who sees it, closing it for good, Android's own offer, and nothing in the way on a computer */
import { phoneKind } from '../services/install.js';
import { SHARE_PARAMS, sharedFrom } from '../services/share.js';
import { mountInstallPrompt } from '../views/install-prompt.js';
import { mountTurnUpright } from '../views/turn-upright.js';
import { h } from '../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const settle = () => new Promise((resolve) => { setTimeout(resolve, 10); });

/** A stand-in for services/install.js, so the tests never touch what this browser remembers */
function fake({ kind = 'ios', installed = false, closed = false, offered = false, accepts = true } = {}) {
  const state = { closed, offered, tell: null };
  return {
    state, phoneKind: () => kind, isInstalled: () => installed, wasClosed: () => state.closed, close: () => { state.closed = true; },
    canInstall: () => state.offered, whenOffered: (listener) => { state.tell = listener; }, install: async () => { state.offered = false; return accepts; },
  };
}
const show = (installer, preview) => mountInstallPrompt(h('div', {}), { installer, preview });

export function itKnowsWhichPhoneThisIs() {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
  deepEqual([
    phoneKind({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', maxTouchPoints: 5 }), phoneKind({ userAgent: mac, maxTouchPoints: 5 }),
    phoneKind({ userAgent: 'Mozilla/5.0 (Linux; Android 15)' }), phoneKind({ userAgent: mac, maxTouchPoints: 0 }), phoneKind({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', maxTouchPoints: 10 }),
  ], ['ios', 'ios', 'android', null, null]);
}

export function onlyAPhonesBrowserIsAsked() {
  assert(show(fake()));
  for (const installer of [fake({ kind: null }), fake({ installed: true }), fake({ closed: true })]) equal(show(installer), null);
  assert(show(fake({ kind: null, closed: true }), 'android').textContent.includes('Install app'), 'a preview always shows');
  equal(show(fake({ kind: null }), 'windows'), null);
}

export function closingItIsForGood() {
  const installer = fake();
  const box = show(installer);
  box.querySelector('[aria-label="Close"]').click();
  deepEqual([box.isConnected, installer.state.closed, show(installer)], [false, true, null]);
}

export async function androidsOwnOfferReplacesTheSteps() {
  for (const accepts of [true, false]) {
    const installer = fake({ kind: 'android', accepts });
    const box = show(installer);
    const [steps, button] = [box.querySelector('ol'), box.querySelector('.pp-button')];
    deepEqual([steps.hidden, button.hidden], [false, true]);
    installer.state.offered = true;
    installer.state.tell();
    deepEqual([steps.hidden, button.hidden], [true, false]);
    button.click();
    await settle();
    deepEqual([installer.state.closed, steps.hidden], [accepts, accepts], 'saying no brings the steps back');
  }
}

export async function aComputerIsNeverAskedToTurn() {
  const shell = h('div', {});
  document.body.append(shell);
  try {
    await mountTurnUpright(shell)();
    equal(getComputedStyle(shell.querySelector('.pp-turn')).display, 'none');
  } finally {
    shell.remove();
  }
}

export async function whatAnotherAppSharesIsReadFromTheAddress() {
  const from = (address) => sharedFrom(new URLSearchParams(address));
  equal(from('start=kitchen'), null);
  equal(from('share-text=&share-title='), null);
  deepEqual(from('share-title=Pie&share-text=Look+https%3A%2F%2Fa.com%2Fpie'), { text: 'Look https://a.com/pie Pie', title: 'Pie' });
  const manifest = await (await fetch(new URL('../../../design-system/assets/app.webmanifest', import.meta.url))).json();
  deepEqual(Object.values(manifest.share_target.params).sort(), [...SHARE_PARAMS].sort(), 'the manifest and the app use the same names');
}
