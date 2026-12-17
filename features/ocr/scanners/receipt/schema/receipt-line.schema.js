/* Helper, not on class diagram · schema: the fields of ReceiptLine, one line each (ARCHITECTURE.md section 4) */
export const ReceiptLineSchema = {
  lineId:      { type: 'id' },
  printedName: { type: 'text' },
  quantity:    { type: 'number' },
  unit:        { type: 'text' },
  linePrice:   { type: 'number' },
  confidence:  { type: 'number' },
  foodLine:    { type: 'bool', default: true },
  confirmed:   { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  receiptId:   { type: 'ref', to: 'Receipt', required: true, fromRelationship: true },   // Receipt ◆── ReceiptLine [1 to 0..*] contains
  itemId:      { type: 'ref', to: 'FoodItem', fromRelationship: true },   // ReceiptLine ───> FoodItem [0..* to 0..1] matched to
  // NEW DATAPOINT: add one line here.
};
