/* Helper, not on class diagram · schema: the fields of MacroGoal, one line each (ARCHITECTURE.md section 4) */
export const MacroGoalSchema = {
  goalId:                 { type: 'id' },
  dailyEnergyKcal:        { type: 'number', required: true, min: 800, max: 5000 },
  dailyProteinGrams:      { type: 'number', required: true, min: 0, max: 400 },
  dailyCarbohydrateGrams: { type: 'number', required: true, min: 0, max: 600 },
  dailyFatGrams:          { type: 'number', required: true, min: 0, max: 250 },
  // From the diagram's lines (relationships become fields)
  userId:                 { type: 'ref', to: 'UserProfile', required: true, fromRelationship: true },   // UserProfile ◆── MacroGoal [1 to 0..1] sets
  // NEW DATAPOINT: add one line here.
};
