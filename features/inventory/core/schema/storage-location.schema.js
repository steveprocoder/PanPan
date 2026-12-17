/* Helper, not on class diagram · schema: the fields of StorageLocation, one line each (ARCHITECTURE.md section 4) */
export const StorageLocationSchema = {
  locationId:   { type: 'id' },
  locationName: { type: 'text' },
  locationType: { type: 'text' },
  displayOrder: { type: 'int' },
  // NEW DATAPOINT: add one line here.
};
