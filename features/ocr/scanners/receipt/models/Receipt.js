/* Receipt «M» · diagram V2 · feature: ocr/receipt · status: stub */
import { Model } from '../../../../../core/base/Model.js';
import { ReceiptSchema } from '../schema/receipt.schema.js';

/**
 * Fields: ReceiptSchema in ../schema/receipt.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── ReceiptLine [1 to 0..*] (composition) contains
 */
export class Receipt extends Model {
  static schema = ReceiptSchema;
  static collection = 'receipts';

  /** +addLine(ReceiptLine line) void */
  addLine(line) {
    throw new Error('Not built yet: Receipt.addLine');
  }

  /** +removeLine(String lineId) bool */
  removeLine(lineId) {
    throw new Error('Not built yet: Receipt.removeLine');
  }

  /** +getConfirmedLines() List<ReceiptLine> */
  getConfirmedLines() {
    throw new Error('Not built yet: Receipt.getConfirmedLines');
  }

  /** +confirm() void */
  confirm() {
    throw new Error('Not built yet: Receipt.confirm');
  }
}
