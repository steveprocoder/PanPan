/* Helper, not on class diagram · schema: the fields of MacroGoal, one line each (ARCHITECTURE.md section 4) */
export const MacroGoalSchema = {
  goalId:                 { type: 'id' },
  dailyEnergyKcal:        { type: 'number' },
  dailyProteinGrams:      { type: 'number' },
  dailyCarbohydrateGrams: { type: 'number' },
  dailyFatGrams:          { type: 'number' },
  // From the diagram's lines (relationships become fields)
  userId:                 { type: 'ref', to: 'UserProfile', required: true, fromRelationship: true },   // UserProfile ◆── MacroGoal [1 to 0..1] sets
  // NEW DATAPOINT: add one line here.
};
