/* Helper, not on class diagram · what else a food label says, for a packaged food you scan: its name, what one serving is called, and what kind of food it is */

/** Words a label starts with when it gives no product name */
const HEADING = /nutrition|typical values|^per\b|energy|serving/i;

/** 'Protein bar\nNutrition information\nPer bar (60g)…\nFood type: Chocolate' → { name: 'Protein bar', unit: 'bar', foodType: 'Chocolate' }. What it doesn't say is null */
export function labelDetails(rawText) {
  const text = String(rawText ?? '');
  const first = text.split('\n')[0].trim();
  const [, unit = null] = /^\s*per\s+([a-z]+)\s*\(/im.exec(text) ?? [];
  const [, foodType = null] = /^\s*food type:\s*(.+?)\s*$/im.exec(text) ?? [];
  return { name: first && !HEADING.test(first) ? first : null, unit: unit && unit.toLowerCase() !== 'serving' ? unit.toLowerCase() : null, foodType };
}
