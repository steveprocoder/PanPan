/* Helper, not on class diagram · schema: the fields of RecipeFilter, one line each (ARCHITECTURE.md section 4) */
export const RecipeFilterSchema = {
  mealType:              { type: 'text' },
  maxPreparationMinutes: { type: 'int' },
  dietaryPreferences:    { type: 'list', of: 'text' },
  prioritisedFamilyIds:  { type: 'list', of: 'ref', to: 'FoodFamily' },
  // NEW DATAPOINT: add one line here.
};
