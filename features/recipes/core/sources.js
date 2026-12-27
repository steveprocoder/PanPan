/* Helper, not on class diagram · the recipe sources registry: each source is checked against source-contract.js at start-up */
import { check } from './source-contract.js';
import database from '../sources/database/source.js';
import aiGenerated from '../sources/ai-generated/source.js';
import reelImport from '../sources/reel-import/source.js';
import publicRecipes from '../sources/public/source.js';

// A new source: one import line above, and its name in this list.
export const sources = [database, aiGenerated, reelImport, publicRecipes].map(check);
