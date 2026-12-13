/* Helper, not on class diagram · schema: the fields of FoodFamily, one line each (ARCHITECTURE.md section 4) */
export const FoodFamilySchema = {
  familyId:        { type: 'id' },
  familyName:      { type: 'text' },
  foodType:        { type: 'text' },
  iconName:        { type: 'text' },
  runningLowGrams: { type: 'number' },
  // NEW DATAPOINT: add one line here.
};
