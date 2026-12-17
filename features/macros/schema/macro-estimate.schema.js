/* Helper, not on class diagram · schema: the fields of MacroEstimate, one line each (ARCHITECTURE.md section 4) */
export const MacroEstimateSchema = {
  status:        { type: 'text' },
  missingInputs: { type: 'list', of: 'text' },
  // From the diagram's lines (relationships become fields)
  knownValues:   { type: 'object', of: 'MacroValues', required: true, fromRelationship: true },   // MacroEstimate ◆── MacroValues [1 to 1] known values (MacroValues has no id, so it is held inside)
  // NEW DATAPOINT: add one line here.
};
