/* Helper, not on class diagram · schema: the fields of ARQuantityEstimate, one line each (ARCHITECTURE.md section 4) */
export const ARQuantityEstimateSchema = {
  estimateId:      { type: 'id' },
  targetAmount:    { type: 'number' },
  estimatedAmount: { type: 'number' },
  unit:            { type: 'text' },
  confidence:      { type: 'number' },
  scanCount:       { type: 'int' },
  userConfirmed:   { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  arSessionId:     { type: 'ref', to: 'ARSession', required: true, fromRelationship: true },   // ARSession ◆── ARQuantityEstimate [1 to 0..*] measures
  ingredientId:    { type: 'ref', to: 'RecipeIngredient', required: true, fromRelationship: true },   // ARQuantityEstimate ───> RecipeIngredient [0..* to 1] targets
  // NEW DATAPOINT: add one line here.
};
