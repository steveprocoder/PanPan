/* Helper, not on class diagram · writes backend/seed/shared.json, starter.json and the mock accounts' files from the frontend's seed files: run "node tools/export-seeds.mjs" after changing a food, a recipe, a nutrition value, a place, the cookware, the default settings or any of the demo's data */
import { mkdir, writeFile } from 'node:fs/promises';
import { seedFiles } from './seed-files.js';

const folder = new URL('../backend/seed/', import.meta.url);
await mkdir(folder, { recursive: true });
for (const [name, content] of Object.entries(await seedFiles())) await writeFile(new URL(name, folder), content);
