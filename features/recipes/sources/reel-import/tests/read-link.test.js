/* Helper, not on class diagram · tests for reading the recipe behind a link (the screen ones need a page): what is asked for, filling Check recipe with it, and what happens when it can't be read. The backend is a stand-in */
import { HardcodedDataSource } from '../../../../../core/data/sources/HardcodedDataSource.js';
import { LocalRepository } from '../../../../../core/data/LocalRepository.js';
import { ApiError } from '../../../../../core/data/api.js';
import { h } from '../../../../../core/dom.js';
import { collections } from '../../../../../core/feature-registry.js';
import { AIRecipeService } from '../../../core/services/AIRecipeService.js';
import { ReelImportController } from '../controllers/ReelImportController.js';
import { TranscriptionService } from '../services/TranscriptionService.js';
import { ReelImportView } from '../views/ReelImportView.js';
import { assert, deepEqual, equal, rejects } from '../../../../../tools/assert.js';

const settle = () => new Promise((resolve) => { setTimeout(resolve, 30); });
const TIKTOK = 'https://vm.tiktok.com/ZGabc/';
const PAGE = 'https://www.bbcgoodfood.com/recipes/easy-pancakes';
const RECIPE = {
  title: 'Easy pancakes', baseServings: 4, preparationMinutes: 10, cookingMinutes: 20, cookwareIds: ['cw-hob', 'cw-frying-pan'],
  ingredients: [
    { displayText: '2 eggs', itemId: 'item-eggs', familyId: 'fam-eggs', quantity: 2, unit: 'unit', grams: 120, optional: false },
    { displayText: '1 tbsp oil', itemId: 'item-oil', familyId: 'fam-oil', quantity: 14, unit: 'g', grams: 14, optional: false },
    { displayText: 'milk', itemId: 'item-milk', familyId: 'fam-milk', quantity: null, unit: null, grams: null, optional: true },
    { displayText: '1 tsp vanilla', itemId: null, familyId: null, quantity: null, unit: null, grams: null, optional: false },
  ],
  steps: [{ instruction: 'Beat the eggs.', uses: [0, 3], timerSeconds: null, videoTimestampSeconds: null }, { instruction: 'Fry.', uses: [1], timerSeconds: 120, videoTimestampSeconds: null }],
};
const NO_STEPS = { ...RECIPE, steps: [] };
const EVIDENCE = [
  { evidenceType: 'speech', text: 'Fry them', startSeconds: 8, endSeconds: 9 }, { evidenceType: 'onScreen', text: '2 eggs', startSeconds: 1, endSeconds: 3 },
];

/** A backend that answers with what is given: a value, a function of the body, or an ApiError to throw */
function backend(answers) {
  const asked = [];
  const api = async (method, path, body) => {
    asked.push([path.replace('import/', ''), body]);
    const all = { import: { available: true }, ...answers };
    const answer = typeof all[path] === 'function' ? await all[path](body) : all[path];
    if (answer instanceof Error) throw answer;
    return structuredClone(answer);
  };
  return { api, asked, paths: () => asked.map(([path]) => path) };
}

async function open(server, params, test, repository = null) {
  const source = new HardcodedDataSource({ collections });
  await source.loadSeeds();
  const repo = repository ?? new LocalRepository({ source, collections });
  const went = [];
  const router = { stack: ['home', 'saved', 'draft'], back: async () => { went.push('back'); }, backWhenIdle: () => {}, go: async (name) => { went.push(name); } };
  const controller = new ReelImportController({ repository: repo, router, ai: new AIRecipeService({ api: server.api }), transcription: new TranscriptionService({ api: server.api }) });
  const view = new ReelImportView(controller);
  controller.attach(view);
  const phone = h('div', { class: 'pp-phone', 'data-motion': 'reduced' });
  document.body.append(phone);
  phone.append(view.render());
  const { el } = view;
  const find = (label) => [...el.querySelectorAll('button, input, textarea')].find((b) => (b.getAttribute('aria-label') === label || b.textContent === label) && !b.closest('[hidden]'));
  try {
    await controller.enter(params);
    await settle();
    await test({
      el, went, find, repo, controller,
      note: () => el.querySelector('p[role="status"]').textContent,
      problem: () => { const box = el.querySelector('[role="alert"]'); return box.hidden ? null : box.textContent; },
      press: async (label) => { assert(find(label), `no button '${label}'`); find(label).click(); await settle(); },
      mine: async () => (await repo.loadSavedRecipes()).filter((recipe) => recipe.sourceUrl === params.link),
    });
  } finally {
    view.destroy();
    phone.remove();
  }
}

export async function aWebsiteIsReadAndCheckedBeforeItIsSaved() {
  const server = backend({ 'import/content': { title: '', caption: 'Pancakes ...', hasVideo: false }, 'import/recipe': RECIPE });
  await open(server, { link: PAGE }, async ({ el, find, note, press, mine, went }) => {
    deepEqual(server.asked, [['import', undefined], ['content', { link: PAGE }], ['recipe', { caption: 'Pancakes ...', evidence: [] }]]);
    equal(find('Recipe name').value, 'Easy pancakes');
    deepEqual([...el.querySelectorAll('textarea')].map((box) => box.value), ['Beat the eggs.', 'Fry.']);
    deepEqual([...el.querySelectorAll('.pp-draft-row')].map((row) => [row.querySelector('.pp-draft-label').textContent, row.querySelector('.pp-step-val')?.textContent ?? null]),
      [['Eggs', '×2'], ['Oil', '14 g'], ['Milk', '?'], ['1 tsp vanilla', null]]);
    equal(el.querySelector('.pp-draft-missing').textContent, '1 with no amount');
    equal(note(), 'PanPan read this for you. Check it before you save it.');
    assert(!find('Read it for me'));
    equal((await mine())[0].ingredients.length, 0, 'only the link is kept so far');
    await press('More Oil');
    await press('Save recipe');
    deepEqual(went, ['recipe']);
    const [recipe] = await mine();
    deepEqual([recipe.title, recipe.baseServings, recipe.preparationMinutes, recipe.cookingMinutes, recipe.cookwareIds, recipe.isPublic], ['Easy pancakes', 4, 10, 20, ['cw-hob', 'cw-frying-pan'], false]);
    deepEqual(recipe.ingredients.map((i) => [i.itemId, i.sourceQuantity, i.sourceUnit, i.baseGrams, i.quantityKnown]),
      [['item-eggs', 2, 'unit', 120, true], ['item-oil', 15, 'g', 15, true], ['item-milk', null, null, null, false], [null, null, null, null, false]]);
    assert([...recipe.ingredients.map((i) => i.ingredientId), ...recipe.steps.map((s) => s.stepId)].every((id) => id.startsWith(`${recipe.recipeId}-`)), 'the backend shows others only parts named after the recipe');
    deepEqual(recipe.getSteps().map((s) => [s.getIngredients().map((i) => i.displayText), s.timerSeconds]), [[['2 eggs', '1 tsp vanilla'], null], [['1 tbsp oil'], 120]]);
  });
}

export async function aVideoIsWatchedOnlyWhenTheCaptionIsNoWholeRecipe() {
  const whole = backend({ 'import/content': { title: '', caption: 'All of it', hasVideo: true }, 'import/recipe': RECIPE });
  await open(whole, { link: TIKTOK }, async () => deepEqual(whole.paths(), ['import', 'content', 'recipe']));

  const half = backend({ 'import/content': { title: '', caption: '2 eggs', hasVideo: true }, 'import/evidence': EVIDENCE, 'import/recipe': ({ evidence }) => (evidence.length ? RECIPE : NO_STEPS) });
  await open(half, { link: TIKTOK }, async ({ find }) => {
    deepEqual(half.paths(), ['import', 'content', 'recipe', 'evidence', 'recipe'], 'the video is asked for once');
    deepEqual(half.asked.at(-1)[1].evidence.map(({ text }) => text), ['2 eggs', 'Fry them'], 'in the order of the video');
    assert(find('Save recipe') && !find('Save recipe').disabled);
  });

  const wordless = backend({ 'import/content': { title: '', caption: '', hasVideo: true }, 'import/evidence': EVIDENCE, 'import/recipe': RECIPE });
  await open(wordless, { link: TIKTOK }, async () => deepEqual(wordless.paths(), ['import', 'content', 'evidence', 'recipe']));
}

export async function halfARecipeIsShownWhenTheVideoCannotBeRead() {
  const server = backend({ 'import/content': { title: '', caption: '2 eggs', hasVideo: true }, 'import/evidence': new ApiError('PanPan couldn’t open that video', 422), 'import/recipe': { ...NO_STEPS, baseServings: null, preparationMinutes: null, cookingMinutes: null } });
  await open(server, { link: TIKTOK }, async ({ el, note, find }) => {
    equal(el.querySelectorAll('.pp-draft-row').length, 4);
    equal(note(), 'PanPan read this for you. Check it before you save it. It doesn’t say how to make it, how many it serves or how long it takes.');
    assert(find('Save recipe').disabled);
    assert(/2/.test(el.querySelector('[aria-label="Serves"] .pp-step-val').textContent), 'what is not said stays as it was');
  });
}

export async function aLinkThatCannotBeReadCanBeTriedAgainOrTypedIn() {
  let works = false;
  const server = backend({ 'import/content': () => (works ? { title: '', caption: 'x', hasVideo: false } : new ApiError('PanPan couldn’t open that page', 422)), 'import/recipe': RECIPE });
  await open(server, { link: PAGE }, async ({ problem, note, press, find, mine }) => {
    equal(problem(), 'PanPan couldn’t open that page');
    assert(/kept under Mine/.test(note()));
    equal((await mine()).length, 1);
    works = true;
    await press('Read it for me');
    deepEqual([problem(), find('Recipe name').value], [null, 'Easy pancakes']);
  });
  const none = backend({ 'import/content': { title: '', caption: 'My holiday', hasVideo: false }, 'import/recipe': new ApiError('PanPan found no recipe there', 422) });
  await open(none, { link: PAGE }, async ({ problem }) => equal(problem(), 'PanPan found no recipe there'));
}

export async function whileItReadsYouCanTypeInsteadAndItNeverOverwritesYou() {
  let finish;
  const server = backend({ 'import/content': () => new Promise((resolve) => { finish = () => resolve({ title: '', caption: 'x', hasVideo: false }); }), 'import/recipe': RECIPE });
  await open(server, { link: PAGE }, async ({ el, note, press, find }) => {
    equal(note(), 'Opening the link…');
    assert(!find('Recipe name') && !find('Save recipe') && !find('+ Step'));
    await press('Type it in myself');
    await press('+ Step');
    const box = el.querySelector('textarea');
    box.value = 'Mine';
    box.dispatchEvent(new Event('input'));
    assert(!find('Read it for me'), 'it would overwrite what is typed');
    finish();
    await settle();
    deepEqual([[...el.querySelectorAll('textarea')].map((b) => b.value), find('Recipe name').value], [['Mine'], '']);
  });
}

export async function aLinkKeptAnotherDayIsReadWhenAsked() {
  let repo;
  const off = backend({ import: { available: false } });
  await open(off, { link: PAGE }, async ({ note, find, ...kit }) => {
    repo = kit.repo;
    deepEqual(off.paths(), ['import'], 'no key: nothing is asked');
    assert(/Open it and type in/.test(note()) && !find('Read it for me'));
  });
  const { recipeId } = (await repo.loadSavedRecipes()).find((recipe) => recipe.sourceUrl === PAGE);
  const on = backend({ 'import/content': { title: '', caption: 'x', hasVideo: false }, 'import/recipe': RECIPE });
  await open(on, { recipeId }, async ({ press, find }) => {
    deepEqual(on.paths(), ['import'], 'it waits to be asked');
    await press('Read it for me');
    equal(find('Recipe name').value, 'Easy pancakes');
  }, repo);
}

export async function theAiServiceWithoutABackend() {
  equal(await new AIRecipeService({ api: null }).isAvailable(), false);
  equal(await new AIRecipeService({ api: async () => { throw new ApiError('offline', 0); } }).isAvailable(), false);
  await rejects(() => new AIRecipeService({ api: async () => { throw new ApiError('no', 422); } }).extractRecipeDraft([], 'x'));
}
