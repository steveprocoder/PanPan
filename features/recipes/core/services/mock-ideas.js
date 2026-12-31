/* Helper, not on class diagram · MOCK "Make something up" for the demo, which has no backend: three canned recipes from your foods (the prototype's makeUp) */
import { foodName } from '../../../inventory/index.js';
import { recipeSession } from './recipe-session.js';

/** The three kinds of dish: the prototype's skillet, and two more like it. Minutes are preparing and cooking */
const KINDS = [
  { dish: 'skillet', prepare: 5, cook: 15 },
  { dish: 'stir-fry', prepare: 5, cook: 10 },
  { dish: 'hash', prepare: 5, cook: 20 },
];
/** The prototype's: what a recipe uses of a food that is weighed */
const GRAMS = 150;

/** The most foods in a canned recipe: more would not fit its name */
const MOST_FOODS = 4;

/** mockIdeas(families) → three recipes with the fields the backend answers with (backend/recipe_draft.py). A name that was used before gets a number */
export function mockIdeas(picked) {
  const families = picked.slice(0, MOST_FOODS);
  const names = families.map((family) => family.familyName.toLowerCase());
  const listed = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const foods = families.map((family) => {
    const [item] = family.getItems();
    const counted = item.measure === 'unit';
    return {
      displayText: foodName(item, family), itemId: item.itemId, familyId: family.familyId, optional: false,
      quantity: counted ? 1 : GRAMS, unit: item.measure, grams: counted ? item.gramsPerUnit : GRAMS,
    };
  });
  const all = foods.map((food, i) => i);
  const step = (instruction, uses, timerSeconds = null) => ({ instruction, uses, timerSeconds, videoTimestampSeconds: null });
  return KINDS.map(({ dish, prepare, cook }) => ({
    title: unusedName(`${listed.charAt(0).toUpperCase()}${listed.slice(1)} ${dish}`),
    baseServings: 2, preparationMinutes: prepare, cookingMinutes: cook, cookwareIds: ['cw-frying-pan', 'cw-hob'], ingredients: foods,
    steps: [
      step(`Chop the ${names.join(' and ')} into bite-size pieces.`, all),
      step(`Heat a little oil and fry the ${names[0]} for 6 minutes.`, [0], 360),
      ...(names.length > 1 ? [step('Add the rest and cook for 5 minutes, stirring.', all.slice(1), 300)] : []),
      step('Season, taste and serve.', []),
    ],
  }));
}

function unusedName(title) {
  let name = title;
  for (let n = 2; recipeSession.names.has(name); n += 1) name = `${title} ${n}`;
  recipeSession.names.add(name);
  return name;
}
