/* Helper, not on class diagram · which data the app uses: the database when the Flask backend serves it, the hardcoded demo everywhere else (Live Server, the tests) */

/**
 * 'hardcoded' = HardcodedDataSource (seed files in memory, reset on reload), with no accounts.
 * 'database'  = DatabaseDataSource (each account's own data, in the backend's SQLite).
 * index.html says 'hardcoded' in <meta name="panpan-data">; backend/app.py serves it saying 'database'. The recipe and nutrition
 * sources follow it too (recipe-config.js, nutrition-config.js).
 */
export const DATA_SOURCE = globalThis.document?.querySelector('meta[name="panpan-data"]')?.content ?? 'hardcoded';
