/* Helper, not on class diagram · the mode contract: what every cooking mode (phone, AR, headset) provides; check(mode) throws if a field is missing */
import { EMOJI } from '../../../design-system/icons/icons.js';

/**
 * @typedef {Object} Mode
 * @property {string} id      short name, e.g. 'phone'
 * @property {string} icon    a PanPan.Emoji name (must be in design-system/icons/icons.js)
 * @property {string} route   the name of its cooking screen, e.g. 'cook-phone'
 * @property {(session: CookingSession) => void} start   start guiding this cooking session (it may return a promise, for when its screen is open)
 * @property {() => void} stop                          stop guiding
 * @property {string|null} fallback   the mode to use if this one fails ('phone'), or null
 */

const FIELDS = {
  id: 'string',
  icon: 'string',
  route: 'string',
  start: 'function',
  stop: 'function',
};

/** Throws if the mode is missing a field or has the wrong type; returns the mode. */
export function check(mode) {
  for (const [field, type] of Object.entries(FIELDS)) {
    const value = mode?.[field];
    if (typeof value !== type || value === null) {
      throw new Error(`Cooking mode '${mode?.id ?? '?'}' needs ${field} (${type})`);
    }
  }
  if (!mode || !('fallback' in mode) || (mode.fallback !== null && typeof mode.fallback !== 'string')) {
    throw new Error(`Cooking mode '${mode?.id ?? '?'}' needs fallback (a mode id, or null)`);
  }
  if (!Object.hasOwn(EMOJI, mode.icon)) throw new Error(`Cooking mode '${mode.id}' icon '${mode.icon}' is not an icon in icons.js`);
  return mode;
}
