/* Helper, not on class diagram · for the scan screen's flash: is motion reduced, and waiting as long as a duration token says (the same as the inventory kind's views/parts/motion.js, which features may not import; move both to core/util when the team agrees) */

/** True when the phone or the system asks for less motion */
export function motionReduced(el) {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  return Boolean(el?.closest('[data-motion="reduced"]'));
}

/** Wait as long as a duration token says, in ms (fallback if the CSS can't be read), or no time at all when motion is reduced */
export function waitFor(el, token, fallback) {
  if (motionReduced(el)) return Promise.resolve();
  const value = getComputedStyle(el).getPropertyValue(token).trim();
  const n = parseFloat(value);
  const ms = !Number.isFinite(n) ? fallback : value.endsWith('ms') ? n : value.endsWith('s') ? n * 1000 : n;
  return new Promise((resolve) => { setTimeout(resolve, ms); });
}
