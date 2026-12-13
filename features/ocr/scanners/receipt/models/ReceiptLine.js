/* ReceiptLine «M» · diagram V2 · feature: ocr/receipt · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { ReceiptLineSchema } from '../schema/receipt-line.schema.js';

/**
 * Note on diagram: Only confirmed lines enter the inventory.
 * Fields: ReceiptLineSchema in ../schema/receipt-line.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ───> FoodItem [0..* to 0..1] (association) matched to
 */
export class ReceiptLine extends Model {
  static schema = ReceiptLineSchema;
  static collection = 'receiptLines';

  /** +assignItem(FoodItem item) void */
  assignItem(item) {
    throw new Error('Not built yet: ReceiptLine.assignItem');
  }

  /** +correctQuantity(float quantity, String unit) void */
  correctQuantity(quantity, unit) {
    throw new Error('Not built yet: ReceiptLine.correctQuantity');
  }

  /** +correctName(String name) void */
  correctName(name) {
    throw new Error('Not built yet: ReceiptLine.correctName');
  }

  /** +confirm() void */
  confirm() {
    throw new Error('Not built yet: ReceiptLine.confirm');
  }

  /** +reject() void */
  reject() {
    throw new Error('Not built yet: ReceiptLine.reject');
  }
}
