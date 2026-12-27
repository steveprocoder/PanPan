/* Helper, not on class diagram · the login screen: email and password, to log in or make an account, get a link for a forgotten password, choose a new one, or explore the demo without an account */
import { h } from '../../../core/dom.js';
import { PanPan } from '../../../design-system/components/index.js';

const LOGO = new URL('../../../design-system/assets/panpan-logo.png', import.meta.url).href;

/** What each mode says and shows. other is where the second button goes */
const MODES = {
  login: { go: 'Log in', other: 'new', email: true, password: true },
  new: { go: 'Create account', other: 'login', swap: 'I have an account', email: true, password: true, choosing: true },
  forgot: { go: 'Email me a link', other: 'login', swap: 'Back to log in', email: true },
  reset: { go: 'Save new password', other: 'login', swap: 'Back to log in', password: true, choosing: true },
};

/**
 * SignInScreen({ mode, problem, onSubmit, onExplore }) → its element. mode is the key in MODES it starts with. onExplore() opens the demo.
 * onSubmit({ mode, email, password }) resolves with { problem } or { notice } to show, or null
 */
export function SignInScreen({ mode: first = 'login', problem = null, onSubmit, onExplore }) {
  let mode = first;
  const email = PanPan.TextInput({ type: 'email', inputmode: 'email', name: 'email', placeholder: 'Email', 'aria-label': 'Email', autocomplete: 'username', autocapitalize: 'none', required: true, maxlength: 254 });
  const password = PanPan.TextInput({ type: 'password', name: 'password', required: true, maxlength: 200 });
  const hint = h('div', { class: 'caption pp-muted pp-login-hint' }, 'At least 8 characters');
  const secret = h('div', {}, password, hint);
  const warning = h('div', { class: 'pp-warn', role: 'alert' });
  const notice = h('div', { class: 'caption pp-login-notice', role: 'status' });
  const go = PanPan.PrimaryButton({ type: 'submit', children: h('span', {}) });
  const pill = (text, onClick) => h('button', { type: 'button', class: 'pp-pill-button', onClick }, text);
  const swap = pill('', () => show(MODES[mode].other));
  const forgot = pill('Forgot password?', () => show('forgot'));
  const explore = pill('Explore without an account', () => onExplore());
  const buttons = [go, swap, forgot, explore];

  function say(box, text) {
    box.textContent = text ?? '';
    box.hidden = !text;
  }

  /** A field that isn't shown is off too, so it can't stop the form being sent */
  function use(field, box, on) {
    box.hidden = !on;
    field.disabled = !on;
  }

  function show(next, text = null) {
    mode = next;
    const { go: label, swap: other = 'I’m new here', choosing = false, ...fields } = MODES[mode];
    go.firstChild.textContent = label;
    swap.textContent = other;
    use(email, email, Boolean(fields.email));
    email.type = mode === 'login' ? 'text' : 'email'; // the test account's name isn't an email
    use(password, secret, Boolean(fields.password));
    const name = mode === 'reset' ? 'New password' : 'Password';
    password.placeholder = name;
    password.setAttribute('aria-label', name);
    password.setAttribute('autocomplete', choosing ? 'new-password' : 'current-password');
    if (choosing) password.setAttribute('minlength', '8');
    else password.removeAttribute('minlength');
    hint.hidden = !choosing;
    forgot.hidden = mode !== 'login' && mode !== 'reset';
    forgot.textContent = mode === 'reset' ? 'Get a new link' : 'Forgot password?';
    explore.hidden = mode === 'forgot' || mode === 'reset';
    say(warning, text);
    say(notice, null);
  }

  async function submit(event) {
    event.preventDefault();
    if (go.disabled) return;
    for (const button of buttons) button.disabled = true;
    say(warning, null);
    say(notice, null);
    const answer = await onSubmit({ mode, email: email.value, password: password.value });
    for (const button of buttons) button.disabled = false;
    say(warning, answer?.problem);
    say(notice, answer?.notice);
  }

  show(first, problem);
  return h('div', { class: 'pp-door' }, h('div', { class: 'pp-door-face' }),
    h('div', { class: 'pp-screen', 'data-screen-label': 'Log in' },
      h('form', { class: 'pp-screen-body pp-login', onSubmit: submit },
        h('div', { class: 'pp-logo-lockup' }, h('img', { class: 'pp-logo pp-login-logo', src: LOGO, alt: '' }), h('h1', { class: 'wordmark pp-login-name' }, 'PanPan')),
        email, secret, warning, notice, go, swap, forgot, explore)));
}
