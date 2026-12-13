/* Helper, not on class diagram · schema: the fields of FoodBatch, one line each (ARCHITECTURE.md section 4) */
export const FoodBatchSchema = {
  batchId:        { type: 'id' },
  itemId:         { type: 'ref', to: 'FoodItem', required: true, fromRelationship: true },          // FoodItem ──── FoodBatch [1 to 0..*] defines
  locationId:     { type: 'ref', to: 'StorageLocation', required: true, fromRelationship: true },   // FoodBatch ───> StorageLocation [0..* to 1] stored in
  inventoryId:    { type: 'ref', to: 'InventoryStore', required: true, fromRelationship: true },    // InventoryStore ◆── FoodBatch [1 to 0..*] contains
  amount:         { type: 'number', min: 0, required: true },
  purchaseDate:   { type: 'date' },
  bestBeforeDate: { type: 'date' },
  opened:         { type: 'bool', default: false },
  entrySource:    { type: 'enum', values: ['receipt', 'manual', 'cooked'], default: 'manual' },
  // NEW DATAPOINT: add one line here.
};
