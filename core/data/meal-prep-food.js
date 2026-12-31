/* Helper, not on class diagram · saves the food a tub of meal prep is: its family, its item and what it holds. V4's LocalRepository can load the catalogue but has no operation to save a food in it (a change for the team to agree) */

/**
 * They go in collections of the person's own, because foodFamilies and foodItems are shared by everyone and can't be changed.
 * LocalRepository.loadCatalogue() puts them in the catalogue with the rest. Throws, saving nothing, if any is not valid. Ask for it together
 * with the tubs (Promise.all), so all of it is saved or none.
 */
export async function saveMealPrepFood(repository, { family = null, item, profile }) {
  const parts = [['mealPrepFamilies', family], ['mealPrepItems', item], ['mealPrepProfiles', profile]].filter(([, model]) => model);
  for (const [collection, model] of parts) {
    const errors = model.validate();
    if (errors.length) throw new Error(`Can't save to ${collection}: ${errors.join('; ')}`);
  }
  await Promise.all(parts.map(([collection, model]) => repository.source.save(collection, model.toJSON())));
}

/** The family of the tubs with this name, one of ours or one of the person's own, or null */
export async function mealPrepFamily(repository, name, foodType) {
  const same = (family) => family.foodType === foodType && family.familyName.toLowerCase() === name.toLowerCase();
  const [shared, own] = await Promise.all(['foodFamilies', 'mealPrepFamilies'].map((collection) => repository.source.list(collection)));
  return [...shared, ...own].find(same) ?? null;
}
