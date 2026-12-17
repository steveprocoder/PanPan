/* Helper, not on class diagram · schema: the fields of ShoppingListEntry, one line each (ARCHITECTURE.md section 4) */
export const ShoppingListEntrySchema = {
  entryId:     { type: 'id' },
  displayName: { type: 'text', required: true },
  amount:      { type: 'number' },
  unit:        { type: 'text' },
  packCount:   { type: 'int', default: 1, min: 1, max: 99 },
  category:    { type: 'text', default: 'Other' },   // the family's foodType
  entrySource: { type: 'enum', values: ['suggestion', 'manual', 'ran-out', 'binned', 'recipe'], default: 'manual' },   // 'recipe' = missing for a recipe
  inBasket:    { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  listId:      { type: 'ref', to: 'ShoppingList', required: true, fromRelationship: true },   // ShoppingList ◆── ShoppingListEntry [1 to 0..*] contains
  itemId:      { type: 'ref', to: 'FoodItem', fromRelationship: true },   // ShoppingListEntry ───> FoodItem [0..* to 0..1] requests
  // NEW DATAPOINT: add one line here.
};
