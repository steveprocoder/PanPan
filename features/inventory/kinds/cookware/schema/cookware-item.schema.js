/* Helper, not on class diagram · schema: the fields of CookwareItem, one line each (ARCHITECTURE.md section 4) */
export const CookwareItemSchema = {
  cookwareId:   { type: 'id' },
  cookwareName: { type: 'text' },
  owned:        { type: 'bool' },
  custom:       { type: 'bool' },
  // NEW DATAPOINT: add one line here.
};
