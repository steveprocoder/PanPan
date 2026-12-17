/* Helper, not on class diagram · schema: the fields of ReplenishmentSuggestion, one line each (ARCHITECTURE.md section 4) */
export const ReplenishmentSuggestionSchema = {
  suggestionId:    { type: 'id' },
  reason:          { type: 'enum', values: ['ran-out', 'running-low', 'going-off'], required: true },
  suggestedAmount: { type: 'number' },
  accepted:        { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  familyId:        { type: 'ref', to: 'FoodFamily', required: true, fromRelationship: true },   // ReplenishmentSuggestion ───> FoodFamily [0..* to 1] suggests
  // NEW DATAPOINT: add one line here.
};
