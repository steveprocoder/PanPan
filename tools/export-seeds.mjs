/* Helper, not on class diagram · writes backend/seed/shared.json and starter.json from the frontend's seed files: run "node tools/export-seeds.mjs" after changing a food, a recipe, a nutrition value, a place, the cookware or the default settings */
import { mkdir, writeFile } from 'node:fs/promises';
import { seedFiles } from './seed-files.js';

const folder = new URL('../backend/seed/', import.meta.url);
await mkdir(folder, { recursive: true });
for (const [name, content] of Object.entries(await seedFiles())) await writeFile(new URL(name, folder), content);
