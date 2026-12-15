/* ReceiptParser «M» · diagram V2 · feature: ocr/receipt · status: built */
import { Receipt } from '../models/Receipt.js';
import { ReceiptLine } from '../models/ReceiptLine.js';
import { newId } from '../../../../../core/util/ids.js';
import { today } from '../../../../../core/util/dates.js';

/** Words that mark a line as something other than food (BAG covers CARRIER BAG and BAG FOR LIFE) */
export const NON_FOOD_WORDS = ['BAG', 'CARRIER BAG', 'BAG FOR LIFE', 'SUBTOTAL', 'VAT', 'CARD', 'CHANGE', 'TOTAL'];

/** An item line: the name, then an optional printed amount (1L, 400G, 1.2KG, ×6), then the price */
const ITEM_LINE = /^(.+?)\s+(?:(\d+(?:\.\d+)?)\s?(KG|G|ML|CL|L)\s+|[×X](\d+(?:\.\d+)?)\s+)?£?(\d+\.\d{2})$/i;
const TOTAL_LINE = /^TOTAL\s+£?(\d+\.\d{2})$/i;
const DATE = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})/;
/** What one printed unit is, in grams or millilitres: [how many, g or ml] */
const SCALE = { KG: [1000, 'g'], G: [1, 'g'], L: [1000, 'ml'], CL: [10, 'ml'], ML: [1, 'ml'] };
const NON_FOOD = new RegExp(`\\b(?:${NON_FOOD_WORDS.map((word) => word.replace(/ /g, '\\s+')).join('|')})\\b`, 'i');

const textLines = (rawText) => String(rawText ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

/**
 * Links on the diagram:
 *   - - > Receipt (dependency) creates
 *
 * Reads the text OCR gives: the shop on the first line, the date, one line per item with its price, and TOTAL. It never
 * matches foods or saves: ReceiptController matches the lines (FoodMatchingService), then asks removeNonFoodLines.
 * Printed amounts are kept as quantity and unit (g, ml or unit); ReceiptLine.assignItem() puts them in the food's own measure.
 */
export class ReceiptParser {
  /** +parse(String rawText) Receipt · a draft with its lines, not saved */
  parse(rawText) {
    const lines = textLines(rawText);
    const receipt = new Receipt({
      receiptId: newId('rcpt'),
      retailerName: lines.length && !DATE.test(lines[0]) && !ITEM_LINE.test(lines[0]) ? lines[0] : null,
      purchaseDate: this.extractPurchaseDate(rawText),
      totalPrice: Number(lines.map((line) => TOTAL_LINE.exec(line)).find(Boolean)?.[1] ?? 0),
      status: 'draft',
    });
    for (const line of this.extractLines(rawText)) receipt.addLine(line);
    return receipt;
  }

  /** +extractLines(String rawText) List<ReceiptLine> · every line that ends in a price, except TOTAL, in printed order */
  extractLines(rawText) {
    const found = [];
    for (const text of textLines(rawText)) {
      if (TOTAL_LINE.test(text)) continue;
      const [, name, amount, measure, times, price] = ITEM_LINE.exec(text) ?? [];
      if (!name) continue;
      const [scale, unit] = measure ? SCALE[measure.toUpperCase()] : [1, times ? 'unit' : null];
      const quantity = measure ? Number(amount) * scale : times ? Number(times) : null;
      found.push(new ReceiptLine({
        lineId: newId('line'), printedName: name.trim(), quantity, unit, linePrice: Number(price), confidence: 1, foodLine: true, confirmed: false,
      }));
    }
    return found;
  }

  /** +extractPurchaseDate(String rawText) Date · 'YYYY-MM-DD' from the day/month/year on the receipt; today if there is none */
  extractPurchaseDate(rawText) {
    const [, day, month, year] = DATE.exec(String(rawText ?? '')) ?? [];
    if (!day || Number(month) > 12 || Number(month) < 1 || Number(day) > 31 || Number(day) < 1) return today();
    return `${year.length === 2 ? '20' + year : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  /**
   * +removeNonFoodLines(List<ReceiptLine> lines) List<ReceiptLine>
   * Marks every line that matched no food (no itemId), or has a non-food word, as foodLine false, and gives back only the food
   * ones. The lines passed in stay on the receipt, greyed, as the prototype does.
   */
  removeNonFoodLines(lines) {
    for (const line of lines) {
      if (!line.itemId || NON_FOOD.test(line.printedName)) line.foodLine = false;
    }
    return lines.filter((line) => line.foodLine);
  }
}
