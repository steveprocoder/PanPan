/* Helper, not on class diagram · seed rows for macroGoals: the demo's daily goals (the prototype's GOALS) */
import { DEFAULT_GOALS } from '../services/default-goals.js';

export default [
  { goalId: 'goal-1', userId: 'user-1', ...DEFAULT_GOALS },
];
