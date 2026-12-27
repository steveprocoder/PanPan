/* Helper, not on class diagram · tests for logging in on a page (they need one): skipped when logged in already, a wrong password says so, making an account, exploring without one, and the server out of reach */
import { signIn } from '../controllers/sign-in.js';
import { Account } from '../services/account.js';
import { ApiError } from '../../../core/data/api.js';
import { h } from '../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const settle = () => new Promise((resolve) => { setTimeout(resolve, 20); });

/** answers: { 'POST login': (body) => ({ account }) }. session says who is logged in at the start */
async function onLogin(answers, test) {
  const phone = h('div', { class: 'pp-phone' });
  document.body.append(phone);
  const asked = [];
  const account = new Account({ api: async (method, path, body) => { asked.push(path); return answers[path](body); } });
  let loads = 0;
  let explored = 0;
  let done = false;
  signIn(phone, { account, load: async () => { loads += 1; }, explore: () => { explored += 1; } }).then(() => { done = true; });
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

export async function aServerOutOfReachIsSaidAtOnce() {
  await onLogin({ session: () => { throw new ApiError('Can’t reach PanPan. Try again', 0); } }, ({ state, warning }) => {
    deepEqual([...state(), warning()], [false, 0, 'Can’t reach PanPan. Try again']);
  });
}
