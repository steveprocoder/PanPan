/* Helper, not on class diagram · seed rows for storageLocations: every place food is kept, one per prototype spot, with its label */

/*
 * Names: SHELF_LABELS (cupboard shelves), "Fruit bowl" (the counter), OPEN_LABELS (open shelves), FRIDGE_SPOT (fridge and freezer).
 * Type: the counter and the open shelves are 'cupboard', as the prototype's locOf() treats them.
 * displayOrder: CUP_SHELVES, the counter, OPEN_SHELVES, then FRIDGE_SPOTS, as the prototype lists them.
 */
export default [
  { locationId: 'loc-shelf1', locationName: 'Dry food', locationType: 'cupboard', displayOrder: 1 },
  { locationId: 'loc-shelf2', locationName: 'Veg & bread', locationType: 'cupboard', displayOrder: 2 },
  { locationId: 'loc-shelf3', locationName: 'Spuds & onions', locationType: 'cupboard', displayOrder: 3 },
  { locationId: 'loc-shelf4', locationName: 'Tins & jars', locationType: 'cupboard', displayOrder: 4 },
  { locationId: 'loc-shelf5', locationName: 'Baking', locationType: 'cupboard', displayOrder: 5 },
  { locationId: 'loc-shelf6', locationName: 'Snacks', locationType: 'cupboard', displayOrder: 6 },
  { locationId: 'loc-counter', locationName: 'Fruit bowl', locationType: 'cupboard', displayOrder: 7 },
  { locationId: 'loc-open1', locationName: 'Open shelf, left', locationType: 'cupboard', displayOrder: 8 },
  { locationId: 'loc-open2', locationName: 'Open shelf, right', locationType: 'cupboard', displayOrder: 9 },
  { locationId: 'loc-door', locationName: 'Fridge door', locationType: 'fridge', displayOrder: 10 },
  { locationId: 'loc-f1', locationName: 'Fridge, shelf 1', locationType: 'fridge', displayOrder: 11 },
  { locationId: 'loc-f2', locationName: 'Fridge, shelf 2', locationType: 'fridge', displayOrder: 12 },
  { locationId: 'loc-f3', locationName: 'Fridge, shelf 3', locationType: 'fridge', displayOrder: 13 },
  { locationId: 'loc-f4', locationName: 'Fridge, shelf 4', locationType: 'fridge', displayOrder: 14 },
  { locationId: 'loc-drawer', locationName: 'Veg drawer', locationType: 'fridge', displayOrder: 15 },
  { locationId: 'loc-freezer', locationName: 'Freezer', locationType: 'freezer', displayOrder: 16 },
];
