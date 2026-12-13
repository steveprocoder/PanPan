/* Helper, not on class diagram · schema: the fields of RecipeStep, one line each (ARCHITECTURE.md section 4) */
export const RecipeStepSchema = {
  stepId:                { type: 'id' },
  stepNumber:            { type: 'int' },
  instruction:           { type: 'text' },
  timerSeconds:          { type: 'int' },
  imagePath:             { type: 'text' },
  videoTimestampSeconds: { type: 'int' },
  // From the diagram's lines (relationships become fields)
  recipeId:              { type: 'ref', to: 'Recipe', required: true, fromRelationship: true },   // Recipe ◆── RecipeStep [1 to 0..*] contains
  ingredientIds:         { type: 'list', of: 'ref', to: 'RecipeIngredient', fromRelationship: true },   // RecipeStep ───> RecipeIngredient [0..* to 0..*] uses
  // NEW DATAPOINT: add one line here.
};
