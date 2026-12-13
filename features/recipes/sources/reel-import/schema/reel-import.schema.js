/* Helper, not on class diagram · schema: the fields of ReelImport, one line each (ARCHITECTURE.md section 4) */
export const ReelImportSchema = {
  importId:      { type: 'id' },
  platform:      { type: 'text' },
  importMethod:  { type: 'text' },
  sourceUrl:     { type: 'text' },
  captionText:   { type: 'text' },
  status:        { type: 'text' },
  failureReason: { type: 'text' },
  // From the diagram's lines (relationships become fields)
  recipeId:      { type: 'ref', to: 'Recipe', fromRelationship: true },   // ReelImport ───> Recipe [0..* to 0..1] produces draft
  // NEW DATAPOINT: add one line here.
};
