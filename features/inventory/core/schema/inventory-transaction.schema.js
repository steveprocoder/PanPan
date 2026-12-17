/* Helper, not on class diagram · schema: the fields of InventoryTransaction, one line each (ARCHITECTURE.md section 4) */
export const InventoryTransactionSchema = {
  transactionId:   { type: 'id' },
  transactionType: { type: 'enum', values: ['bin', 'plate', 'used', 'add', 'edit'], required: true },   // binned, eaten (plate), used up, added, changed
  amount:          { type: 'number' },
  occurredAt:      { type: 'datetime' },
  reversed:        { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  inventoryId:     { type: 'ref', to: 'InventoryStore', required: true, fromRelationship: true },   // InventoryStore ◆── InventoryTransaction [1 to 0..*] logs
  batchId:         { type: 'ref', to: 'FoodBatch', required: true, fromRelationship: true },   // InventoryTransaction ───> FoodBatch [0..* to 1] changes
  // The diagram's Map before: the batch as it was (itemId, amount, bestBeforeDate, opened, locationId), so undo can put it back; only the itemId for 'add'
  before:          { type: 'object' },
  // NEW DATAPOINT: add one line here.
};
