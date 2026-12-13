/* Helper, not on class diagram · base class of every view: holds its controller and builds its screen element */
import { h } from '../dom.js';

/**
 * A view builds DOM and nothing else. The diagram's show...() methods are its public methods;
 * user actions call this.controller. Views never call models, services or the repository.
 */
export class View {
  constructor(controller = null) {
    this.controller = controller;
    this.el = null;
  }

  /** Build the screen element. Views override this; the default is an empty screen. */
  render() {
    this.el = h('div', { class: 'pp-screen' });
    return this.el;
  }

  /** Called by the router when the screen closes. */
  destroy() {
    this.el?.remove();
    this.el = null;
  }
}
