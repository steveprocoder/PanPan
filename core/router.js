/* Helper, not on class diagram · the screen stack: go(name) opens a screen, back() returns to the one before and backTo(name) to one further down, with the prototype's card shuffle between them */
import { h } from './dom.js';

/**
 * A route is { name, view, controller, params, transition, keepBelow }:
 *   view        a View class
 *   controller  a Controller class (optional)
 *   params      params every visit to this screen gets, under the ones passed to go() (so three routes can share one view
 *               and controller: kitchen, fridge and cupboard each give their own place)
 *   transition  'none' to skip the card shuffle for this screen (the kitchen to fridge zoom does its own)
 *   keepBelow   true to leave the screen below in the page, behind this one (the kitchen behind the see-through fridge)
 * Features list their routes in index.js; app.js registers them all.
 *
 * Each screen sits in a door, as in the prototype: .pp-door[data-door] > .pp-door-face + the view's element.
 * Card shuffle (panpan.css section 8): forward, the leaving door gets .is-card-out and the new one .is-card-up;
 * back, the leaving door gets .is-card-down and the returning one .is-card-back. While they move, both doors are
 * data-door="y" and inert, and go() and back() do nothing (taps are ignored). When the animation ends (or after
 * --duration-move + 40ms, as the prototype's timer), only the top screen stays in the page, with the one below it
 * when the top route says keepBelow. A screen left in the page below another is inert.
 * Only doors are the router's: anything else in .pp-phone (the notification banner) is left where it is.
 * After back() and backTo(), the controller of the screen on top again gets resume().
 * go(name, params, { replace, above, below }) can take the current screen's place and put screens under the new one (see go()).
 * No shuffle for the first screen, a route with transition: 'none', or reduced motion
 * (prefers-reduced-motion, or data-motion="reduced" on .pp-phone or above it).
 */
export class Router {
  #routes = new Map();
  #stack = [];
  #root = null;
  #busy = false;
  #waiting = [];

  /** Called each time a change is over: core/browser-back.js follows the stack with it */
  onSettled = null;

  /** The element screens are shown in (the .pp-phone frame). */
  mount(root) {
    this.#root = root;
  }

  register(routes = []) {
    for (const route of routes) {
      if (this.#routes.has(route.name)) throw new Error(`Route '${route.name}' is registered twice`);
      this.#routes.set(route.name, route);
    }
  }

  has(name) {
    return this.#routes.has(name);
  }

  /** The name of the screen on top, or null. */
  get current() {
    return this.#stack.at(-1)?.name ?? null;
  }

  /** The names of the open screens, bottom first. */
  get stack() {
    return this.#stack.map((entry) => entry.name);
  }

  /** True while a screen is opening or a shuffle runs; go() and back() are ignored then. */
  get busy() {
    return this.#busy;
  }

  /**
   * Open a screen on top of the current one. Waits for the controller's enter(params) before the shuffle starts.
   * Resolves true, or false if it was ignored because another change is still running.
   * options (all optional, for a screen that takes the place of the one it was opened from):
   *   replace  true to take the current screen off the stack, so Back doesn't return to it (it is closed after the shuffle)
   *   above    the name of the screen to put it on: every screen over that one is closed (Meal done opens My Macros right above Home)
   *   below    screens [{ name, params }] to put on the stack under the new one, bottom first, each entered as usual. Back from the
   *            new screen lands on the last of them. A receipt scan uses both: [home, scan-receipt] becomes [home, receipts, receipt].
   * One shuffle runs, from the screen that was on top to the new one.
   */
  async go(name, params = {}, { replace = false, above = null, below = [] } = {}) {
    if (!this.#routes.has(name)) throw new Error(`No screen called '${name}'`);
    for (const under of below) if (!this.#routes.has(under.name)) throw new Error(`No screen called '${under.name}'`);
    if (!this.#root) throw new Error('Router is not mounted');
    if (this.#busy) return false;
    this.#busy = true;
    try {
      const unders = [];
      for (const { name: underName, params: underParams = {} } of below) unders.push(await this.#open(underName, underParams));
      const entry = await this.#open(name, params);
      const from = this.#stack.at(-1) ?? null;
      const keep = above !== null ? this.stack.lastIndexOf(above) + 1 : this.#stack.length - (replace && from ? 1 : 0);
      const replaced = this.#stack.splice(keep).reverse();
      this.#stack.push(...unders, entry);
      await this.#change(from?.door ?? null, entry.door, true, entry.route);
      for (const old of replaced) {
        old.controller?.leave();
        old.view.destroy();
      }
      return true;
    } finally {
      this.#free();
    }
  }

  /** A screen made and entered, not yet on the stack: its controller and view, and the door it sits in. */
  async #open(name, params) {
    const route = this.#routes.get(name);
    const controller = route.controller ? new route.controller() : null;
    const view = new route.view(controller);
    controller?.attach(view);
    const door = h('div', { class: 'pp-door', 'data-door': 'n' }, h('div', { class: 'pp-door-face' }), view.render());
    await controller?.enter({ ...route.params, ...params });
    return { name, route, view, controller, door };
  }

  /** Close the top screen. Resolves false when there is nothing to go back to, or another change is still running. */
  back() {
    return this.#closeAbove(this.#stack.length - 2);
  }

  /**
   * Close every screen above the one called name, with one shuffle from the top screen to it (Enjoy! goes straight Home).
   * Resolves false when that screen isn't below the current one, or another change is still running.
   */
  backTo(name) {
    return this.#closeAbove(this.stack.slice(0, -1).lastIndexOf(name));
  }

  /**
   * back(), as soon as no other change is running: for a controller whose enter() finds nothing to show (the recipe has gone).
   * Don't await it in enter(): the screen finishes opening first.
   */
  async backWhenIdle() {
    if (this.#busy) await new Promise((resolve) => this.#waiting.push(resolve));
    return this.back();
  }

  async #closeAbove(index) {
    if (index < 0 || this.#busy) return false;
    this.#busy = true;
    try {
      const closing = this.#stack.splice(index + 1).reverse();
      const returning = this.#stack.at(-1);
      await this.#change(closing[0].door, returning.door, false, closing[0].route);
      for (const entry of closing) {
        entry.controller?.leave();
        entry.view.destroy();
      }
      await returning.controller?.resume?.();
      return true;
    } finally {
      this.#free();
    }
  }

  /** The change is over: taps count again, and whoever waited for it goes on */
  #free() {
    this.#busy = false;
    for (const resolve of this.#waiting.splice(0)) resolve();
    this.onSettled?.();
  }

  /** The doors that belong in the page now, bottom first: the top screen, and the ones below it while each says keepBelow. */
  #shown() {
    let i = this.#stack.length - 1;
    while (i > 0 && this.#stack[i].route.keepBelow) i -= 1;
    return this.#stack.slice(i).map((entry) => entry.door);
  }

  /** Leave only the doors that belong in the page, in order, without moving one already there (that would restart its CSS motion). */
  #settle() {
    const shown = this.#shown();
    const doors = () => [...this.#root.children].filter((child) => child.classList.contains('pp-door'));
    for (const door of doors()) if (!shown.includes(door)) door.remove();
    shown.forEach((door, i) => {
      const there = doors()[i];
      if (there !== door) this.#root.insertBefore(door, there ?? null);
      door.toggleAttribute('inert', i < shown.length - 1);
    });
  }

  /** Swap the leaving door for the arriving one, with the card shuffle unless it is off. */
  async #change(leaving, arriving, forward, route) {
    const root = this.#root;
    if (!leaving || route.transition === 'none' || this.#reduced()) {
      this.#settle();
      return;
    }
    const moves = forward ? [[leaving, 'is-card-out'], [arriving, 'is-card-up']] : [[leaving, 'is-card-down'], [arriving, 'is-card-back']];
    root.append(...(forward ? [] : this.#shown().filter((door) => door !== arriving)), arriving);
    for (const [door, name] of moves) {
      door.dataset.door = 'y';
      door.classList.add(name);
      door.setAttribute('inert', '');
    }
    await this.#animationEnd(arriving);
    for (const [door, name] of moves) {
      door.dataset.door = 'n';
      door.classList.remove(name);
      door.removeAttribute('inert');
    }
    this.#settle();
  }

  /** Resolves when the door's own animation ends, or after --duration-move + 40ms if that never comes. */
  #animationEnd(door) {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        door.removeEventListener('animationend', onEnd);
        resolve();
      };
      const onEnd = (event) => { if (event.target === door) done(); };
      const timer = setTimeout(done, this.#moveMs() + 40);
      door.addEventListener('animationend', onEnd);
    });
  }

  /** --duration-move in ms (320 if the CSS can't be read). */
  #moveMs() {
    const value = globalThis.getComputedStyle?.(this.#root).getPropertyValue('--duration-move').trim() ?? '';
    const n = parseFloat(value);
    if (!Number.isFinite(n)) return 320;
    return value.endsWith('ms') ? n : value.endsWith('s') ? n * 1000 : n;
  }

  #reduced() {
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    return Boolean(this.#root.closest('[data-motion="reduced"]'));
  }
}

export const router = new Router();
