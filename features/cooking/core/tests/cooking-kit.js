/* Helper, not on class diagram · for the cooking tests: a seeded kitchen, a recipe ready to cook, a clock the test moves, and an engine that keeps what it was sent */
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { collections } from '../../../../core/feature-registry.js';
import { InventoryController, keepMealPrep } from '../../../inventory/index.js';
import { CookingController } from '../controllers/CookingController.js';
import { cookingSession } from '../services/cooking-session.js';

/** → { repository, inventory, recipe(recipeId), controller(), clock, sent, opened, done() }. opened lists the sessions the phone mode was started with */
export async function cookingKit() {
  cookingSession.reset();
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const inventory = new InventoryController({ repository });
  const clock = { ms: 0 };
  const sent = [];
  const opened = [];
  const engine = { name: 'fake', notify: async (message) => { sent.push(message); return true; }, pair: async () => true };
  const modes = [
    { id: 'phone', route: 'cook-phone', start: (session) => opened.push(session), stop: () => {} },
    { id: 'ar', route: 'cook-ar' }, { id: 'headset', route: 'cook-headset' },
  ];
  return {
    repository, inventory, clock, sent, opened,
    /** One of the saved recipes with its food, as the recipe page hands it over */
    recipe: async (recipeId = 'rec-chicken-tomato-pasta') => {
      const { catalogue } = await repository.loadInventory();
      const recipe = (await repository.loadSavedRecipes()).find((other) => other.recipeId === recipeId);
      for (const ingredient of recipe.ingredients) {
        ingredient.item = catalogue.findItem(ingredient.itemId);
        ingredient.family = catalogue.findFamily(ingredient.familyId);
      }
      return recipe;
    },
    controller: (more = {}) => new CookingController({ inventory, keepRest: (session, portions, place) => keepMealPrep(session, portions, place, { repository }), engine, modes, hasRoute: (name) => name === 'cook-phone', now: () => clock.ms, ...more }),
    done: () => cookingSession.reset(),
  };
}

/** Long enough for the shared tick (500 ms) to have run */
export const aTick = () => new Promise((resolve) => { setTimeout(resolve, 560); });
