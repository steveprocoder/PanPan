/* Helper, not on class diagram · schema: the fields of FoodItem, one line each (ARCHITECTURE.md section 4) */
export const FoodItemSchema = {
  itemId:            { type: 'id' },
  itemName:          { type: 'text' },
  measure:           { type: 'text' },
  gramsPerUnit:      { type: 'number' },
  usualPackSize:     { type: 'number' },
  shelfLifeDays:     { type: 'int' },
  defaultLocationId: { type: 'ref', to: 'StorageLocation' },
  aliases:           { type: 'list', of: 'text' },
  // From the diagram's lines (relationships become fields)
  familyId:          { type: 'ref', to: 'FoodFamily', required: true, fromRelationship: true },   // FoodFamily ◆── FoodItem [1 to 1..*] groups
  profileId:         { type: 'ref', to: 'NutritionProfile', fromRelationship: true },   // FoodItem ───> NutritionProfile [0..* to 0..1] uses
  // NEW DATAPOINT: add one line here.
};
