/* Helper, not on class diagram · schema: the fields of NutritionProfile, one line each (ARCHITECTURE.md section 4) */
export const NutritionProfileSchema = {
  profileId:           { type: 'id' },
  dataSource:          { type: 'text' },
  preparationState:    { type: 'text' },
  kcalPer100g:         { type: 'number' },
  proteinPer100g:      { type: 'number' },
  carbohydratePer100g: { type: 'number' },
  fatPer100g:          { type: 'number' },
  // NEW DATAPOINT: add one line here.
};
