/* Helper, not on class diagram · schema: the fields of ExpiryAlert, one line each (ARCHITECTURE.md section 4) */
export const ExpiryAlertSchema = {
  alertId:        { type: 'id' },
  generatedAt:    { type: 'datetime' },
  deliveryStatus: { type: 'enum', values: ['pending', 'delivered', 'failed'], default: 'pending', required: true },
  opened:         { type: 'bool' },
  // From the diagram's lines (relationships become fields)
  userId:         { type: 'ref', to: 'UserProfile', required: true, fromRelationship: true },   // UserProfile ───> ExpiryAlert [1 to 0..*] receives
  batchIds:       { type: 'list', of: 'ref', to: 'FoodBatch', required: true, fromRelationship: true },   // ExpiryAlert ───> FoodBatch [0..* to 1..*] concerns
  // NEW DATAPOINT: add one line here.
};
