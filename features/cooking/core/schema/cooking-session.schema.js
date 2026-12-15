/* Helper, not on class diagram · schema: the fields of CookingSession, one line each (ARCHITECTURE.md section 4) */
export const CookingSessionSchema = {
  sessionId:        { type: 'id' },
  servings:         { type: 'int' },
  currentStepIndex: { type: 'int' },
  guidanceMode:     { type: 'text' },
  status:           { type: 'text' },
  // From the diagram's lines (relationships become fields)
  recipeId:         { type: 'ref', to: 'Recipe', required: true, fromRelationship: true },   // CookingSession ───> Recipe [0..* to 1] follows
  arSessionId:      { type: 'ref', to: 'ARSession', fromRelationship: true },   // CookingSession ◇── ARSession [1 to 0..1] may use (aggregation: the whole holds the id)
  deviceId:         { type: 'ref', to: 'HeadsetConnection', fromRelationship: true },   // CookingSession ◇── HeadsetConnection [0..* to 0..1] may use (aggregation: the whole holds the id)
  // NEW DATAPOINT: add one line here.
};
