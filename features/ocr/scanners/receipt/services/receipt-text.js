/* Helper, not on class diagram · how a receipt reads on screen, ported from the prototype: fmtDate, the items and total lines */

/** A receipt's date: Today, Yesterday, or 'Wed 3 Dec' (the prototype's fmtDate; the time of day isn't kept) */
export function fmtDate(isoDate, now = new Date()) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  const day = new Date(y, m - 1, d);
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(day, now)) return 'Today';
  if (same(day, new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return 'Yesterday';
  return day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** '1 item', '7 items' */
export const itemsText = (count) => `${count} ${count === 1 ? 'item' : 'items'}`;

/** '£23.40' */
export const money = (amount) => `£${(Number(amount) || 0).toFixed(2)}`;

/** The date stamped on the receipt photo: '16/12/2026' (the prototype adds the time of day; purchaseDate is a date) */
export function stamp(isoDate) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB');
}
