/* Helper, not on class diagram · seed rows for recipes: the two the prototype starts with saved */

// A saved recipe is a full copy, so it opens and ranks when the recipe database can't be reached. The last one saved is last here: it comes first on Saved.
export default [
  { recipeId: 'rec-banana-pancakes', title: 'Banana pancakes', sourceType: 'database', baseServings: 2, preparationMinutes: 15, cookingMinutes: 0, saved: true, cookwareIds: ['cw-blender', 'cw-frying-pan', 'cw-hob'] },
  { recipeId: 'rec-chicken-tomato-pasta', title: 'Chicken tomato pasta', sourceType: 'database', baseServings: 2, preparationMinutes: 10, cookingMinutes: 20, saved: true, cookwareIds: ['cw-saucepan', 'cw-frying-pan', 'cw-hob'] },
];
