/* ReceiptLine «M» · diagram V2 · feature: ocr/receipt · status: built */
import { Model } from '../../../../../core/base/Model.js';
import { ReceiptLineSchema } from '../schema/receipt-line.schema.js';
import { UnitConversionService } from '../../../../../shared/catalogue/services/UnitConversionService.js';

/** A matched line scoring under this is unsure: the review screen shows it amber, to be fixed (the prototype's 0.75) */
export const UNSURE_BELOW = 0.75;

const units = new UnitConversionService();
const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Note on diagram: Only confirmed lines enter the inventory.
 * Fields: ReceiptLineSchema in ../schema/receipt-line.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodItem [0..* to 0..1] (association) matched to
 *
 * quantity and unit are the amount in the matched food's own measure (g, ml or unit). Straight from the parser a line holds
 * the amount as printed (unit 'g', 'ml' or 'unit', or none), and assignItem() turns it into the food's own measure.
 * confidence is the match score from FoodMatchingService (0 to 1); under 0.75 the line is unsure.
 * The last three operations are on the diagram's ReceiptLine as well as on UnitConversionService, which they use.
 */
export class ReceiptLine extends Model {
  static schema = ReceiptLineSchema;
  static collection = 'receiptLines';

  /**
   * +assignItem(FoodItem item) void
   * The first food a line gets keeps the printed amount, in the food's own measure (a pack when nothing is printed or it can't
   * be converted). Another food replaces it with its pack (the prototype's fixLine); the same food changes nothing.
   */
  assignItem(item) {
    if (this.itemId === item.itemId) return;
    const first = this.itemId == null;
    this.itemId = item.itemId;
    const printed = first && this.quantity > 0 && this.unit;
    if (printed && this.unit === item.measure) return;
    if (printed && this.canConvertToGrams(this.unit, item) && this.canConvertToGrams(item.measure, item)) {
      this.quantity = round2(units.convert(this.quantity, this.unit, item.measure, item));
    } else {
      this.quantity = item.usualPackSize;
    }
    this.unit = item.measure;
  }

  /** +correctQuantity(float quantity, String unit) void · ignored unless it is a number above 0 */
  correctQuantity(quantity, unit) {
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || !(quantity > 0)) return;
    this.quantity = quantity;
    if (unit) this.unit = unit;
  }

  /** +correctName(String name) void · the name as the line now reads (an empty name is ignored) */
  correctName(name) {
    const text = String(name ?? '').trim();
    if (text) this.printedName = text;
  }

  /** +confirm() void · the line may enter the inventory: only a food line with a food */
  confirm() {
    if (this.foodLine && this.itemId) this.confirmed = true;
  }

  /** +unitsToGrams(float units, FoodItem item) float */
  unitsToGrams(count, item) {
    return units.unitsToGrams(count, item);
  }

  /** +gramsToUnits(float grams, FoodItem item) float */
  gramsToUnits(grams, item) {
    return units.gramsToUnits(grams, item);
  }

  /** +canConvertToGrams(String unit, FoodItem item) bool */
  canConvertToGrams(unit, item) {
    return units.canConvertToGrams(unit, item);
  }
}
