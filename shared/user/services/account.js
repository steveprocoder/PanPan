/* Helper, not on class diagram · the account that is logged in, on the Flask backend (V4 has no account classes: a change for the team to agree) */
import { api as appApi } from '../../../core/data/api.js';

/** The backend remembers who is logged in with a cookie this page can't read. new Account({ api }) is for tests */
export class Account {
  /** The logged-in email, or null */
  email = null;

  #api;

  constructor({ api = appApi } = {}) {
    this.#api = api;
  }

  /** Ask the backend who is logged in: their email, or null */
  async current() {
    return this.#keep(await this.#api('GET', 'session'));
  }

  /** Make an account and log in to it */
  async signUp(email, password) {
    return this.#keep(await this.#api('POST', 'signup', { email, password }));
  }

  async logIn(email, password) {
    return this.#keep(await this.#api('POST', 'login', { email, password }));
  }

  /** Email a link for choosing a new password. It says nothing about whether the email has an account */
  async forgotPassword(email) {
    await this.#api('POST', 'forgot-password', { email });
  }

  /** Save a new password with the token from that link, and log in */
  async resetPassword(token, password) {
    return this.#keep(await this.#api('POST', 'reset-password', { token, password }));
  }

  async logOut() {
    return this.#keep(await this.#api('POST', 'logout'));
  }

  #keep({ account }) {
    this.email = account?.email ?? null;
    return this.email;
  }
}

/** The app's one account */
export const account = new Account();
