/* Helper, not on class diagram · the screen stack: go(name) opens a screen, back() returns to the one before (card-shuffle transitions come in Phase 1) */
import { clear } from './dom.js';

/**
 * A route is { name, view, controller }: view is a View class, controller a Controller class (optional).
 * Features list their routes in index.js; app.js registers them all.
 */
export class Router {
  #routes = new Map();
  #stack = [];
  #root = null;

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

  /** Open a screen on top of the current one. */
  go(name, params = {}) {
    const route = this.#routes.get(name);
    if (!route) throw new Error(`No screen called '${name}'`);
    const controller = route.controller ? new route.controller() : null;
    const view = new route.view(controller);
    controller?.attach(view);
    const el = view.render();
    this.#stack.push({ name, view, controller, el });
    this.#show(el);
    controller?.enter(params);
  }

  /** Close the top screen. Returns false when there is nothing to go back to. */
  back() {
    if (this.#stack.length < 2) return false;
    const leaving = this.#stack.pop();
    leaving.controller?.leave();
    leaving.view.destroy();
    this.#show(this.#stack.at(-1).el);
    return true;
  }

  #show(el) {
    if (!this.#root) throw new Error('Router is not mounted');
    clear(this.#root);
    this.#root.append(el);
  }
}

export const router = new Router();
