/* Helper, not on class diagram · the login screen: email and password, to log in or make an account, or explore the demo without one */
import { h } from '../../../core/dom.js';
import { PanPan } from '../../../design-system/components/index.js';

const LOGO = new URL('../../../design-system/assets/panpan-logo.png', import.meta.url).href;

/** SignInScreen({ problem, onSubmit, onExplore }) → its element. onExplore() opens the demo. onSubmit({ isNew, email, password }) resolves with what went wrong, or null */
export function SignInScreen({ problem = null, onSubmit, onExplore }) {
  let isNew = false;
  const email = PanPan.TextInput({ type: 'email', name: 'email', placeholder: 'Email', 'aria-label': 'Email', autocomplete: 'username', autocapitalize: 'none', required: true, maxlength: 254 });
  const password = PanPan.TextInput({ type: 'password', name: 'password', placeholder: 'Password', 'aria-label': 'Password', required: true, maxlength: 200 });
  const hint = h('div', { class: 'caption pp-muted pp-login-hint' }, 'At least 8 characters');
  const warning = h('div', { class: 'pp-warn', role: 'alert' });
  const go = PanPan.PrimaryButton({ type: 'submit', children: h('span', {}) });
  const swap = h('button', { type: 'button', class: 'pp-pill-button', onClick: () => show(!isNew) });
  const explore = h('button', { type: 'button', class: 'pp-pill-button', onClick: () => onExplore() }, 'Explore without an account');

  function warn(text) {
    warning.textContent = text ?? '';
    warning.hidden = !text;
  }

  function show(asNew, text = null) {
    isNew = asNew;
    go.firstChild.textContent = isNew ? 'Create account' : 'Log in';
    swap.textContent = isNew ? 'I have an account' : 'I’m new here';
    password.setAttribute('autocomplete', isNew ? 'new-password' : 'current-password');
    if (isNew) password.setAttribute('minlength', '8');
    else password.removeAttribute('minlength');
    hint.hidden = !isNew;
    warn(text);
  }

  async function submit(event) {
    event.preventDefault();
    if (go.disabled) return;
    go.disabled = swap.disabled = explore.disabled = true;
    warn(null);
    const wrong = await onSubmit({ isNew, email: email.value, password: password.value });
    go.disabled = swap.disabled = explore.disabled = false;
    warn(wrong);
  }

  show(false, problem);
  return h('div', { class: 'pp-door' }, h('div', { class: 'pp-door-face' }),
    h('div', { class: 'pp-screen', 'data-screen-label': 'Log in' },
      h('form', { class: 'pp-screen-body pp-login', onSubmit: submit },
        h('div', { class: 'pp-logo-lockup' }, h('img', { class: 'pp-logo pp-login-logo', src: LOGO, alt: '' }), h('h1', { class: 'wordmark pp-login-name' }, 'PanPan')),
        email, h('div', {}, password, hint), warning, go, swap, explore)));
}
