/* Helper, not on class diagram · seed rows for recipeSteps: the two saved recipes' steps */

// The same rows as in sources/database/data/recipes-sample.js (a test compares them).
export default [
  { stepId: 'rec-banana-pancakes-s1', recipeId: 'rec-banana-pancakes', stepNumber: 1, instruction: 'Blend the banana, eggs and milk.', timerSeconds: 0, ingredientIds: ['rec-banana-pancakes-i1', 'rec-banana-pancakes-i2', 'rec-banana-pancakes-i3'] },
  { stepId: 'rec-banana-pancakes-s2', recipeId: 'rec-banana-pancakes', stepNumber: 2, instruction: 'Pour small pools into a hot pan.', timerSeconds: 0, ingredientIds: [] },
  { stepId: 'rec-banana-pancakes-s3', recipeId: 'rec-banana-pancakes', stepNumber: 3, instruction: 'Flip when bubbles appear.', timerSeconds: 0, ingredientIds: [] },
  { stepId: 'rec-banana-pancakes-s4', recipeId: 'rec-banana-pancakes', stepNumber: 4, instruction: 'Drizzle with honey.', timerSeconds: 0, ingredientIds: ['rec-banana-pancakes-i4'] },
  { stepId: 'rec-chicken-tomato-pasta-s1', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 1, instruction: 'Boil the pasta for 10 minutes.', timerSeconds: 600, ingredientIds: ['rec-chicken-tomato-pasta-i1'] },
  { stepId: 'rec-chicken-tomato-pasta-s2', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 2, instruction: 'Fry the onion and garlic, then the chicken until cooked through.', timerSeconds: 0, ingredientIds: ['rec-chicken-tomato-pasta-i2', 'rec-chicken-tomato-pasta-i4', 'rec-chicken-tomato-pasta-i5'] },
  { stepId: 'rec-chicken-tomato-pasta-s3', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 3, instruction: 'Tip in the tomatoes and simmer for 10 minutes.', timerSeconds: 600, ingredientIds: ['rec-chicken-tomato-pasta-i3'] },
  { stepId: 'rec-chicken-tomato-pasta-s4', recipeId: 'rec-chicken-tomato-pasta', stepNumber: 4, instruction: 'Stir through the pasta and top with parmesan.', timerSeconds: 0, ingredientIds: ['rec-chicken-tomato-pasta-i1', 'rec-chicken-tomato-pasta-i6'] },
];
