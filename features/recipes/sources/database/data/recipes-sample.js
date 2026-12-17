/* Helper, not on class diagram · sample recipes for SampleRecipeSource: the prototype's nine (RECIPE_DATA and RECIPE_INFO), in its order, with its wording */

/*
 * Plain rows with the field names of the schemas in core/schema/. Each recipe holds its own ingredients and steps.
 *   time          the prototype has one time per recipe: cookingMinutes is its step timers added up (never above that time), preparationMinutes the rest
 *   timerSeconds  the first time named in the instruction, 0 for none
 *   ingredientIds the ingredients whose family or item name is in the instruction
 * tests/RecipeDatabase.test.js checks all three, and that every food and cookware id exists.
 */
export default [
  {
    recipeId: 'rec-chicken-tomato-pasta', title: 'Chicken tomato pasta', sourceType: 'database', baseServings: 2, preparationMinutes: 10, cookingMinutes: 20, saved: false, cookwareIds: ['cw-saucepan', 'cw-frying-pan', 'cw-hob'],
    ingredients: [
      { ingredientId: 'rec-chicken-tomato-pasta-i1', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-pasta', itemId: 'item-pasta-penne', displayText: 'Pasta (penne)', sourceQuantity: 200, sourceUnit: 'g', baseGrams: 200, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-tomato-pasta-i2', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-chicken', itemId: 'item-chicken-breast', displayText: 'Chicken (breast)', sourceQuantity: 300, sourceUnit: 'g', baseGrams: 300, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-tomato-pasta-i3', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-tomato', itemId: 'item-tomato-tinned', displayText: 'Tomato (tinned)', sourceQuantity: 400, sourceUnit: 'g', baseGrams: 400, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-tomato-pasta-i4', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-onion', itemId: 'item-onion-brown', displayText: 'Onion (brown)', sourceQuantity: 150, sourceUnit: 'g', baseGrams: 150, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-tomato-pasta-i5', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-garlic', itemId: 'item-garlic', displayText: 'Garlic', sourceQuantity: 25, sourceUnit: 'g', baseGrams: 25, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-tomato-pasta-i6', recipeId: 'rec-chicken-tomato-pasta', familyId: 'fam-cheese', itemId: 'item-cheese-parmesan', displayText: 'Cheese (parmesan)', sourceQuantity: 30, sourceUnit: 'g', baseGrams: 30, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-chicken-tomato-pasta-s1', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 1, instruction: 'Boil the pasta for 10 minutes.', timerSeconds: 600, ingredientIds: ['rec-chicken-tomato-pasta-i1'] },
      { stepId: 'rec-chicken-tomato-pasta-s2', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 2, instruction: 'Fry the onion and garlic, then the chicken until cooked through.', timerSeconds: 0, ingredientIds: ['rec-chicken-tomato-pasta-i2', 'rec-chicken-tomato-pasta-i4', 'rec-chicken-tomato-pasta-i5'] },
      { stepId: 'rec-chicken-tomato-pasta-s3', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 3, instruction: 'Tip in the tomatoes and simmer for 10 minutes.', timerSeconds: 600, ingredientIds: ['rec-chicken-tomato-pasta-i3'] },
      { stepId: 'rec-chicken-tomato-pasta-s4', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 4, instruction: 'Stir through the pasta and top with parmesan.', timerSeconds: 0, ingredientIds: ['rec-chicken-tomato-pasta-i1', 'rec-chicken-tomato-pasta-i6'] },
    ],
  },
  {
    recipeId: 'rec-veggie-omelette', title: 'Veggie omelette', sourceType: 'database', baseServings: 1, preparationMinutes: 12, cookingMinutes: 3, saved: false, cookwareIds: ['cw-frying-pan', 'cw-hob'],
    ingredients: [
      { ingredientId: 'rec-veggie-omelette-i1', recipeId: 'rec-veggie-omelette', familyId: 'fam-eggs', itemId: 'item-eggs', displayText: 'Eggs', sourceQuantity: 180, sourceUnit: 'g', baseGrams: 180, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-veggie-omelette-i2', recipeId: 'rec-veggie-omelette', familyId: 'fam-pepper', itemId: 'item-pepper-red', displayText: 'Pepper (red)', sourceQuantity: 80, sourceUnit: 'g', baseGrams: 80, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-veggie-omelette-i3', recipeId: 'rec-veggie-omelette', familyId: 'fam-mushroom', itemId: 'item-mushroom-chestnut', displayText: 'Mushroom (chestnut)', sourceQuantity: 100, sourceUnit: 'g', baseGrams: 100, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-veggie-omelette-i4', recipeId: 'rec-veggie-omelette', familyId: 'fam-cheese', itemId: 'item-cheese-cheddar', displayText: 'Cheese (cheddar)', sourceQuantity: 40, sourceUnit: 'g', baseGrams: 40, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-veggie-omelette-s1', recipeId: 'rec-veggie-omelette', stepNumber: 1, instruction: 'Whisk the eggs with a pinch of salt.', timerSeconds: 0, ingredientIds: ['rec-veggie-omelette-i1'] },
      { stepId: 'rec-veggie-omelette-s2', recipeId: 'rec-veggie-omelette', stepNumber: 2, instruction: 'Fry the sliced pepper and mushroom for 3 minutes.', timerSeconds: 180, ingredientIds: ['rec-veggie-omelette-i2', 'rec-veggie-omelette-i3'] },
      { stepId: 'rec-veggie-omelette-s3', recipeId: 'rec-veggie-omelette', stepNumber: 3, instruction: 'Pour in the eggs and cook gently until nearly set.', timerSeconds: 0, ingredientIds: ['rec-veggie-omelette-i1'] },
      { stepId: 'rec-veggie-omelette-s4', recipeId: 'rec-veggie-omelette', stepNumber: 4, instruction: 'Scatter over the cheese, fold and serve.', timerSeconds: 0, ingredientIds: ['rec-veggie-omelette-i4'] },
    ],
  },
  {
    recipeId: 'rec-chicken-stir-fry', title: 'Chicken stir-fry', sourceType: 'database', baseServings: 2, preparationMinutes: 9, cookingMinutes: 16, saved: false, cookwareIds: ['cw-saucepan', 'cw-frying-pan', 'cw-hob'],
    ingredients: [
      { ingredientId: 'rec-chicken-stir-fry-i1', recipeId: 'rec-chicken-stir-fry', familyId: 'fam-chicken', itemId: 'item-chicken-diced', displayText: 'Chicken (diced)', sourceQuantity: 300, sourceUnit: 'g', baseGrams: 300, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-stir-fry-i2', recipeId: 'rec-chicken-stir-fry', familyId: 'fam-rice', itemId: 'item-rice-basmati', displayText: 'Rice (basmati)', sourceQuantity: 150, sourceUnit: 'g', baseGrams: 150, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-stir-fry-i3', recipeId: 'rec-chicken-stir-fry', familyId: 'fam-pepper', itemId: 'item-pepper-red', displayText: 'Pepper (red)', sourceQuantity: 160, sourceUnit: 'g', baseGrams: 160, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-stir-fry-i4', recipeId: 'rec-chicken-stir-fry', familyId: 'fam-broccoli', itemId: 'item-broccoli', displayText: 'Broccoli', sourceQuantity: 175, sourceUnit: 'g', baseGrams: 175, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-chicken-stir-fry-i5', recipeId: 'rec-chicken-stir-fry', familyId: 'fam-garlic', itemId: 'item-garlic', displayText: 'Garlic', sourceQuantity: 25, sourceUnit: 'g', baseGrams: 25, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-chicken-stir-fry-s1', recipeId: 'rec-chicken-stir-fry', stepNumber: 1, instruction: 'Put the rice on to cook for 12 minutes.', timerSeconds: 720, ingredientIds: ['rec-chicken-stir-fry-i2'] },
      { stepId: 'rec-chicken-stir-fry-s2', recipeId: 'rec-chicken-stir-fry', stepNumber: 2, instruction: 'Slice the chicken and fry until golden.', timerSeconds: 0, ingredientIds: ['rec-chicken-stir-fry-i1'] },
      { stepId: 'rec-chicken-stir-fry-s3', recipeId: 'rec-chicken-stir-fry', stepNumber: 3, instruction: 'Add the garlic, pepper and broccoli and stir-fry for 4 minutes.', timerSeconds: 240, ingredientIds: ['rec-chicken-stir-fry-i3', 'rec-chicken-stir-fry-i4', 'rec-chicken-stir-fry-i5'] },
      { stepId: 'rec-chicken-stir-fry-s4', recipeId: 'rec-chicken-stir-fry', stepNumber: 4, instruction: 'Serve on the rice.', timerSeconds: 0, ingredientIds: ['rec-chicken-stir-fry-i2'] },
    ],
  },
  {
    recipeId: 'rec-blt-sandwich', title: 'BLT sandwich', sourceType: 'database', baseServings: 1, preparationMinutes: 10, cookingMinutes: 0, saved: false, cookwareIds: ['cw-frying-pan', 'cw-toaster'],
    ingredients: [
      { ingredientId: 'rec-blt-sandwich-i1', recipeId: 'rec-blt-sandwich', familyId: 'fam-bacon', itemId: 'item-bacon', displayText: 'Bacon', sourceQuantity: 100, sourceUnit: 'g', baseGrams: 100, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-blt-sandwich-i2', recipeId: 'rec-blt-sandwich', familyId: 'fam-lettuce', itemId: 'item-lettuce', displayText: 'Lettuce', sourceQuantity: 75, sourceUnit: 'g', baseGrams: 75, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-blt-sandwich-i3', recipeId: 'rec-blt-sandwich', familyId: 'fam-tomato', itemId: 'item-tomato-salad', displayText: 'Tomato (salad)', sourceQuantity: 100, sourceUnit: 'g', baseGrams: 100, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-blt-sandwich-i4', recipeId: 'rec-blt-sandwich', familyId: 'fam-bread', itemId: 'item-bread', displayText: 'Bread', sourceQuantity: 100, sourceUnit: 'g', baseGrams: 100, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-blt-sandwich-s1', recipeId: 'rec-blt-sandwich', stepNumber: 1, instruction: 'Fry the bacon until crisp.', timerSeconds: 0, ingredientIds: ['rec-blt-sandwich-i1'] },
      { stepId: 'rec-blt-sandwich-s2', recipeId: 'rec-blt-sandwich', stepNumber: 2, instruction: 'Toast the bread.', timerSeconds: 0, ingredientIds: ['rec-blt-sandwich-i4'] },
      { stepId: 'rec-blt-sandwich-s3', recipeId: 'rec-blt-sandwich', stepNumber: 3, instruction: 'Slice the tomato and wash the lettuce.', timerSeconds: 0, ingredientIds: ['rec-blt-sandwich-i2', 'rec-blt-sandwich-i3'] },
      { stepId: 'rec-blt-sandwich-s4', recipeId: 'rec-blt-sandwich', stepNumber: 4, instruction: 'Stack it all up and cut in half.', timerSeconds: 0, ingredientIds: [] },
    ],
  },
  {
    recipeId: 'rec-creamy-mushroom-pasta', title: 'Creamy mushroom pasta', sourceType: 'database', baseServings: 2, preparationMinutes: 5, cookingMinutes: 15, saved: false, cookwareIds: ['cw-saucepan', 'cw-frying-pan', 'cw-hob'],
    ingredients: [
      { ingredientId: 'rec-creamy-mushroom-pasta-i1', recipeId: 'rec-creamy-mushroom-pasta', familyId: 'fam-pasta', itemId: 'item-pasta-penne', displayText: 'Pasta (penne)', sourceQuantity: 200, sourceUnit: 'g', baseGrams: 200, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-creamy-mushroom-pasta-i2', recipeId: 'rec-creamy-mushroom-pasta', familyId: 'fam-mushroom', itemId: 'item-mushroom-chestnut', displayText: 'Mushroom (chestnut)', sourceQuantity: 250, sourceUnit: 'g', baseGrams: 250, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-creamy-mushroom-pasta-i3', recipeId: 'rec-creamy-mushroom-pasta', familyId: 'fam-garlic', itemId: 'item-garlic', displayText: 'Garlic', sourceQuantity: 25, sourceUnit: 'g', baseGrams: 25, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-creamy-mushroom-pasta-i4', recipeId: 'rec-creamy-mushroom-pasta', familyId: 'fam-cheese', itemId: 'item-cheese-parmesan', displayText: 'Cheese (parmesan)', sourceQuantity: 40, sourceUnit: 'g', baseGrams: 40, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-creamy-mushroom-pasta-i5', recipeId: 'rec-creamy-mushroom-pasta', familyId: 'fam-milk', itemId: 'item-milk', displayText: 'Milk', sourceQuantity: 200, sourceUnit: 'g', baseGrams: 200, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-creamy-mushroom-pasta-s1', recipeId: 'rec-creamy-mushroom-pasta', stepNumber: 1, instruction: 'Boil the pasta for 10 minutes.', timerSeconds: 600, ingredientIds: ['rec-creamy-mushroom-pasta-i1'] },
      { stepId: 'rec-creamy-mushroom-pasta-s2', recipeId: 'rec-creamy-mushroom-pasta', stepNumber: 2, instruction: 'Fry the mushrooms and garlic for 5 minutes.', timerSeconds: 300, ingredientIds: ['rec-creamy-mushroom-pasta-i2', 'rec-creamy-mushroom-pasta-i3'] },
      { stepId: 'rec-creamy-mushroom-pasta-s3', recipeId: 'rec-creamy-mushroom-pasta', stepNumber: 3, instruction: 'Stir in the milk and cheese until creamy.', timerSeconds: 0, ingredientIds: ['rec-creamy-mushroom-pasta-i4', 'rec-creamy-mushroom-pasta-i5'] },
      { stepId: 'rec-creamy-mushroom-pasta-s4', recipeId: 'rec-creamy-mushroom-pasta', stepNumber: 4, instruction: 'Toss with the drained pasta.', timerSeconds: 0, ingredientIds: ['rec-creamy-mushroom-pasta-i1'] },
    ],
  },
  {
    recipeId: 'rec-steak-and-chips', title: 'Steak and chips', sourceType: 'database', baseServings: 2, preparationMinutes: 7, cookingMinutes: 33, saved: false, cookwareIds: ['cw-oven', 'cw-baking-tray', 'cw-frying-pan'],
    ingredients: [
      { ingredientId: 'rec-steak-and-chips-i1', recipeId: 'rec-steak-and-chips', familyId: 'fam-beef', itemId: 'item-beef-steak', displayText: 'Beef (steak)', sourceQuantity: 450, sourceUnit: 'g', baseGrams: 450, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-steak-and-chips-i2', recipeId: 'rec-steak-and-chips', familyId: 'fam-potato', itemId: 'item-potato-baking', displayText: 'Potato (baking)', sourceQuantity: 500, sourceUnit: 'g', baseGrams: 500, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-steak-and-chips-i3', recipeId: 'rec-steak-and-chips', familyId: 'fam-onion', itemId: 'item-onion-brown', displayText: 'Onion (brown)', sourceQuantity: 150, sourceUnit: 'g', baseGrams: 150, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-steak-and-chips-i4', recipeId: 'rec-steak-and-chips', familyId: 'fam-butter', itemId: 'item-butter', displayText: 'Butter', sourceQuantity: 25, sourceUnit: 'g', baseGrams: 25, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-steak-and-chips-s1', recipeId: 'rec-steak-and-chips', stepNumber: 1, instruction: 'Cut the potatoes into chips and roast for 30 minutes.', timerSeconds: 1800, ingredientIds: ['rec-steak-and-chips-i2'] },
      { stepId: 'rec-steak-and-chips-s2', recipeId: 'rec-steak-and-chips', stepNumber: 2, instruction: 'Soften the sliced onion in butter.', timerSeconds: 0, ingredientIds: ['rec-steak-and-chips-i3', 'rec-steak-and-chips-i4'] },
      { stepId: 'rec-steak-and-chips-s3', recipeId: 'rec-steak-and-chips', stepNumber: 3, instruction: 'Sear the steak for 3 minutes each side, then let it rest.', timerSeconds: 180, ingredientIds: ['rec-steak-and-chips-i1'] },
      { stepId: 'rec-steak-and-chips-s4', recipeId: 'rec-steak-and-chips', stepNumber: 4, instruction: 'Serve with the chips and onions.', timerSeconds: 0, ingredientIds: ['rec-steak-and-chips-i3'] },
    ],
  },
  {
    recipeId: 'rec-fish-with-crispy-potatoes', title: 'Fish with crispy potatoes', sourceType: 'database', baseServings: 2, preparationMinutes: 0, cookingMinutes: 35, saved: false, cookwareIds: ['cw-oven', 'cw-baking-tray', 'cw-saucepan'],
    ingredients: [
      { ingredientId: 'rec-fish-with-crispy-potatoes-i1', recipeId: 'rec-fish-with-crispy-potatoes', familyId: 'fam-fish', itemId: 'item-fish', displayText: 'Fish', sourceQuantity: 280, sourceUnit: 'g', baseGrams: 280, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-fish-with-crispy-potatoes-i2', recipeId: 'rec-fish-with-crispy-potatoes', familyId: 'fam-potato', itemId: 'item-potato-new', displayText: 'Potato (new)', sourceQuantity: 400, sourceUnit: 'g', baseGrams: 400, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-fish-with-crispy-potatoes-i3', recipeId: 'rec-fish-with-crispy-potatoes', familyId: 'fam-broccoli', itemId: 'item-broccoli', displayText: 'Broccoli', sourceQuantity: 175, sourceUnit: 'g', baseGrams: 175, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-fish-with-crispy-potatoes-i4', recipeId: 'rec-fish-with-crispy-potatoes', familyId: 'fam-butter', itemId: 'item-butter', displayText: 'Butter', sourceQuantity: 25, sourceUnit: 'g', baseGrams: 25, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-fish-with-crispy-potatoes-s1', recipeId: 'rec-fish-with-crispy-potatoes', stepNumber: 1, instruction: 'Roast the sliced potatoes for 25 minutes.', timerSeconds: 1500, ingredientIds: ['rec-fish-with-crispy-potatoes-i2'] },
      { stepId: 'rec-fish-with-crispy-potatoes-s2', recipeId: 'rec-fish-with-crispy-potatoes', stepNumber: 2, instruction: 'Add the fish to the tray for the last 12 minutes.', timerSeconds: 720, ingredientIds: ['rec-fish-with-crispy-potatoes-i1'] },
      { stepId: 'rec-fish-with-crispy-potatoes-s3', recipeId: 'rec-fish-with-crispy-potatoes', stepNumber: 3, instruction: 'Steam the broccoli.', timerSeconds: 0, ingredientIds: ['rec-fish-with-crispy-potatoes-i3'] },
      { stepId: 'rec-fish-with-crispy-potatoes-s4', recipeId: 'rec-fish-with-crispy-potatoes', stepNumber: 4, instruction: 'Finish with a knob of butter.', timerSeconds: 0, ingredientIds: ['rec-fish-with-crispy-potatoes-i4'] },
    ],
  },
  {
    recipeId: 'rec-big-crunchy-salad', title: 'Big crunchy salad', sourceType: 'database', baseServings: 2, preparationMinutes: 10, cookingMinutes: 0, saved: false, cookwareIds: [],
    ingredients: [
      { ingredientId: 'rec-big-crunchy-salad-i1', recipeId: 'rec-big-crunchy-salad', familyId: 'fam-lettuce', itemId: 'item-lettuce', displayText: 'Lettuce', sourceQuantity: 300, sourceUnit: 'g', baseGrams: 300, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-big-crunchy-salad-i2', recipeId: 'rec-big-crunchy-salad', familyId: 'fam-cucumber', itemId: 'item-cucumber', displayText: 'Cucumber', sourceQuantity: 150, sourceUnit: 'g', baseGrams: 150, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-big-crunchy-salad-i3', recipeId: 'rec-big-crunchy-salad', familyId: 'fam-tomato', itemId: 'item-tomato-salad', displayText: 'Tomato (salad)', sourceQuantity: 200, sourceUnit: 'g', baseGrams: 200, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-big-crunchy-salad-i4', recipeId: 'rec-big-crunchy-salad', familyId: 'fam-cheese', itemId: 'item-cheese-cheddar', displayText: 'Cheese (cheddar)', sourceQuantity: 60, sourceUnit: 'g', baseGrams: 60, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-big-crunchy-salad-i5', recipeId: 'rec-big-crunchy-salad', familyId: 'fam-onion', itemId: 'item-onion-red', displayText: 'Onion (red)', sourceQuantity: 75, sourceUnit: 'g', baseGrams: 75, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-big-crunchy-salad-s1', recipeId: 'rec-big-crunchy-salad', stepNumber: 1, instruction: 'Chop everything into bite-size pieces.', timerSeconds: 0, ingredientIds: [] },
      { stepId: 'rec-big-crunchy-salad-s2', recipeId: 'rec-big-crunchy-salad', stepNumber: 2, instruction: 'Toss it all in a big bowl.', timerSeconds: 0, ingredientIds: [] },
      { stepId: 'rec-big-crunchy-salad-s3', recipeId: 'rec-big-crunchy-salad', stepNumber: 3, instruction: 'Crumble over the cheese.', timerSeconds: 0, ingredientIds: ['rec-big-crunchy-salad-i4'] },
      { stepId: 'rec-big-crunchy-salad-s4', recipeId: 'rec-big-crunchy-salad', stepNumber: 4, instruction: 'Dress just before eating.', timerSeconds: 0, ingredientIds: [] },
    ],
  },
  {
    recipeId: 'rec-banana-pancakes', title: 'Banana pancakes', sourceType: 'database', baseServings: 2, preparationMinutes: 15, cookingMinutes: 0, saved: false, cookwareIds: ['cw-blender', 'cw-frying-pan', 'cw-hob'],
    ingredients: [
      { ingredientId: 'rec-banana-pancakes-i1', recipeId: 'rec-banana-pancakes', familyId: 'fam-banana', itemId: 'item-banana', displayText: 'Banana', sourceQuantity: 240, sourceUnit: 'g', baseGrams: 240, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-banana-pancakes-i2', recipeId: 'rec-banana-pancakes', familyId: 'fam-eggs', itemId: 'item-eggs', displayText: 'Eggs', sourceQuantity: 120, sourceUnit: 'g', baseGrams: 120, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-banana-pancakes-i3', recipeId: 'rec-banana-pancakes', familyId: 'fam-milk', itemId: 'item-milk', displayText: 'Milk', sourceQuantity: 150, sourceUnit: 'g', baseGrams: 150, quantityKnown: true, gramsKnown: true, optional: false },
      { ingredientId: 'rec-banana-pancakes-i4', recipeId: 'rec-banana-pancakes', familyId: 'fam-honey', itemId: 'item-honey', displayText: 'Honey', sourceQuantity: 30, sourceUnit: 'g', baseGrams: 30, quantityKnown: true, gramsKnown: true, optional: false },
    ],
    steps: [
      { stepId: 'rec-banana-pancakes-s1', recipeId: 'rec-banana-pancakes', stepNumber: 1, instruction: 'Blend the banana, eggs and milk.', timerSeconds: 0, ingredientIds: ['rec-banana-pancakes-i1', 'rec-banana-pancakes-i2', 'rec-banana-pancakes-i3'] },
      { stepId: 'rec-banana-pancakes-s2', recipeId: 'rec-banana-pancakes', stepNumber: 2, instruction: 'Pour small pools into a hot pan.', timerSeconds: 0, ingredientIds: [] },
      { stepId: 'rec-banana-pancakes-s3', recipeId: 'rec-banana-pancakes', stepNumber: 3, instruction: 'Flip when bubbles appear.', timerSeconds: 0, ingredientIds: [] },
      { stepId: 'rec-banana-pancakes-s4', recipeId: 'rec-banana-pancakes', stepNumber: 4, instruction: 'Drizzle with honey.', timerSeconds: 0, ingredientIds: ['rec-banana-pancakes-i4'] },
    ],
  },
];
