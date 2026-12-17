/* Helper, not on class diagram · schema: the fields of InventoryStore, one line each (ARCHITECTURE.md section 4) */
export const InventoryStoreSchema = {
  inventoryId: { type: 'id' },
  lastUpdated: { type: 'datetime' },
  // From the diagram's lines (relationships become fields)
  cookwareIds: { type: 'list', of: 'ref', to: 'CookwareItem', fromRelationship: true },   // InventoryStore ◇── CookwareItem [1 to 0..*] records (aggregation: the whole lists its parts)
  // NEW DATAPOINT: add one line here.
};
