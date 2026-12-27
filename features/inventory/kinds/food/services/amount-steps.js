/* Helper, not on class diagram · how far one tap on + or − moves an amount of food: small steps for small amounts, down to nothing */

/** One tap, in g or ml: 1 up to 10, 5 up to 50, 10 up to 250, 25 up to 1000, then 50. Counted food goes in halves */
const TAPS = [[10, 1], [50, 5], [250, 10], [1000, 25], [Infinity, 50]];
const HALF = 0.5;
const NEARLY = 1e-9; // 0.1 + 0.2 isn't quite 0.3

/** The next amount up (by 1) or down (by -1), on a round number: 2.6 g goes to 3 or 2. Never under 0 */
export function nextAmount(amount, by, measure) {
  const [, tap] = TAPS.find(([below]) => (by > 0 ? amount < below : amount <= below));
  const step = measure === 'unit' ? HALF : tap;
  const steps = amount / step;
  return Math.max(0, (by > 0 ? Math.floor(steps + NEARLY) + 1 : Math.ceil(steps - NEARLY) - 1) * step);
}
