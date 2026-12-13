/* Helper, not on class diagram · schema: the fields of RecipeIngredient, one line each (ARCHITECTURE.md section 4) */
export const RecipeIngredientSchema = {
  ingredientId:   { type: 'id' },
  displayText:    { type: 'text' },
  sourceQuantity: { type: 'number' },
  sourceUnit:     { type: 'text' },
  baseGrams:      { type: 'number' },
  quantityKnown:  { type: 'bool' },
  gramsKnown:     { type: 'bool' },
  optional:       { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  recipeId:       { type: 'ref', to: 'Recipe', required: true, fromRelationship: true },   // Recipe ◆── RecipeIngredient [1 to 0..*] contains
  familyId:       { type: 'ref', to: 'FoodFamily', fromRelationship: true },   // RecipeIngredient ───> FoodFamily [0..* to 0..1] matched family
  itemId:         { type: 'ref', to: 'FoodItem', fromRelationship: true },   // RecipeIngredient ───> FoodItem [0..* to 0..1] chosen item
  // NEW DATAPOINT: add one line here.
};
