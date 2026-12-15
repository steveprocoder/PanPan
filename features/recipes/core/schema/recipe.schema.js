/* Helper, not on class diagram · schema: the fields of Recipe, one line each (ARCHITECTURE.md section 4) */
export const RecipeSchema = {
  recipeId:           { type: 'id' },
  title:              { type: 'text' },
  sourceType:         { type: 'text' },
  sourceUrl:          { type: 'text' },
  creatorName:        { type: 'text' },
  baseServings:       { type: 'int' },
  preparationMinutes: { type: 'int' },
  cookingMinutes:     { type: 'int' },
  saved:              { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  cookwareIds:        { type: 'list', of: 'ref', to: 'CookwareItem', fromRelationship: true },   // Recipe ◇── CookwareItem [0..* to 0..*] needs (aggregation: the whole lists its parts)
  // NEW DATAPOINT: add one line here.
};
