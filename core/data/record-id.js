/* Helper, not on class diagram · recordId(collections, collection, record): a record's id, from the field its model's schema marks type 'id' */
export function recordId(collections, collection, record) {
  const schema = collections?.[collection]?.model?.schema ?? {};
  const field = Object.keys(schema).find((name) => schema[name].type === 'id');
  if (!field) throw new Error(`Collection '${collection}' has no model with an id field`);
  const id = record?.[field];
  if (typeof id !== 'string' || !id) throw new Error(`A ${collection} record needs its ${field} (a string)`);
  return id;
}
