/* Helper, not on class diagram · for the recipe screens' tests: opens a recipe view on a page with its own seeded kitchen, and closes it again */
import { HardcodedDataSource } from '../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../core/data/LocalRepository.js';
import { h } from '../../../../core/dom.js';
import { collections } from '../../../../core/feature-registry.js';
import { InventoryController, cookPicks } from '../../../inventory/index.js';
import { RecipeController } from '../controllers/RecipeController.js';
import { AIRecipeService } from '../services/AIRecipeService.js';
import { recipeSession } from '../services/recipe-session.js';

export const settle = (ms = 60) => new Promise((resolve) => { setTimeout(resolve, ms); });

/**
 * onRecipeScreen({ params, prepare, makeView }, test)
 *   params        the route's params
 *   prepare(kit)  changes the kitchen before the screen opens
 *   makeView(controller, repository)
 *   ai            an AIRecipeService for the test, instead of the demo's (which, here, doesn't wait)
 * test and prepare get { el, repository, binAll(familyId), press(label) }; test also gets
 *   open(params)  another screen on the same kitchen and AI, made with makeView: { controller, view, el }. It is closed at the end
 */
export async function onRecipeScreen({ params, prepare, makeView, ai }, test) {
  recipeSession.reset();
  cookPicks.clear();
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repository = new LocalRepository({ source, collections });
  const inventory = new InventoryController({ repository });
  const kit = {
    repository, inventory,
    binAll: async (familyId) => {
      for (const batch of (await repository.loadInventory()).getBatchesByFamily(familyId)) await inventory.removeBatch(batch.batchId);
    },
    press: async (label) => {
      const button = [...phone.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === label || b.textContent === label);
      if (!button) throw new Error(`No button '${label}'`);
      button.click();
      await settle();
    },
  };
  await prepare?.(kit);
  const theAI = ai ?? new AIRecipeService({ demoWait: 0 });
  const views = [];
  const open = async (screenParams) => {
    const controller = new RecipeController({ repository, ai: theAI });
    const view = makeView(controller, repository);
    views.push(view);
    controller.attach(view);
    phone.append(view.render());
    await controller.enter(screenParams);
    return { controller, view, el: view.el };
  };
  try {
    const { controller, view, el } = await open(params);
    await test({ ...kit, view, controller, el, open });
  } finally {
    for (const view of views) view.destroy();
    phone.remove();
    cookPicks.clear();
    recipeSession.reset();
  }
}
