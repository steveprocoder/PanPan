/* Helper, not on class diagram · tests for tools/design-check.js: a small broken sample for every rule is caught, and a clean sample gives 0 problems */
import { checkSource, designCheck, listedFiles, cssClasses } from './design-check.js';
import { assert, equal, deepEqual } from './assert.js';

const TOKENS = new Set(['--brownie', '--space-8', '--radius-pill']);
const CLASSES = new Set(['pp-screen', 'pp-button', 'is-pressed']);

/** The rules checkSource reports for one sample file. */
const rulesFor = (file, text) => checkSource(file, text, TOKENS, CLASSES).problems.map((p) => p.rule);

/** Assert that the sample breaks a rule whose text contains `part`. */
function caught(file, text, part) {
  const rules = rulesFor(file, text);
  assert(rules.some((rule) => rule.includes(part)), `expected "${part}" for ${file}, got ${JSON.stringify(rules)}`);
}

const VIEW = 'features/home/views/SampleView.js';

export function catchesAHexColour() { caught(VIEW, "h('p', { title: '#5E3023' });", 'colour value'); }
export function catchesAnRgbColour() { caught(VIEW, "const ink = 'rgba(94,48,35,0.4)';", 'colour value'); }
export function catchesAFontName() { caught(VIEW, "const font = 'Fredoka';", 'font name'); }
export function catchesAPxFontSize() { caught(VIEW, "el.style.fontSize = '18px';", 'px font size'); }
export function catchesABoxShadow() { caught(VIEW, "el.style.boxShadow = '0 5px 0 0 black';", 'box-shadow'); }
export function catchesABorderRadius() { caught(VIEW, "el.style.borderRadius = '12px';", 'border-radius'); }
export function catchesAStyleBlock() { caught(VIEW, "h('style', {}, 'p { margin: 0 }');", '<style> block'); }
export function catchesInnerHtml() { caught(VIEW, "el.innerHTML = '<b>Milk</b>';", 'innerHTML'); }
export function catchesAnUnknownToken() { caught(VIEW, "h('p', { style: { width: 'var(--not-a-token)' } });", 'unknown token --not-a-token'); }
export function catchesAStyleThatIsNotLayout() { caught(VIEW, "h('p', { style: { opacity: '0.5' } });", 'style sets opacity'); }

export function catchesAnotherStylesheetLink() {
  caught('tools/sample.html', '<link rel="stylesheet" href="../extra/look.css">', 'stylesheet link other than');
}

export function catchesACssFileOutsideTheDesignSystem() {
  caught(VIEW, "import './home.css';", '.css file outside design-system/');
}

export function catchesAnImportFromReference() {
  caught(VIEW, "import '../../../_reference/prototype/prototype-logic.js';", 'imports _reference/');
}

export function catchesAnImportIntoAnotherFeature() {
  caught(VIEW, "import { KitchenView } from '../../inventory/kinds/food/views/KitchenView.js';", "imports the inside of feature 'inventory'");
}

export function catchesAPluginImportingAnotherPlugin() {
  caught('features/cooking/modes/ar/mode.js', "import phone from '../phone/mode.js';", 'a plug-in imports another plug-in');
}

export function catchesAPluginImportingItsMasterOutsideCore() {
  caught('features/cooking/modes/ar/mode.js', "import x from '../../_template/mode.js';", "master's files outside core/");
}

export function catchesAnImportOfDesignSystemInternals() {
  caught(VIEW, "import { PrimaryButton } from '../../../design-system/components/PrimaryButton.js';", 'design-system/ internals');
}

export function catchesAPackageImport() {
  caught(VIEW, "import React from 'react';", 'import from outside the app');
}

export function catchesAnUnknownClass() {
  caught(VIEW, "h('div', { class: ['pp-screen', 'pp-not-styled'] });", 'unknown class pp-not-styled');
  caught(VIEW, "el.classList.add('is-nowhere');", 'unknown class is-nowhere');
  caught('tools/sample.html', '<div class="pp-screen pp-missing"></div>', 'unknown class pp-missing');
}

export async function catchesAMissingImportedFile() {
  const files = { 'index.html': '<script type="module" src="core/app.js"></script>', 'core/app.js': "import './gone.js';" };
  const result = await designCheck(reader(files));
  assert(result.problems.some((p) => p.rule === 'missing file' && p.text === 'core/gone.js'), JSON.stringify(result.problems));
}

export async function catchesAMissingListedFile() {
  const files = {
    'index.html': '',
    'core/app.js': '',
    'CLASS-MAP.md': '| Class | File |\n|---|---|\n| Gone | `features/home/views/Gone.js` |\n',
    'design-system/components/CATALOGUE.md': '',
  };
  const result = await designCheck(reader(files));
  assert(result.problems.some((p) => p.rule === 'listed file missing' && p.text === 'features/home/views/Gone.js'), JSON.stringify(result.problems));
}

export function designSystemTestsMayUseTheAssertHelpers() {
  deepEqual(rulesFor('design-system/components/tests/x.test.js', "import { equal } from '../../../tools/assert.js';"), []);
  caught('design-system/components/x.js', "import { equal } from '../../tools/assert.js';", 'design-system/ may import only core/dom.js');
}

export function aCleanSampleHasNoProblems() {
  const clean = [
    "import { h } from '../../../core/dom.js';",
    "import { PanPan } from '../../../design-system/components/index.js';",
    "import { routes } from '../../inventory/index.js';",
    "const box = h('div', { class: ['pp-screen', pressed && 'is-pressed', 'is-' + state], 'data-pp-popup': true });",
    "box.style.setProperty('--pp-home-btn-h', '72px');",
    "h('p', { style: { width: '50%', gap: 'var(--space-8)' } });",
    "h('p', { style: { borderRadius: 'var(--radius-pill)' } });",
  ].join('\n');
  deepEqual(rulesFor(VIEW, clean), []);
}

export function readsTheFileColumnOfEveryTable() {
  const md = [
    '| Class | File | Notes |', '|---|---|---|',
    '| A | `features/a/A.js` | schema `a.schema.js` |',
    '',
    '| File | What |', '|---|---|',
    '| `tools/x.html` | page |',
    '| `tools/notes.md` | not code |',
  ].join('\n');
  deepEqual(listedFiles(md), ['features/a/A.js', 'tools/x.html']);
}

export function readsClassSelectorsButNotNumbers() {
  const classes = cssClasses('/* .pp-comment */ .pp-a:hover > .is-b { transform: scale(.92); } @keyframes pp-spin {}');
  assert(classes.has('pp-a') && classes.has('is-b'), 'expected pp-a and is-b');
  equal(classes.has('pp-comment'), false, 'comments are skipped');
  equal(classes.has('pp-spin'), false, 'keyframe names are not classes');
}

/** An in-memory read() for designCheck. */
function reader(files) {
  return async (path) => (path in files ? files[path] : path.endsWith('.css') ? '' : null);
}
