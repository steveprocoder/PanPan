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
  isMine:             { type: 'bool' },   // made by the person using the app. Not on V4 (a change for the team to agree)
  isPublic:           { type: 'bool' },   // others may see it. Not on V4 either
  // From the diagram's lines (relationships become fields)
  cookwareIds:        { type: 'list', of: 'ref', to: 'CookwareItem', fromRelationship: true },   // Recipe ◇── CookwareItem [0..* to 0..*] needs (aggregation: the whole lists its parts)
  // NEW DATAPOINT: add one line here.
};
