/* Receipt «M» · diagram V2 · feature: ocr/receipt · status: built */
import { Model } from '../../../../../core/base/Model.js';
import { ReceiptSchema } from '../schema/receipt.schema.js';

/**
 * Fields: ReceiptSchema in ../schema/receipt.schema.js (a new field is one line there).
 * Links on the diagram:
 *   ◆── ReceiptLine [1 to 0..*] (composition) contains
 *
 * status is 'draft' until confirm(); a confirmed receipt stays confirmed (the prototype can't confirm a shop twice).
 * lines holds every printed item line, food or not (the prototype greys the non-food ones). LocalRepository.loadReceipts()
 * fills it in memory from the receiptLines collection; it is not a field of the receipt's own record.
 * purchaseDate is a date ('YYYY-MM-DD'): the time of day printed on a receipt is not kept.
 */
export class Receipt extends Model {
  static schema = ReceiptSchema;
  static collection = 'receipts';

  lines = [];

  /** +addLine(ReceiptLine line) void · the line joins this receipt; a line with the same id is replaced in its place */
  addLine(line) {
    line.receiptId = this.receiptId;
    const at = this.lines.findIndex((l) => l.lineId === line.lineId);
    if (at >= 0) this.lines[at] = line;
    else this.lines.push(line);
  }

  /** +removeLine(String lineId) bool · false if there is no such line */
  removeLine(lineId) {
    const at = this.lines.findIndex((l) => l.lineId === lineId);
    if (at < 0) return false;
    this.lines.splice(at, 1);
    return true;
  }

  /** +getConfirmedLines() List<ReceiptLine> · the food lines that were confirmed: only these enter the inventory */
  getConfirmedLines() {
    return this.lines.filter((line) => line.confirmed && line.foodLine);
  }

  /** +confirm() void · the shop is in the kitchen; a confirmed receipt stays confirmed */
  confirm() {
    this.status = 'confirmed';
  }
}
