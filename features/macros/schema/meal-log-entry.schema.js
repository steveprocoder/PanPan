/* Helper, not on class diagram · schema: the fields of MealLogEntry, one line each (ARCHITECTURE.md section 4) */
export const MealLogEntrySchema = {
  entryId:        { type: 'id' },
  mealType:       { type: 'text' },   // breakfast, lunch, snack or dinner, from the time of day. No screen shows it
  description:    { type: 'text' },
  eatenAt:        { type: 'datetime', required: true },   // in the phone's own time, with no time zone
  portionAmount:  { type: 'number', min: 0 },   // how many portions
  portionUnit:    { type: 'text' },   // what one portion is: 'bowl', '100 g', '1 unit', '2 eggs' (loggedAmount in services/macro-text.js)
  entrySource:    { type: 'text' },   // food, plate, typed, label, recipe or cooked
  estimateStatus: { type: 'text' },   // complete or incomplete, as MacroEstimate's
  // From the diagram's lines (relationships become fields)
  logId:          { type: 'ref', to: 'NutritionLog', required: true, fromRelationship: true },   // NutritionLog ◆── MealLogEntry [1 to 0..*] records
  macroSnapshot:  { type: 'object', of: 'MacroValues', required: true, fromRelationship: true },   // MealLogEntry ◆── MacroValues [1 to 1] stores snapshot (MacroValues has no id, so it is held inside)
  recipeId:       { type: 'ref', to: 'Recipe', fromRelationship: true },   // MealLogEntry ───> Recipe [0..* to 0..1] recipe source
  itemId:         { type: 'ref', to: 'FoodItem', fromRelationship: true },   // MealLogEntry ───> FoodItem [0..* to 0..1] food source
  sessionId:      { type: 'ref', to: 'CookingSession', fromRelationship: true },   // MealLogEntry ───> CookingSession [0..* to 0..1] cooked meal source
  // NEW DATAPOINT: add one line here.
};
