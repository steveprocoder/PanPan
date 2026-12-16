/* Helper, not on class diagram · schema: the fields of ShoppingList, one line each (ARCHITECTURE.md section 4) */
export const ShoppingListSchema = {
  listId:      { type: 'id' },
  lastUpdated: { type: 'datetime' },
  status:      { type: 'enum', values: ['draft', 'active', 'done'], default: 'draft', required: true },   // Shopping Day's picks, My List, finished or deleted
  // NEW DATAPOINT: add one line here.
};
