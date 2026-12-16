/* Helper, not on class diagram · MOCK receipt samples: the printed text MockEngine plays back for 'mock:receipt/<n>', as the prototype's shoot() builds a receipt (Phase 3) */

/** Every line costs this, so the total is lines × £2.35 (the prototype's Math.round(lines.length * 235) / 100) */
export const LINE_PRICE = 2.35;
const SHOP = 'GREENFIELD MARKET';

/**
 * The receipts that play in turn: the lines to print, as { name, qty } (qty as printed: 1L, 400G, ×6).
 * The first is the prototype's fallback (milk, bread, eggs). Every third line (the second, the fifth ...) is garbled when printed.
 */
export const SAMPLE_SETS = [
  [{ name: 'MILK', qty: '1L' }, { name: 'BREAD', qty: '×1' }, { name: 'EGGS', qty: '×6' }],
  [{ name: 'CHKN BREAST', qty: '×2' }, { name: 'TOMATOES', qty: '×6' }, { name: 'CHEDDAR', qty: '400G' }, { name: 'BROCCOLI', qty: '×1' }, { name: 'ONIONS', qty: '×3' }],
  [{ name: 'PENNE', qty: '500G' }, { name: 'BASMATI', qty: '1KG' }, { name: 'GARLIC', qty: '×1' }, { name: 'APPLES', qty: '×4' }, { name: 'BANANAS', qty: '×6' }],
  [{ name: 'STEAK', qty: '×2' }, { name: 'FISH', qty: '×2' }, { name: 'BACON', qty: '300G' }, { name: 'YOGHURT', qty: '500G' }, { name: 'JUICE', qty: '1L' }, { name: 'BUTTER', qty: '250G' }],
];

/** A receipt with nothing to eat on it, so the no-food path can be tried (mock:receipt/empty) */
export const NO_FOOD_LINES = [{ name: 'BAG FOR LIFE', qty: '' }];

/** MOCK: OCR comes back unsure on every third line, with the vowels gone and the name cut short (the prototype's rule) */
export const garble = (name) => name.replace(/[AEIOU]/g, '').slice(0, 10);

const two = (n) => String(n).padStart(2, '0');

/** The printed receipt: shop, date and time, one line per item (every third one garbled), a carrier bag, TOTAL and the card line */
export function printReceipt(lines, now = new Date()) {
  const items = lines.map(({ name, qty }, i) => ({ name: i % 3 === 1 ? garble(name) : name, qty }));
  items.push({ name: 'CARRIER BAG', qty: '' });
  const price = `£${LINE_PRICE.toFixed(2)}`;
  return [
    SHOP,
    `${two(now.getDate())}/${two(now.getMonth() + 1)}/${now.getFullYear()} ${two(now.getHours())}:${two(now.getMinutes())}`,
    ...items.map(({ name, qty }) => [name, qty, price].filter(Boolean).join('  ')),
    `TOTAL  £${(Math.round(items.length * LINE_PRICE * 100) / 100).toFixed(2)}`,
    'PAID BY CARD ****4821',
  ].join('\n');
}

/**
 * What the receipt scanner's mockSamples() gives MockEngine: { kinds, async text(rest) }.
 * linesToPrint(n) → [{ name, qty }] says what the n-th scan prints; the scanner passes one that reads the shopping list (list-lines.js).
 * It is called on every text(), so a receipt always prints the list as it is now, even though MockEngine keeps these samples.
 * No lines (an empty list) means SAMPLE_SETS in turn.
 */
export function receiptSamples({ linesToPrint = () => [] } = {}) {
  return {
    kinds: ['receipt'],
    async text(rest) {
      if (rest === 'empty') return printReceipt(NO_FOOD_LINES);
      const n = Number.parseInt(rest, 10) || 0;
      const lines = await linesToPrint(n);
      return printReceipt(lines?.length ? lines : SAMPLE_SETS[n % SAMPLE_SETS.length]);
    },
  };
}
