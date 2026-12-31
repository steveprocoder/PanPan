/* Helper, not on class diagram · the macros a person set for a food themselves, by hand or from its label (the prototype's s.macros); kept until the app reloads, because V4's LocalRepository has no operation to save them */

const own = new Map();

/**
 * NutritionDatabase asks here first, so a food's own numbers are used everywhere: the food card, the tags, search, recipes and the plate.
 *   get(itemId)                        { portion, profile } or null: portion in the item's own measure, profile a NutritionProfile record
 *   set(itemId, { portion, profile })
 *   reset()                            as if the app had just started (tests; a reload does it in the app)
 */
export const ownNutrition = {
  get: (itemId) => own.get(itemId) ?? null,
  has: (itemId) => own.has(itemId),
  set: (itemId, numbers) => { own.set(itemId, numbers); },
  reset: () => own.clear(),
};
