/* Helper, not on class diagram · how food amounts and dates read on screen, ported from the prototype: halves, fmtAmt, amtText, useByText, shortDay, foodName, timeText. In shared/ because the kitchen and the macros both need it, and inventory imports macros */

const DAY_MS = 864e5;
/** From this many days on, a date says its year */
const FAR_DAYS = 335;

/** The food type of the tubs made by cooking: counted in portions */
export const MEAL_PREP = 'Meal prep';

/** A food's full name: 'Milk', 'Chicken (breast)' when its family has more than one item, or the recipe for meal prep */
export function foodName(item, family) {
  return family.foodType !== MEAL_PREP && family.getItems().length > 1 ? `${family.familyName} (${item.itemName})` : family.familyName;
}

/** The time of day of an ISO date-time: '14:05' */
export function timeText(isoDateTime) {
  return new Date(isoDateTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

/** A number in halves: 3, 1½, ½ (anything under a quarter is dropped; nothing is '0') */
export function halves(n) {
  const whole = Math.floor(n + 1e-9);
  const half = n - whole >= 0.25;
  return ((whole ? String(whole) : '') + (half ? '½' : '')) || '0';
}

const tenths = (n) => Math.round(n * 10) / 10;

/** An amount in an item's own measure: 450 g, 2.5 g, 1.2 kg, 500 ml, 1 l, ×3, ×1½ */
export function fmtAmt(measure, amount) {
  if (measure === 'unit') return '×' + halves(amount);
  if (measure === 'ml') return amount >= 1000 ? +(amount / 1000).toFixed(2) + ' l' : tenths(amount) + ' ml';
  return amount >= 1000 ? +(amount / 1000).toFixed(2) + ' kg' : tenths(amount) + ' g';
}

/** How an amount reads: meal prep in portions ('1 portion', '1½ portions'), everything else as fmtAmt */
export function amtText(measure, amount, mealPrep = false) {
  if (mealPrep) return halves(amount) + (amount <= 1 ? ' portion' : ' portions');
  return fmtAmt(measure, amount);
}

/** When to use it by, from days left: Expired, Today, Tomorrow, In 5 days, Wed 3 Dec, In about 3 weeks ... */
export function useByText(days, now = Date.now()) {
  if (days < 0) return 'Expired';
  if (days === 0) return 'Today';
  if (days <= 1) return 'Tomorrow';
  if (days < 14) return 'In ' + days + ' days, ' + dayName(days, now);
  if (days < 60) return 'In about ' + Math.round(days / 7) + ' weeks';
  if (days < 365) return 'In about ' + Math.round(days / 30) + ' months';
  return 'Over a year';
}

/** A short day: Expired, Today, Tomorrow, or the date ('Wed 3 Dec') */
export function shortDay(days, now = Date.now()) {
  if (days < 0) return 'Expired';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return dayName(days, now);
}

/** 'Wed 3 Dec', or '3 Dec 2028' when it is so far off that the day alone could be this year's */
function dayName(days, now) {
  const far = days >= FAR_DAYS;
  return new Date(now + days * DAY_MS).toLocaleDateString('en-GB', { ...(far ? { year: 'numeric' } : { weekday: 'short' }), day: 'numeric', month: 'short' });
}
