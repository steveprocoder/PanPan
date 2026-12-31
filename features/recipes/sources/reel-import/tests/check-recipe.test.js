/* Helper, not on class diagram · tests for Check recipe (they need a page): a recipe typed in, one from a link, public and private, changing and deleting your own, and leaving without saving */
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { h } from '../../../../../core/dom.js';
import { collections } from '../../../../../core/feature-registry.js';
import { ingredientAmount } from '../../../core/services/recipe-text.js';
import { ReelImportController } from '../controllers/ReelImportController.js';
import { ReelImportView } from '../views/ReelImportView.js';
import { assert, deepEqual, equal, throws } from '../../../../../tools/assert.js';

const settle = () => new Promise((resolve) => { setTimeout(resolve, 30); });
const TIKTOK = 'https://vm.tiktok.com/ZGabc/';

async function kitchen() {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  return new LocalRepository({ source, collections });
}

/** Opens Check recipe with a router that only writes down where it was sent */
async function open(repository, params, test, stack = ['home', 'saved', 'draft']) {
  const went = [];
  const router = { stack, back: async () => { went.push('back'); }, backTo: async (name) => { went.push(`to ${name}`); }, backWhenIdle: () => { went.push('back'); }, go: async (name, { recipeId }, { replace }) => { went.push([name, recipeId, replace]); } };
  const controller = new ReelImportController({ repository, router });
  const view = new ReelImportView(controller);
  controller.attach(view);
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  phone.append(view.render());
  const el = view.el;
  const find = (label) => [...el.querySelectorAll('button, input, textarea')].find((b) => b.getAttribute('aria-label') === label || b.textContent === label);
  const kit = {
    el, went, controller, view, find,
    mine: async () => (await repository.loadSavedRecipes()).filter((recipe) => recipe.isMine),
    press: async (label) => { assert(find(label), `no button '${label}'`); find(label).click(); await settle(); },
    type: (label, text) => { const box = find(label); assert(box, `no box '${label}'`); box.value = text; box.dispatchEvent(new Event('input')); },
  };
  try {
    await controller.enter(params);
    await test(kit);
  } finally {
    view.destroy();
    phone.remove();
  }
}

async function fill({ type, press }) {
  type('Recipe name', 'Egg thing');
  type('Add an ingredient', 'egg');
  await press('Add Eggs');
  await press('More Eggs');
  await press('More Eggs');
  await press('+ Step');
  type('Step 1', ' Fry them ');
}

export async function aRecipeTypedIn() {
  const repository = await kitchen();
  await open(repository, {}, async (kit) => {
    assert(kit.find('Save recipe').disabled);
    equal(kit.el.querySelector('.pp-draft-why').textContent, 'Add an ingredient and a step first');
    assert(kit.find('Delete recipe').hidden, 'there is nothing to delete yet');
    await fill(kit);
    kit.type('Add an ingredient', '1 tsp vanilla');
    await kit.press('Add 1 tsp vanilla');
    await kit.press('+ Step');
    await kit.press('One person more');
    await kit.press('More time');
    await kit.press('Save recipe');
    const [recipe] = await kit.mine();
    deepEqual(kit.went, [['recipe', recipe.recipeId, true]]);
    deepEqual([recipe.title, recipe.baseServings, recipe.cookingMinutes, recipe.isPublic, recipe.sourceType, recipe.saved], ['Egg thing', 3, 25, false, 'own', true]);
    deepEqual(recipe.ingredients.map((i) => [i.itemId, i.displayText, i.sourceQuantity, i.gramsKnown]), [['item-eggs', recipe.ingredients[0].displayText, 1.5, true], [null, '1 tsp vanilla', null, false]]);
    deepEqual(recipe.steps.map((s) => [s.stepNumber, s.instruction]), [[1, 'Fry them']], 'an empty step is left out');
  });
}

export async function anAmountCanGoDownToNothing() {
  const repository = await kitchen();
  let recipeId;
  await open(repository, {}, async ({ press, type, find, el, mine }) => {
    const amount = () => el.querySelector('.pp-qty .pp-step-val').textContent;
    type('Recipe name', 'Dust');
    type('Add an ingredient', 'paprika');
    await press('Add Paprika');
    equal(amount(), '?');
    await press('More Paprika');
    equal(amount(), '10 g');
    for (let i = 0; i < 10; i += 1) await press('Less Paprika');
    equal(amount(), '0 g');
    assert(find('Less Paprika').disabled);
    assert(el.querySelector('.pp-draft-missing').hidden, '0 is an answer');
    await press('+ Step');
    type('Step 1', 'Dust');
    await press('Save recipe');
    const [recipe] = await mine();
    recipeId = recipe.recipeId;
    deepEqual([recipe.ingredients[0].sourceQuantity, recipe.ingredients[0].gramsKnown, ingredientAmount(recipe.ingredients[0], null)], [0, false, '']);
  });
  await open(repository, { recipeId }, async ({ press, el }) => {
    equal(el.querySelector('.pp-qty .pp-step-val').textContent, '0 g', 'still there when it is opened again');
    await press('More Paprika');
    equal(el.querySelector('.pp-qty .pp-step-val').textContent, '1 g');
  });
}

export async function typingKeepsItsPlaceWhileTheScreenIsDrawnAgain() {
  await open(await kitchen(), {}, async ({ press, type, find, el }) => {
    await press('+ Step');
    type('Step 1', 'First');
    await press('+ Step');
    equal(document.activeElement, find('Step 2'));
    type('Step 2', 'Second');
    equal(document.activeElement, find('Step 2'));
    await press('Move step 2 up');
    deepEqual([...el.querySelectorAll('textarea')].map((box) => box.value), ['Second', 'First']);
    await press('Remove step 1');
    deepEqual([...el.querySelectorAll('textarea')].map((box) => [box.value, box.getAttribute('aria-label')]), [['First', 'Step 1']]);
    type('Add an ingredient', 'milk');
    await press('Add Milk');
    equal(el.querySelector('.pp-draft-missing').textContent, '? 1');
    find('More Milk').focus();
    await press('More Milk');
    equal(document.activeElement, find('More Milk'));
    assert(el.querySelector('.pp-draft-missing').hidden);
  });
}

export async function aSharedLinkIsKeptAtOnceAndOnlyOnce() {
  const repository = await kitchen();
  let recipeId;
  await open(repository, { link: `Look at this! ${TIKTOK}`, title: 'Lasagne | Good Food', method: 'share' }, async ({ mine, el, find }) => {
    const [recipe, ...others] = await mine();
    recipeId = recipe.recipeId;
    deepEqual([recipe.title, recipe.sourceUrl, recipe.sourceType, recipe.isPublic, others.length], ['Lasagne', TIKTOK, 'tiktok', false, 0]);
    assert(/From TikTok/.test(el.textContent) && /kept under Mine/.test(el.textContent), el.textContent);
    equal(el.querySelector('a').getAttribute('href'), TIKTOK);
    equal(find('Recipe name').value, 'Lasagne');
  });
  await open(repository, { link: TIKTOK }, async ({ mine, press, went, ...kit }) => {
    equal((await mine()).length, 1, 'the same link again opens the same recipe');
    await fill({ press, ...kit });
    await press('Save recipe');
    deepEqual(went, [['recipe', recipeId, true]]);
  });
}

export async function sharedWordsWithNoLinkCanBeTypedInInstead() {
  await open(await kitchen(), { link: 'just words', method: 'share' }, async ({ el, find, mine }) => {
    assert(/no link/.test(el.querySelector('[role="alert"]').textContent));
    equal(document.activeElement, find('Recipe name'));
    equal((await mine()).length, 0);
  });
}

export async function aPublicRecipeNeedsANameThatIsNoEmail() {
  const repository = await kitchen();
  await open(repository, {}, async (kit) => {
    await fill(kit);
    await kit.press('Public');
    equal(document.activeElement, kit.find('Your name, shown on your public recipes'));
    assert(kit.find('Save recipe').disabled);
    kit.type('Your name, shown on your public recipes', 'me@example.com');
    assert(kit.find('Save recipe').disabled && /email/.test(kit.el.querySelector('.pp-draft-why').textContent));
    kit.type('Your name, shown on your public recipes', 'Sam ');
    await kit.press('Save recipe');
    const [recipe] = await kit.mine();
    deepEqual([recipe.isPublic, recipe.creatorName], [true, 'Sam']);
    equal((await repository.loadUserProfile('user-1')).displayName, 'Sam');
  });
}

export async function changingAndDeletingYourOwn() {
  const repository = await kitchen();
  await open(repository, {}, async (kit) => { await fill(kit); await kit.press('Save recipe'); });
  const [{ recipeId }] = (await repository.loadSavedRecipes()).filter((recipe) => recipe.isMine);
  await open(repository, { recipeId }, async ({ press, type, went, mine }) => {
    type('Recipe name', '  ');
    await press('Remove Eggs');
    type('Add an ingredient', 'milk');
    await press('Add Milk');
    await press('Save recipe');
    deepEqual(went, ['back'], 'its page is under this screen');
    const [recipe] = await mine();
    deepEqual([recipe.title, recipe.ingredients.map((i) => i.itemId)], ['My recipe', ['item-milk']]);
  }, ['home', 'saved', 'recipe', 'draft']);
  await open(repository, { recipeId }, async ({ press, went, mine }) => {
    await press('Delete recipe');
    equal((await mine()).length, 1, 'it asks first');
    await press('Yes, delete');
    deepEqual([went, (await mine()).length], [['back'], 0]);
    for (const [name, left] of [['recipeIngredients', 'ingredients'], ['recipeSteps', 'steps']]) assert(!(await repository.source.list(name)).some((part) => part.recipeId === recipeId), `no ${left} left behind`);
  });
  await open(repository, { recipeId }, async ({ went }) => deepEqual(went, ['back'], 'it has gone'));
}

export async function backAsksOnlyWhenSomethingChanged() {
  const repository = await kitchen();
  await open(repository, {}, async ({ press, went }) => { await press('Back'); deepEqual(went, ['back']); });
  await open(repository, {}, async ({ press, type, went, mine }) => {
    type('Recipe name', 'Half an idea');
    await press('Back');
    deepEqual(went, []);
    await press('Throw away');
    deepEqual([went, (await mine()).length], [['back'], 0]);
  });
  await open(repository, {}, async ({ press, type, went, mine }) => {
    type('Recipe name', 'Half an idea');
    await press('Public');
    await press('Back');
    await press('Keep');
    const [recipe] = await mine();
    deepEqual([went, recipe.title, recipe.isPublic], [['back'], 'Half an idea', false], 'not finished, so not public');
  });
}

export async function theTitleGoesHomeAndAsksTheSame() {
  const repository = await kitchen();
  await open(repository, {}, async ({ press, went }) => { await press('New recipe'); deepEqual(went, ['to home']); });
  await open(repository, {}, async ({ press, type, went, mine }) => {
    type('Recipe name', 'Half an idea');
    await press('New recipe');
    deepEqual(went, []);
    await press('Keep');
    deepEqual([went, (await mine()).length], [['to home'], 1]);
  });
}

export async function whatPhase7Builds() {
  const controller = new ReelImportController({ repository: await kitchen() });
  throws(() => controller.checkAvailability(), 'Phase 7');
}
