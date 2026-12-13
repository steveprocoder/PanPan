/* Helper, not on class diagram · schema: the fields of RecipeMatch, one line each (ARCHITECTURE.md section 4) */
export const RecipeMatchSchema = {
  matchId:             { type: 'id' },
  requestedServings:   { type: 'int' },
  availabilityScore:   { type: 'number' },
  expiryPriorityScore: { type: 'number' },
  cookwareScore:       { type: 'number' },
  overallScore:        { type: 'number' },
  maxServings:         { type: 'int' },
  // From the diagram's lines (relationships become fields)
  recipeId:            { type: 'ref', to: 'Recipe', required: true, fromRelationship: true },   // RecipeMatch ───> Recipe [0..* to 1] evaluates
  // NEW DATAPOINT: add one line here.
};
