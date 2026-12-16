/* Helper, not on class diagram · seed rows for recipeIngredients: the two saved recipes' ingredients */

// The same rows as in sources/database/data/recipes-sample.js (a test compares them).
export default [
  { ingredientId: 'rec-banana-pancakes-i1', recipeId: 'rec-banana-pancakes', familyId: 'fam-banana', itemId: 'item-banana', displayText: 'Banana', sourceQuantity: 240, sourceUnit: 'g', baseGrams: 240, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-banana-pancakes-i2', recipeId: 'rec-banana-pancakes', familyId: 'fam-eggs', itemId: 'item-eggs', displayText: 'Eggs', sourceQuantity: 120, sourceUnit: 'g', baseGrams: 120, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-banana-pancakes-i3', recipeId: 'rec-banana-pancakes', familyId: 'fam-milk', itemId: 'item-milk', displayText: 'Milk', sourceQuantity: 150, sourceUnit: 'g', baseGrams: 150, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-banana-pancakes-i4', recipeId: 'rec-banana-pancakes', familyId: 'fam-honey', itemId: 'item-honey', displayText: 'Honey', sourceQuantity: 30, sourceUnit: 'g', baseGrams: 30, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-chicken-tomato-pasta-i1', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-pasta', itemId: 'item-pasta-penne', displayText: 'Pasta (penne)', sourceQuantity: 200, sourceUnit: 'g', baseGrams: 200, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-chicken-tomato-pasta-i2', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-chicken', itemId: 'item-chicken-breast', displayText: 'Chicken (breast)', sourceQuantity: 300, sourceUnit: 'g', baseGrams: 300, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-chicken-tomato-pasta-i3', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-tomato', itemId: 'item-tomato-tinned', displayText: 'Tomato (tinned)', sourceQuantity: 400, sourceUnit: 'g', baseGrams: 400, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-chicken-tomato-pasta-i4', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-onion', itemId: 'item-onion-brown', displayText: 'Onion (brown)', sourceQuantity: 150, sourceUnit: 'g', baseGrams: 150, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-chicken-tomato-pasta-i5', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-garlic', itemId: 'item-garlic', displayText: 'Garlic', sourceQuantity: 25, sourceUnit: 'g', baseGrams: 25, quantityKnown: true, gramsKnown: true, optional: false },
  { ingredientId: 'rec-chicken-tomato-pasta-i6', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-cheese', itemId: 'item-cheese-parmesan', displayText: 'Cheese (parmesan)', sourceQuantity: 30, sourceUnit: 'g', baseGrams: 30, quantityKnown: true, gramsKnown: true, optional: false },
];
