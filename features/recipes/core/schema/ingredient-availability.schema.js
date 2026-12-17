/* Helper, not on class diagram · schema: the fields of IngredientAvailability, one line each (ARCHITECTURE.md section 4) */
export const IngredientAvailabilitySchema = {
  requiredGrams:  { type: 'number' },
  availableGrams: { type: 'number' },
  shortfallGrams: { type: 'number' },
  status:         { type: 'enum', values: ['HAVE', 'PARTIAL', 'MISSING', 'UNVERIFIED'] },
  // From the diagram's lines (relationships become fields)
  matchId:        { type: 'ref', to: 'RecipeMatch', required: true, fromRelationship: true },   // RecipeMatch ◆── IngredientAvailability [1 to 0..*] reports
  ingredientId:   { type: 'ref', to: 'RecipeIngredient', required: true, fromRelationship: true },   // IngredientAvailability ───> RecipeIngredient [0..* to 1] checks
  // NEW DATAPOINT: add one line here.
};
