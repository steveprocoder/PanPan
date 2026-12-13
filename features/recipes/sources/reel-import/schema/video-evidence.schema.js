/* Helper, not on class diagram · schema: the fields of VideoEvidence, one line each (ARCHITECTURE.md section 4) */
export const VideoEvidenceSchema = {
  evidenceType: { type: 'text' },
  text:         { type: 'text' },
  startSeconds: { type: 'int' },
  endSeconds:   { type: 'int' },
  confidence:   { type: 'number' },
  // From the diagram's lines (relationships become fields)
  importId:     { type: 'ref', to: 'ReelImport', required: true, fromRelationship: true },   // ReelImport ◆── VideoEvidence [1 to 0..*] collects
  // NEW DATAPOINT: add one line here.
};
