/* Helper, not on class diagram · schema: the fields of CookingTimer, one line each (ARCHITECTURE.md section 4) */
export const CookingTimerSchema = {
  timerId:          { type: 'id' },
  durationSeconds:  { type: 'int' },
  remainingSeconds: { type: 'int' },
  status:           { type: 'text' },
  // From the diagram's lines (relationships become fields)
  sessionId:        { type: 'ref', to: 'CookingSession', required: true, fromRelationship: true },   // CookingSession ◆── CookingTimer [1 to 0..*] owns
  stepId:           { type: 'ref', to: 'RecipeStep', fromRelationship: true },   // CookingTimer ───> RecipeStep [0..* to 0..1] times
  // NEW DATAPOINT: add one line here.
};
