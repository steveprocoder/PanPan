/* Helper, not on class diagram · for tests that scan with the app's own mock engine: an empty shopping list, so it prints its samples */
import { repository } from '../../../../../core/data/LocalRepository.js';

/** Fill the app's repository from the seeds, with nothing on the shopping list */
export async function emptyTheAppsList() {
  await repository.source.loadSeeds();
  const list = await repository.loadShoppingList();
  list.entries = [];
  await repository.saveShoppingList(list);
}
