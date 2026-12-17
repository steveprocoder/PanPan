/* Helper, not on class diagram · schema: the fields of Receipt, one line each (ARCHITECTURE.md section 4) */
export const ReceiptSchema = {
  receiptId:    { type: 'id' },
  retailerName: { type: 'text' },
  purchaseDate: { type: 'date' },
  totalPrice:   { type: 'number' },
  imagePath:    { type: 'text' },
  status:       { type: 'enum', values: ['draft', 'confirmed'], default: 'draft' },
  // NEW DATAPOINT: add one line here.
};
