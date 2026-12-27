/* Helper, not on class diagram · checks that backend/seed/ matches the frontend's seed files, so the database and the demo can't drift apart */
import { seedFiles } from './seed-files.js';
import { assert } from './assert.js';

export async function theBackendsSeedsMatchTheFrontends() {
  for (const [name, content] of Object.entries(await seedFiles())) {
    const saved = await (await fetch(new URL(`../backend/seed/${name}`, import.meta.url))).text();
    assert(saved.replaceAll('\r\n', '\n') === content, `backend/seed/${name} is out of date: run "node tools/export-seeds.mjs"`);
  }
}
