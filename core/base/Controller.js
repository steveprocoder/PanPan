/* Helper, not on class diagram · base class of every controller: the router attaches its view and tells it when its screen opens, is on top again and closes */

/**
 * A controller holds the screen logic: it calls models and services, saves through LocalRepository,
 * then calls this.view.show...().
 */
export class Controller {
  constructor() {
    this.view = null;
  }

  /** Called by the router before the screen is shown. */
  attach(view) {
    this.view = view;
  }

  /** Called by the router when the screen opens. params come from router.go(name, params). */
  enter(params = {}) {}

  /** Called by the router when the screen above this one has closed, so this one is on top again. */
  resume() {}

  /** Called by the router when the screen closes. */
  leave() {}
}
