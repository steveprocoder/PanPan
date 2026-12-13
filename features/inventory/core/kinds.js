/* Helper, not on class diagram · the inventory kinds registry: each kind is checked against kind-contract.js at start-up */
import { check } from './kind-contract.js';
import food from '../kinds/food/kind.js';
import cookware from '../kinds/cookware/kind.js';

// A new kind: one import line above, and its name in this list.
export const kinds = [food, cookware].map(check);
