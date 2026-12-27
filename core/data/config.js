/* Helper, not on class diagram · which data the app uses: the database when the Flask backend serves it, the hardcoded demo everywhere else (Live Server, the tests, and exploring without an account) */

/**
 * 'hardcoded' = HardcodedDataSource (seed files in memory, reset on reload), with no accounts.
 * 'database'  = DatabaseDataSource (each account's own data, in the backend's SQLite).
 * index.html says 'hardcoded' in <meta name="panpan-data">; backend/app.py serves it saying 'database'. The recipe and nutrition
 * sources follow it too (recipe-config.js, nutrition-config.js).
 */
const SERVED = globalThis.document?.querySelector('meta[name="panpan-data"]')?.content ?? 'hardcoded';

/** Set while this tab explores the demo without an account. It goes when the tab closes */
const DEMO_KEY = 'panpan-demo';

function demoChosen() {
  try {
    return sessionStorage.getItem(DEMO_KEY) === 'yes';
  } catch {
    return false; // the browser keeps nothing for this page
  }
}

/** The backend serves the app, but this tab explores the demo instead of logging in */
export const EXPLORING = SERVED === 'database' && demoChosen();

export const DATA_SOURCE = EXPLORING ? 'hardcoded' : SERVED;

/** Explore the demo (true) or go back to the login screen (false). It counts from the next time the app opens, so reload after it */
export function setExploring(on) {
  if (on) sessionStorage.setItem(DEMO_KEY, 'yes');
  else sessionStorage.removeItem(DEMO_KEY);
}
