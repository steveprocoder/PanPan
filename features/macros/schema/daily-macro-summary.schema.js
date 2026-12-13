/* Helper, not on class diagram · schema: the fields of DailyMacroSummary, one line each (ARCHITECTURE.md section 4) */
export const DailyMacroSummarySchema = {
  summaryDate:          { type: 'date' },
  mealCount:            { type: 'int' },
  incompleteEntryCount: { type: 'int' },
  // From the diagram's lines (relationships become fields)
  totals:               { type: 'object', of: 'MacroValues', required: true, fromRelationship: true },   // DailyMacroSummary ◆── MacroValues [1 to 1] totals (MacroValues has no id, so it is held inside)
  // NEW DATAPOINT: add one line here.
};
