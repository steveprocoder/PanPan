/* Helper, not on class diagram · the rules tools/design-check.html runs: follows every import from index.html and core/app.js, checks every file listed in CLASS-MAP.md and CATALOGUE.md, and lists each break of the design and import rules (design-system/CLAUDE.md, ARCHITECTURE.md section 3) */

/*
 * designCheck(read) works in the browser (read = fetch) and in Node (read = readFile).
 * read(path) gets a path from the app root, like 'core/app.js', and resolves to the file's text, or null if there is no such file.
 * It returns { files, fromApp, fromLists, problems }: every file it scanned, how many came from the app's imports and how many more
 * from the File columns of CLASS-MAP.md and CATALOGUE.md, and every problem as { file, line, rule, text }.
 *
 * Class names: every pp-* or is-* class set in code (class:, className, class="", classList, querySelector('.pp-x'))
 * must be a class selector in panpan.css or screens.css. Names built at run time ('is-' + state) can't be checked.
 *
 * style may also set a runtime layout property named --pp-* (a height worked out from the phone size, say), which the CSS reads.
 *
 * Comments are ignored. Limits: it reads code with patterns, not a full parser, so an unusual way of writing
 * something (a style built up in a variable, say) can slip past it. Keep code plain.
 */

const START = ['index.html', 'core/app.js'];
const STYLE_FILES = ['design-system/panpan.css', 'design-system/screens.css'];
const DESIGN_SYSTEM_ENTRY = ['design-system/components/index.js', 'design-system/icons/icons.js'];
// Docs whose File column lists files to check even when the app doesn't import them (tools, tests, pages)
const LIST_DOCS = ['CLASS-MAP.md', 'design-system/components/CATALOGUE.md'];
// These two spell out the patterns they look for, so only their imports are checked
const SELF = ['tools/design-check.js', 'tools/design-check.test.js'];

// style= may set these with plain numbers: "layout numbers (a width, a position, a flex value)"
const LAYOUT = new Set([
  'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
  'position', 'top', 'right', 'bottom', 'left', 'inset',
  'flex', 'flex-grow', 'flex-shrink', 'flex-basis', 'order',
  'grid-column', 'grid-row', 'grid-area', 'z-index', 'transform', 'transform-origin',
]);

const VALUE_RULES = [
  { rule: 'colour value (use a var(--token))', re: /(^|[\s'"`:(,=])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b(?!\s*[=(])/g },
  { rule: 'colour value (use a var(--token))', re: /\b(?:rgba?|hsla?)\s*\(/g },
  { rule: 'font name (fonts come from the --text-* tokens)', re: /font-family|fontFamily|\b(?:Fredoka|Arial|Helvetica|Roboto|Georgia|Verdana|Times New Roman|Courier|Menlo|Consolas|sans-serif|monospace|system-ui|ui-rounded|ui-monospace)\b/g },
  { rule: 'px font size (use the --text-* tokens)', re: /font-size\s*:\s*[\d.]+px|fontSize\s*[:=]\s*['"`]?[\d.]+|\bfont\s*:[^;'"`\n]*\d+px/g },
  { rule: 'box-shadow value (use a --shadow-* token)', re: /box-shadow\s*:\s*(?!\s*var\()|boxShadow\s*[:=]\s*(?!\s*['"`]var\()/g },
  { rule: 'border-radius value (use a --radius-* token)', re: /border(?:-[a-z]+)*-radius\s*:\s*(?!\s*var\()|border\w*Radius\s*[:=]\s*(?!\s*['"`]var\()/g },
  { rule: '<style> block (styles live only in design-system/)', re: /<style\b|\bh\(\s*['"`]style['"`]|createElement\(\s*['"`]style['"`]/g },
  { rule: 'innerHTML, outerHTML or insertAdjacentHTML (build DOM with h())', re: /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/g },
];

/** The token names defined in section 1 of panpan.css. */
export function sectionOneTokens(css) {
  const start = css.indexOf('/* 1. TOKENS');
  const end = css.indexOf('/* 2. ELEMENT DEFAULTS');
  const section = start >= 0 && end > start ? css.slice(start, end) : '';
  return new Set([...section.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
}

/** Follow every import from index.html and core/app.js, then every file listed in CLASS-MAP.md and CATALOGUE.md, and check each file. */
export async function designCheck(read) {
  const panpan = (await read('design-system/panpan.css')) ?? '';
  const screens = (await read('design-system/screens.css')) ?? '';
  const tokens = sectionOneTokens(panpan);
  const classes = new Set([...cssClasses(panpan), ...cssClasses(screens)]);
  const problems = [];
  const files = [];
  const seen = new Set();

  const walk = async (queue) => {
    while (queue.length) {
      const { file, from, listed } = queue.shift();
      if (seen.has(file)) continue;
      seen.add(file);
      if (file.endsWith('.css')) continue; // stylesheets are checked where they are linked
      const text = await read(file);
      if (text === null) {
        problems.push({ file: from ?? file, line: 0, rule: listed ? 'listed file missing' : 'missing file', text: file });
        continue;
      }
      files.push(file);
      const result = checkSource(file, text, tokens, classes);
      problems.push(...result.problems);
      for (const target of result.imports) queue.push({ file: target, from: file });
    }
  };

  await walk(START.map((file) => ({ file, from: null })));
  const fromApp = files.length;

  const listedQueue = [];
  for (const doc of LIST_DOCS) {
    const text = await read(doc);
    if (text === null) {
      problems.push({ file: doc, line: 0, rule: 'listed file missing', text: doc });
      continue;
    }
    for (const file of listedFiles(text)) listedQueue.push({ file, from: doc, listed: true });
  }
  await walk(listedQueue);

  return { files, fromApp, fromLists: files.length - fromApp, problems };
}

/** The .js and .html paths in the File column of every markdown table in a doc. */
export function listedFiles(markdown) {
  const out = [];
  let fileColumn = -1;
  for (const line of markdown.split('\n')) {
    if (!line.trim().startsWith('|')) {
      fileColumn = -1;
      continue;
    }
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
    if (fileColumn < 0) {
      fileColumn = cells.indexOf('File');
      if (fileColumn < 0) fileColumn = -2; // a table without a File column
      continue;
    }
    if (fileColumn === -2 || /^:?-+:?$/.test(cells[0] ?? '')) continue;
    for (const m of (cells[fileColumn] ?? '').matchAll(/`([^`]+\.(?:js|html))`/g)) out.push(m[1]);
  }
  return [...new Set(out)];
}

/** Every class selector in a stylesheet. */
export function cssClasses(css) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/url\([^)]*\)/g, ' ').replace(/(["'])[^"'\n]*\1/g, ' ');
  return new Set([...code.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]));
}

/** Check one file. Returns { problems, imports } (imports are paths from the app root). classes: the CSS class names, or null to skip that rule. */
export function checkSource(file, text, tokens, classes = null) {
  const isHtml = file.endsWith('.html');
  const code = isHtml ? stripHtmlComments(stripLiveServer(text)) : stripJsComments(text);
  const problems = [];
  const imports = [];
  const add = (index, rule, detail) => problems.push({ file, line: lineOf(code, index), rule, text: detail ?? lineText(code, index) });
  const insideDesignSystem = file.startsWith('design-system/');

  // Imports
  const specs = isHtml ? htmlImports(code) : jsImports(code);
  for (const { spec, index } of specs) {
    const target = resolve(file, spec, isHtml);
    if (!target) {
      add(index, 'import from outside the app (no packages, no CDN)', spec);
      continue;
    }
    const rule = importRule(file, target);
    if (rule) add(index, rule, spec);
    imports.push(target);
  }

  // Stylesheets: only the two
  if (isHtml) {
    for (const m of code.matchAll(/<link\b[^>]*>/gi)) {
      const rel = m[0].match(/\brel\s*=\s*["']?([^"'\s>]+)/i)?.[1] ?? '';
      const href = m[0].match(/\bhref\s*=\s*["']([^"']*)["']/i)?.[1] ?? '';
      if (rel.toLowerCase() !== 'stylesheet') continue;
      const target = resolve(file, href, true);
      if (!STYLE_FILES.includes(target)) add(m.index, 'stylesheet link other than panpan.css and screens.css', href);
    }
  }
  for (const target of imports) {
    if (target.endsWith('.css') && !target.startsWith('design-system/')) problems.push({ file, line: 0, rule: '.css file outside design-system/', text: target });
  }

  if (SELF.includes(file)) return { problems, imports };

  // Class names must exist in panpan.css or screens.css
  if (classes) {
    for (const { index, name } of classNames(code, isHtml)) {
      if (!classes.has(name)) add(index, `unknown class ${name} (not in panpan.css or screens.css)`);
    }
  }

  if (insideDesignSystem) return { problems, imports };

  // Raw design values
  for (const { rule, re } of VALUE_RULES) {
    for (const m of code.matchAll(re)) add(m.index + (m[1]?.length ?? 0), rule);
  }

  // Tokens must exist in section 1 of panpan.css
  for (const m of code.matchAll(/var\(\s*(--[\w-]+)/g)) {
    if (!tokens.has(m[1])) add(m.index, `unknown token ${m[1]} (not in section 1 of panpan.css)`);
  }

  // style= and .style: only layout numbers or var(--token)
  for (const { index, prop, value } of styleSettings(code, isHtml)) {
    if (!styleAllowed(prop, value)) add(index, `style sets ${prop} (only layout numbers or var(--token))`);
  }

  return { problems, imports };
}

// ---------- imports ----------

function jsImports(code) {
  const out = [];
  const patterns = [
    /^[ \t]*import\s*(?:[\w$*{}\s,]+?\s*from\s*)?(['"])([^'"]+)\1/gm, // import x from '...', import '...'
    /^[ \t]*export\s*(?:\*(?:\s*as\s+[\w$]+)?|\{[^}]*\})\s*from\s*(['"])([^'"]+)\1/gm, // export ... from '...'
    /(?<![\w$.'"`-])import\s*\(\s*(['"`])([^'"`]+)\1\s*\)/g, // a dynamic import
  ];
  for (const re of patterns) for (const m of code.matchAll(re)) out.push({ spec: m[2], index: m.index });
  return out;
}

function htmlImports(code) {
  const out = [];
  for (const m of code.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const src = m[1].match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if (src) out.push({ spec: src, index: m.index });
    const bodyStart = m.index + m[0].indexOf('>') + 1;
    for (const imp of jsImports(m[2])) out.push({ spec: imp.spec, index: bodyStart + imp.index });
  }
  return out;
}

/** A path from the app root, or null for a package name or another site. In HTML, 'core/app.js' is relative; in JS it must start with ./ or ../ */
function resolve(from, spec, inHtml = false) {
  const relative = inHtml ? !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(spec) : /^(\.{1,2}\/|\/)/.test(spec);
  if (!relative) return null;
  const base = 'https://panpan.invalid/';
  const url = new URL(spec, base + from);
  return url.origin === new URL(base).origin ? decodeURIComponent(url.pathname.slice(1)) : null;
}

const featureOf = (path) => path.match(/^features\/([^/]+)\//)?.[1] ?? null;
const pluginOf = (path) => {
  const m = path.match(/^features\/(inventory|ocr|recipes|cooking)\/(kinds|scanners|sources|modes)\/([^/]+)\//);
  return m ? { master: m[1], id: m[3] } : null;
};

/** Which import rule (ARCHITECTURE.md section 3) this import breaks, or null. */
export function importRule(from, to) {
  if (to.startsWith('_reference/')) return 'imports _reference/ (read only, never imported)';
  if (from.startsWith('design-system/')) {
    if (to.startsWith('design-system/') || to === 'core/dom.js') return null;
    if (from.includes('/tests/') && to === 'tools/assert.js') return null; // tests use the assert helpers
    return 'design-system/ may import only core/dom.js';
  }
  if (to.startsWith('design-system/') && !to.endsWith('.css') && !DESIGN_SYSTEM_ENTRY.includes(to)) {
    return 'imports design-system/ internals (use components/index.js or icons/icons.js)';
  }
  const fromFeature = featureOf(from);
  const toFeature = featureOf(to);
  if (toFeature && toFeature !== fromFeature && to !== `features/${toFeature}/index.js`) {
    return `imports the inside of feature '${toFeature}' (use features/${toFeature}/index.js)`;
  }
  const plugin = pluginOf(from);
  if (plugin && toFeature === fromFeature) {
    const target = pluginOf(to);
    if (target && target.id !== plugin.id) return 'a plug-in imports another plug-in';
    if (!target && !to.startsWith(`features/${plugin.master}/core/`)) return "a plug-in imports its master's files outside core/";
  }
  return null;
}

// ---------- class names ----------

const CLASS_WORD = /^(?:pp|is)-[a-z0-9-]*[a-z0-9]$/;

/** Every pp-* and is-* class the code sets, with where it is. */
function classNames(code, isHtml) {
  const out = [];
  const words = (index, text) => {
    for (const word of text.split(/\s+/)) if (CLASS_WORD.test(word)) out.push({ index, name: word });
  };
  const strings = (index, expr) => {
    for (const m of expr.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      // In a template string only the fixed parts are names; a name glued to ${...} is built at run time
      const fixed = m[1] === '`' ? m[2].replace(/\S*\$\{[^}]*\}\S*/g, ' ') : m[2];
      words(index, fixed);
    }
  };
  if (isHtml) {
    for (const m of code.matchAll(/\sclass\s*=\s*(["'])([^"']*)\1/gi)) words(m.index, m[2]);
  }
  // class: '...'   className: [...]   el.className = ...
  for (const m of code.matchAll(/(?:\b(?:class|className)\s*:|\.className\s*=(?!=))\s*/g)) {
    strings(m.index, expression(code, m.index + m[0].length));
  }
  // classList.add('pp-x', 'is-y')
  for (const m of code.matchAll(/\.classList\.(?:add|remove|toggle|contains|replace)\(/g)) {
    strings(m.index, expression(code, m.index + m[0].length, true));
  }
  // querySelector('.pp-x .is-y')
  for (const m of code.matchAll(/\.(?:querySelector|querySelectorAll|closest|matches)\(\s*(['"`])([^'"`]*)\1/g)) {
    for (const s of m[2].matchAll(/\.((?:pp|is)-[\w-]+)/g)) if (CLASS_WORD.test(s[1])) out.push({ index: m.index, name: s[1] });
  }
  return out;
}

/** The expression starting at index: up to a top-level comma, closing bracket, semicolon or line end. */
function expression(code, index, insideCall = false) {
  let depth = 0;
  let quote = null;
  let i = index;
  for (; i < code.length; i += 1) {
    const ch = code[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) {
      if (depth === 0) break;
      depth -= 1;
    } else if (depth === 0 && (ch === ';' || ch === '\n' || (ch === ',' && !insideCall))) break;
  }
  return code.slice(index, i);
}

// ---------- style settings ----------

function styleSettings(code, isHtml) {
  const out = [];
  const addDeclarations = (index, text) => {
    for (const decl of text.split(';')) {
      const at = decl.indexOf(':');
      if (at < 0) continue;
      const prop = decl.slice(0, at).trim();
      if (prop) out.push({ index, prop, value: decl.slice(at + 1).trim() });
    }
  };
  if (isHtml) {
    for (const m of code.matchAll(/\sstyle\s*=\s*(["'])([\s\S]*?)\1/gi)) addDeclarations(m.index, m[2]);
  }
  // el.style.width = ...   el.style.cssText = '...'
  for (const m of code.matchAll(/\.style\.([a-zA-Z]+)\s*=(?!=)\s*([^;\n]+)/g)) {
    if (m[1] === 'cssText') addDeclarations(m.index, unquote(m[2]));
    else out.push({ index: m.index, prop: m[1], value: m[2] });
  }
  // el.style = '...'   el.setAttribute('style', '...')
  for (const m of code.matchAll(/\.style\s*=(?!=)\s*([^;\n]+)|\.setAttribute\(\s*['"`]style['"`]\s*,\s*([^)\n]+)\)/g)) {
    addDeclarations(m.index, unquote(m[1] ?? m[2]));
  }
  // el.style.setProperty('width', ...)
  for (const m of code.matchAll(/\.style\.setProperty\(\s*(['"`])([^'"`]+)\1\s*,\s*([^)\n]+)\)/g)) {
    out.push({ index: m.index, prop: m[2], value: m[3] });
  }
  // h('div', { style: { width: '10px' } })   Object.assign(el.style, { ... })
  for (const m of code.matchAll(/\bstyle\s*:\s*\{([^}]*)\}|Object\.assign\(\s*[\w$.]+\.style\s*,\s*\{([^}]*)\}/g)) {
    for (const pair of splitTopLevel(m[1] ?? m[2])) {
      const at = pair.indexOf(':');
      if (at < 0) continue;
      out.push({ index: m.index, prop: unquote(pair.slice(0, at).trim()), value: pair.slice(at + 1).trim() });
    }
  }
  // h('div', { style: 'color: red' })
  for (const m of code.matchAll(/\bstyle\s*:\s*(['"`])([^'"`]*)\1/g)) addDeclarations(m.index, m[2]);
  return out;
}

function styleAllowed(prop, value) {
  const name = prop.startsWith('--') ? prop : prop.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  const literal = unquote(value.trim());
  if (/^(?:\s*var\(--[\w-]+\)\s*)+$/.test(literal)) return true;
  // A runtime layout property the CSS reads, e.g. --pp-home-btn-h: 72px (colours and fonts are still caught by the value rules)
  if (name.startsWith('--pp-')) return true;
  return LAYOUT.has(name);
}

function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

const unquote = (s) => s.trim().replace(/^(['"`])([\s\S]*)\1$/, '$2');

// ---------- text helpers ----------

/** Blank out // and block comments, keeping strings and line breaks. */
export function stripJsComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') { out += ' '; i += 1; }
    } else if (ch === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 2;
      out += src.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== ch) j += src[j] === '\\' ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

function stripHtmlComments(src) {
  return src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
}

/** VS Code Live Server adds a reload script to every page it serves; it is not ours. */
function stripLiveServer(src) {
  return src.replace(/<!-- Code injected by live-server -->\s*<script>[\s\S]*?<\/script>/, '');
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const lineText = (text, index) => {
  const start = text.lastIndexOf('\n', index - 1) + 1;
  const end = text.indexOf('\n', index);
  return text.slice(start, end < 0 ? undefined : end).trim().slice(0, 120);
};
