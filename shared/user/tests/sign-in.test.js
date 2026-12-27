/* Helper, not on class diagram · tests for logging in on a page (they need one): skipped when logged in already, a wrong password says so, making an account, exploring without one, a forgotten password, and the server out of reach */
import { signIn } from '../controllers/sign-in.js';
import { Account } from '../services/account.js';
import { ApiError } from '../../../core/data/api.js';
import { h } from '../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const settle = () => new Promise((resolve) => { setTimeout(resolve, 20); });

/** answers: { 'POST login': (body) => ({ account }) }. session says who is logged in at the start */
async function onLogin(answers, test, { resetToken = null } = {}) {
  const phone = h('div', { class: 'pp-phone' });
  document.body.append(phone);
  const asked = [];
  const account = new Account({ api: async (method, path, body) => { asked.push(path); return answers[path](body); } });
  let loads = 0;
  let explored = 0;
  let done = false;
  signIn(phone, { account, resetToken, load: async () => { loads += 1; }, explore: () => { explored += 1; } }).then(() => { done = true; });
  await settle();
  const field = (name) => phone.querySelector(`[name="${name}"]`);
  try {
    await test({
      phone, asked, account, state: () => [done, loads], explored: () => explored,
      warning: () => { const box = phone.querySelector('[role="alert"]'); return box.hidden ? null : box.textContent; },
      swap: () => phone.querySelector('[type="button"]').click(),
      send: async (email, password) => { field('email').value = email; field('password').value = password; phone.querySelector('[type="submit"]').click(); await settle(); },
    });
  } finally {
    phone.remove();
  }
}

export async function someoneLoggedInGoesStraightIn() {
  await onLogin({ session: () => ({ account: { email: 'a@b.co' } }) }, ({ phone, state, account }) => {
    deepEqual([...state(), phone.childElementCount, account.email], [true, 1, 0, 'a@b.co']);
  });
}

export async function aWrongPasswordSaysSoAndTheRightOneGoesIn() {
  const login = ({ email, password }) => { if (password !== 'right-one') throw new ApiError('Wrong email or password', 401); return { account: { email } }; };
  await onLogin({ session: () => ({ account: null }), login }, async ({ phone, state, warning, send }) => {
    equal(warning(), null);
    await send('a@b.co', 'wrong');
    deepEqual([...state(), warning()], [false, 0, 'Wrong email or password']);
    await send('a@b.co', 'right-one');
    deepEqual([...state(), phone.childElementCount], [true, 1, 0]);
  });
}

export async function makingAnAccountNeedsALongEnoughPassword() {
  await onLogin({ session: () => ({ account: null }), signup: ({ email }) => ({ account: { email } }) }, async ({ asked, state, swap, send, phone }) => {
    swap();
    assert(phone.querySelector('[type="submit"]').textContent.includes('Create account'));
    equal(phone.querySelector('[name="password"]').getAttribute('autocomplete'), 'new-password');
    await send('a@b.co', 'long-enough');
    deepEqual([...state(), asked.at(-1)], [true, 1, 'signup']);
  });
}

export async function exploringNeedsNoAccount() {
  await onLogin({ session: () => ({ account: null }) }, ({ phone, asked, state, explored }) => {
    [...phone.querySelectorAll('button')].find((button) => button.textContent === 'Explore without an account').click();
    deepEqual([explored(), ...state(), asked], [1, false, 0, ['session']]);
  });
}

const press = (phone, text) => [...phone.querySelectorAll('button')].find((button) => button.textContent === text && !button.hidden).click();

export async function forgettingAPasswordEmailsALink() {
  const sent = [];
  await onLogin({ session: () => ({ account: null }), 'forgot-password': (body) => { sent.push(body); return { sent: true }; } }, async ({ phone, state, warning, send }) => {
    press(phone, 'Forgot password?');
    deepEqual([phone.querySelector('[name="password"]').disabled, phone.querySelector('[name="email"]').disabled], [true, false]);
    await send('a@b.co', '');
    deepEqual(sent, [{ email: 'a@b.co' }]);
    assert(phone.querySelector('[role="status"]').textContent.startsWith('If that email has an account'));
    deepEqual([...state(), warning()], [false, 0, null]);
    press(phone, 'Back to log in');
    equal(phone.querySelector('[role="status"]').hidden, true);
  });
}

export async function theLinkChoosesANewPasswordAndGoesIn() {
  const sent = [];
  const answers = {
    session: () => ({ account: { email: 'someone@else.co' } }),
    'reset-password': (body) => { sent.push(body); if (sent.length === 1) throw new ApiError('That link is old', 400); return { account: { email: 'a@b.co' } }; },
  };
  await onLogin(answers, async ({ phone, asked, state, warning, send, account }) => {
    deepEqual([asked, phone.querySelector('[name="email"]').disabled], [[], true], 'even when someone is logged in');
    await send('', 'long-enough');
    deepEqual([...state(), warning()], [false, 0, 'That link is old']);
    await send('', 'long-enough');
    deepEqual([...state(), account.email, sent[1]], [true, 1, 'a@b.co', { token: 'abc', password: 'long-enough' }]);
  }, { resetToken: 'abc' });
}

export async function aServerOutOfReachIsSaidAtOnce() {
  await onLogin({ session: () => { throw new ApiError('Can’t reach PanPan. Try again', 0); } }, ({ state, warning }) => {
    deepEqual([...state(), warning()], [false, 0, 'Can’t reach PanPan. Try again']);
  });
}
