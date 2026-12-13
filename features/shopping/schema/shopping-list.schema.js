/* Helper, not on class diagram · schema: the fields of ShoppingList, one line each (ARCHITECTURE.md section 4) */
export const ShoppingListSchema = {
  listId:      { type: 'id' },
  lastUpdated: { type: 'datetime' },
  status:      { type: 'text' },
  // NEW DATAPOINT: add one line here.
};
