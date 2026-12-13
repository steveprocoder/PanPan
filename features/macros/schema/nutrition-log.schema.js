/* Helper, not on class diagram · schema: the fields of NutritionLog, one line each (ARCHITECTURE.md section 4) */
export const NutritionLogSchema = {
  logId:  { type: 'id' },
  // From the diagram's lines (relationships become fields)
  userId: { type: 'ref', to: 'UserProfile', required: true, fromRelationship: true },   // UserProfile ◆── NutritionLog [1 to 0..1] owns
  // NEW DATAPOINT: add one line here.
};
