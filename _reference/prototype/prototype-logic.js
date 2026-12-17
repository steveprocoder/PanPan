/* READ ONLY REFERENCE. Extracted from _reference/prototype/PanPan Prototype.dc.html so it is easier to read.
   This is the prototype's logic (data, rules, state). It runs inside Claude Design's runtime,
   not in the new app. Port its rules and data; never import this file. */

/* STYLE RULES FOR THIS PAGE. Read the top of ds/panpan.css before changing anything you can see.
   - Colours, fonts, font sizes, shadows and radii come ONLY from the design system: a class from ds/panpan.css or var(--token).
     Never type a hex colour, rgb() colour or font name in the markup above or in this script.
   - Inline style="..." in the markup is for layout only: position, size, flex, gap, margin and padding (use space tokens where one fits).
     Some older inline font sizes remain. When you touch one, replace it with a type class or a --type-* token.
   - Styles one screen alone uses go in ds/screens.css. Shared styles go in ds/panpan.css. No <style> blocks here.
   - A new screen uses .pp-screen, .pp-screen-head and .pp-screen-body (template at the top of ds/panpan.css).
   - Screen-size rules live in section 5 of ds/panpan.css. Do not add @media rules here. */

/* Recipe page mock: time, servings, kit and method for each idea */
const RECIPE_INFO = {
  'Chicken tomato pasta': { time: '30 min', serves: 2, kit: ['saucepan', 'frying pan', 'hob'], steps: ['Boil the pasta for 10 minutes.', 'Fry the onion and garlic, then the chicken until cooked through.', 'Tip in the tomatoes and simmer for 10 minutes.', 'Stir through the pasta and top with parmesan.'] },
  'Veggie omelette': { time: '15 min', serves: 1, kit: ['frying pan', 'hob'], steps: ['Whisk the eggs with a pinch of salt.', 'Fry the sliced pepper and mushroom for 3 minutes.', 'Pour in the eggs and cook gently until nearly set.', 'Scatter over the cheese, fold and serve.'] },
  'Chicken stir-fry': { time: '25 min', serves: 2, kit: ['saucepan', 'frying pan', 'hob'], steps: ['Put the rice on to cook for 12 minutes.', 'Slice the chicken and fry until golden.', 'Add the garlic, pepper and broccoli and stir-fry for 4 minutes.', 'Serve on the rice.'] },
  'BLT sandwich': { time: '10 min', serves: 1, kit: ['frying pan', 'toaster'], steps: ['Fry the bacon until crisp.', 'Toast the bread.', 'Slice the tomato and wash the lettuce.', 'Stack it all up and cut in half.'] },
  'Creamy mushroom pasta': { time: '20 min', serves: 2, kit: ['saucepan', 'frying pan', 'hob'], steps: ['Boil the pasta for 10 minutes.', 'Fry the mushrooms and garlic for 5 minutes.', 'Stir in the milk and cheese until creamy.', 'Toss with the drained pasta.'] },
  'Steak and chips': { time: '40 min', serves: 2, kit: ['oven', 'baking tray', 'frying pan'], steps: ['Cut the potatoes into chips and roast for 30 minutes.', 'Soften the sliced onion in butter.', 'Sear the steak for 3 minutes each side, then let it rest.', 'Serve with the chips and onions.'] },
  'Fish with crispy potatoes': { time: '35 min', serves: 2, kit: ['oven', 'baking tray', 'saucepan'], steps: ['Roast the sliced potatoes for 25 minutes.', 'Add the fish to the tray for the last 12 minutes.', 'Steam the broccoli.', 'Finish with a knob of butter.'] },
  'Big crunchy salad': { time: '10 min', serves: 2, kit: [], steps: ['Chop everything into bite-size pieces.', 'Toss it all in a big bowl.', 'Crumble over the cheese.', 'Dress just before eating.'] },
  'Banana pancakes': { time: '15 min', serves: 2, kit: ['blender', 'frying pan', 'hob'], steps: ['Blend the banana, eggs and milk.', 'Pour small pools into a hot pan.', 'Flip when bubbles appear.', 'Drizzle with honey.'] }
};
/* Recipe tags for the filters on Recipe ideas: meal and diet (time comes from RECIPE_INFO) */
const RECIPE_TAGS = {
  'Chicken tomato pasta': { meal: 'Dinner', diet: ['High protein'] }, 'Veggie omelette': { meal: 'Breakfast', diet: ['Vegetarian', 'Gluten-free', 'High protein'] },
  'Chicken stir-fry': { meal: 'Dinner', diet: ['High protein', 'Dairy-free', 'Gluten-free'] }, 'BLT sandwich': { meal: 'Lunch', diet: ['Dairy-free'] },
  'Creamy mushroom pasta': { meal: 'Dinner', diet: ['Vegetarian'] }, 'Steak and chips': { meal: 'Dinner', diet: ['High protein', 'Gluten-free'] },
  'Fish with crispy potatoes': { meal: 'Dinner', diet: ['High protein', 'Gluten-free'] }, 'Big crunchy salad': { meal: 'Lunch', diet: ['Vegetarian', 'Gluten-free'] },
  'Banana pancakes': { meal: 'Breakfast', diet: ['Vegetarian'] }
};
const MEALS = ['Breakfast', 'Lunch', 'Dinner'], DIETS = ['Vegetarian', 'High protein', 'Dairy-free', 'Gluten-free'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
/* Search: suggests families and items, forgiving typos and plurals. Results are keys: 'pasta' or 'pasta/penne' */
const lev = (a, b) => {
  if (!a.length) return b.length; if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
};
const suggestFoods = (raw, max) => {
  const q = raw.trim().toLowerCase(); if (!q) return [];
  const qs = q.length > 3 ? q.replace(/(es|s)$/, '') : q;
  const tol = q.length >= 6 ? 2 : q.length >= 4 ? 1 : 0;
  const best = {};
  searchIndex().forEach(({ key, text: n }) => {
    let score = null;
    if (n === q || n === qs) score = 0;
    else if (n.startsWith(q)) score = 1;
    else if (q.length >= 2 && n.includes(q)) score = 2;
    else if (tol) { const d = Math.min(lev(q, n), lev(qs, n), lev(q, n.slice(0, q.length))); if (d <= tol) score = 2 + d; }
    if (score !== null && (best[key] === undefined || score < best[key].score)) best[key] = { score, len: n.length };
  });
  return Object.keys(best).sort((a, b) => best[a].score - best[b].score || best[a].len - best[b].len).slice(0, max);
};
const OFF = 2;
const OFF_STYLE = { animation: 'none', boxShadow: 'var(--ring-urgent)' };
/* The cupboard: six shelves inside (the kitchen shows the top two as a preview, in one even unit), plus the fruit bowl on the counter */
const CUP_SHELVES = ['shelf1', 'shelf2', 'shelf3', 'shelf4', 'shelf5', 'shelf6'];
const SHELF_LABELS = { shelf1: 'Dry food', shelf2: 'Veg & bread', shelf3: 'Spuds & onions', shelf4: 'Tins & jars', shelf5: 'Baking', shelf6: 'Snacks' };
const CAPS = { shelf1: 6, shelf2: 6, shelf3: 6, shelf4: 6, shelf5: 6, shelf6: 6, counter: 3, open1: 2, open2: 2 };
/* Open shelves: two floating shelves on the kitchen wall, under the cupboard. Two foods each */
const OPEN_SHELVES = ['open1', 'open2'], OPEN_LABELS = { open1: 'Open shelf, left', open2: 'Open shelf, right' };
const PREVIEW = { shelf1: 6, shelf2: 6 };
const DAY = 864e5;
/* Timers that wait for an animation, in ms. Keep in step with the --duration-* tokens in ds/panpan.css */
const MS = { quick: 140, release: 160, drop: 180, pop: 220, move: 320, mock: 650, msg: 3200, alarm: 8000 };
const FOOD_TYPE = { rice: 'Grain', pasta: 'Grain', tins: 'Tinned food', salt: 'Seasoning', onion: 'Veg', garlic: 'Veg', potato: 'Veg', avocado: 'Fruit', bread: 'Bakery',
  apple: 'Fruit', banana: 'Fruit', lemon: 'Fruit', honey: 'Cupboard staple', milk: 'Dairy', juice: 'Drink', eggs: 'Eggs', butter: 'Dairy', cheese: 'Dairy', yoghurt: 'Dairy',
  mushroom: 'Veg', chicken: 'Meat', steak: 'Meat', bacon: 'Meat', fish: 'Fish', tomato: 'Veg', pepper: 'Veg', lettuce: 'Salad', broccoli: 'Veg', cucumber: 'Salad', carrot: 'Veg',
  orange: 'Fruit', lime: 'Fruit', grapes: 'Fruit', strawberry: 'Fruit', cherries: 'Fruit', pear: 'Fruit', peach: 'Fruit', pineapple: 'Fruit', watermelon: 'Fruit', kiwi: 'Fruit', blueberries: 'Fruit', mango: 'Fruit', coconut: 'Fruit',
  corn: 'Veg', chilli: 'Veg', aubergine: 'Veg', 'sweet potato': 'Veg', peas: 'Veg', spinach: 'Leafy greens', cauliflower: 'Veg', celery: 'Veg', courgette: 'Veg', beetroot: 'Veg', radish: 'Veg', ginger: 'Spice', herbs: 'Herbs', cabbage: 'Leafy greens',
  sausages: 'Meat', ham: 'Meat', mince: 'Meat', prawns: 'Seafood', salmon: 'Fish', tofu: 'Plant protein', cream: 'Dairy', 'ice cream': 'Frozen', beans: 'Tinned food', pizza: 'Frozen',
  croissant: 'Bakery', bagel: 'Bakery', cereal: 'Breakfast', oats: 'Breakfast', flour: 'Baking', sugar: 'Baking', oil: 'Cooking oil', jam: 'Spread', ketchup: 'Sauce',
  coffee: 'Drink', tea: 'Drink', water: 'Drink', chocolate: 'Snack', biscuits: 'Snack', crisps: 'Snack', noodles: 'Grain' };
const FRIDGE_SPOT = { door: 'Fridge door', f1: 'Fridge, shelf 1', f2: 'Fridge, shelf 2', f3: 'Fridge, shelf 3', f4: 'Fridge, shelf 4', drawer: 'Veg drawer', freezer: 'Freezer' };
const useByText = days => {
  if (days < 0) return 'Expired';
  if (days === 0) return 'Today';
  if (days <= 1) return 'Tomorrow';
  if (days < 14) return 'In ' + days + ' days, ' + new Date(Date.now() + days * DAY).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  if (days < 60) return 'In about ' + Math.round(days / 7) + ' weeks';
  if (days < 365) return 'In about ' + Math.round(days / 30) + ' months';
  return 'Over a year';
};
/* Confirm shop: how long new food keeps, and where it goes in the kitchen */
const TYPE_DAYS = { Veg: 7, Salad: 5, 'Leafy greens': 4, Herbs: 5, Spice: 21, Fruit: 7, Meat: 3, Fish: 2, Seafood: 2, Dairy: 10, Eggs: 21, Drink: 7, Bakery: 4, Frozen: 90,
  'Tinned food': 365, Grain: 365, Baking: 365, Breakfast: 180, Snack: 60, Spread: 90, Sauce: 120, 'Cooking oil': 365, Seasoning: 900, 'Cupboard staple': 365, 'Plant protein': 7 };
/* ---------- Food data: families > items > batches ----------
   A family has one icon (chicken, pasta). Its items are the specific things you buy (breast, diced, penne, gnocchi).
   u = how an item is measured: 'g' grams, 'ml' millilitres (stored like grams), 'unit' whole things with a rough weight (gpu = grams per unit, so recipes in grams still work).
   pack = a usual shop pack in that measure, days = how long a fresh one keeps, spot = where it gets put away.
   What you hold is a list of batches, one per thing bought, each with its own amount and days until it expires (below 0 = expired). */
const IT = (label, u, gpu, pack, days, spot) => ({ label, u, gpu: u === 'unit' ? gpu : 1, pack, days, spot });
const FAM = {
  chicken: { name: 'Chicken', icon: 'chicken', type: 'Meat', lowG: 200, items: {
    breast: IT('breast', 'unit', 150, 2, 3, 'f2'), diced: IT('diced', 'g', 0, 400, 2, 'f2'), thighs: IT('thighs', 'unit', 110, 6, 3, 'f2'), mince: IT('mince', 'g', 0, 500, 2, 'f2') } },
  beef: { name: 'Beef', icon: 'steak', type: 'Meat', lowG: 200, items: {
    mince: IT('mince', 'g', 0, 500, 3, 'f2'), steak: IT('steak', 'unit', 225, 2, 4, 'f2'), diced: IT('diced', 'g', 0, 400, 3, 'f2') } },
  pasta: { name: 'Pasta', icon: 'pasta', type: 'Grain', items: {
    penne: IT('penne', 'g', 0, 500, 400, 'shelf1'), spaghetti: IT('spaghetti', 'g', 0, 500, 400, 'shelf1'), fusilli: IT('fusilli', 'g', 0, 500, 400, 'shelf1'), gnocchi: IT('gnocchi', 'g', 0, 500, 45, 'shelf1') } },
  rice: { name: 'Rice', icon: 'rice', type: 'Grain', lowG: 200, items: { basmati: IT('basmati', 'g', 0, 1000, 400, 'shelf1'), risotto: IT('risotto', 'g', 0, 500, 400, 'shelf1') } },
  onion: { name: 'Onion', icon: 'onion', type: 'Veg', items: { brown: IT('brown', 'unit', 150, 3, 21, 'shelf3'), red: IT('red', 'unit', 150, 3, 18, 'shelf3'), spring: IT('spring', 'unit', 100, 1, 7, 'drawer') } },
  pepper: { name: 'Pepper', icon: 'pepper', type: 'Veg', items: { red: IT('red', 'unit', 160, 1, 8, 'f4'), green: IT('green', 'unit', 160, 1, 8, 'f4'), yellow: IT('yellow', 'unit', 160, 1, 8, 'f4') } },
  potato: { name: 'Potato', icon: 'potato', type: 'Veg', lowG: 300, items: { baking: IT('baking', 'unit', 250, 4, 21, 'shelf3'), new: IT('new', 'g', 0, 750, 10, 'shelf3'), mashing: IT('mashing', 'unit', 180, 6, 21, 'shelf3') } },
  tomato: { name: 'Tomato', icon: 'tomato', type: 'Veg', items: { salad: IT('salad', 'unit', 100, 6, 6, 'f4'), cherry: IT('cherry', 'g', 0, 250, 5, 'f4'), tinned: IT('tinned', 'unit', 400, 1, 600, 'shelf4') } },
  mushroom: { name: 'Mushroom', icon: 'mushroom', type: 'Veg', items: { button: IT('button', 'g', 0, 250, 5, 'f3'), chestnut: IT('chestnut', 'g', 0, 250, 5, 'f3'), portobello: IT('portobello', 'unit', 90, 2, 4, 'f3') } },
  cheese: { name: 'Cheese', icon: 'cheese', type: 'Dairy', items: { cheddar: IT('cheddar', 'g', 0, 400, 30, 'f1'), mozzarella: IT('mozzarella', 'unit', 125, 1, 7, 'f1'), parmesan: IT('parmesan', 'g', 0, 150, 60, 'f1'), feta: IT('feta', 'g', 0, 200, 10, 'f1') } }
};
/* One-item families: [key, type, measure, grams per unit, pack, days, spot, running-low grams] */
[
  ['milk', 'Dairy', 'ml', 0, 1000, 7, 'door', 300], ['eggs', 'Eggs', 'unit', 60, 6, 21, 'door', 130], ['butter', 'Dairy', 'g', 0, 250, 40, 'door', 125],
  ['juice', 'Drink', 'ml', 0, 1000, 7, 'door'], ['yoghurt', 'Dairy', 'g', 0, 500, 10, 'f1'], ['bacon', 'Meat', 'g', 0, 300, 10, 'f2'], ['fish', 'Fish', 'unit', 140, 2, 2, 'f2'],
  ['broccoli', 'Veg', 'unit', 350, 1, 5, 'drawer'], ['lettuce', 'Salad', 'unit', 300, 1, 5, 'drawer'], ['cucumber', 'Salad', 'unit', 300, 1, 7, 'drawer'], ['carrot', 'Veg', 'unit', 80, 6, 21, 'drawer'],
  ['garlic', 'Veg', 'unit', 50, 1, 30, 'shelf2', 50], ['bread', 'Bakery', 'unit', 800, 1, 5, 'shelf2'], ['avocado', 'Fruit', 'unit', 170, 2, 4, 'shelf2'],
  ['banana', 'Fruit', 'unit', 120, 6, 5, 'counter'], ['apple', 'Fruit', 'unit', 180, 4, 14, 'counter'], ['lemon', 'Fruit', 'unit', 100, 1, 14, 'counter'],
  ['salt', 'Seasoning', 'g', 0, 750, 900, 'shelf1', 100], ['honey', 'Cupboard staple', 'g', 0, 340, 700, 'shelf4'], ['beans', 'Tinned food', 'unit', 400, 1, 600, 'shelf4'],
  ['flour', 'Baking', 'g', 0, 1000, 240, 'shelf5'], ['sugar', 'Baking', 'g', 0, 1000, 700, 'shelf5'], ['cereal', 'Breakfast', 'g', 0, 500, 120, 'shelf6'], ['biscuits', 'Snack', 'g', 0, 300, 60, 'shelf6']
].forEach(([k, type, u, gpu, pack, days, spot, lowG]) => { FAM[k] = { name: cap(k), icon: k, type, lowG, items: { [k]: IT(k, u, gpu, pack, days, spot) } }; });
/* Where a new kind of food goes, by type */
const autoSpot = (t, loc) => loc === 'fridge'
  ? (t === 'Frozen' ? 'freezer' : ['Veg', 'Salad', 'Leafy greens', 'Herbs', 'Spice'].includes(t) ? 'drawer' : t === 'Drink' ? 'door' : ['Meat', 'Fish', 'Seafood'].includes(t) ? 'f2' : ['Dairy', 'Eggs', 'Plant protein'].includes(t) ? 'f1' : 'f3')
  : (t === 'Fruit' ? 'counter' : t === 'Veg' ? 'shelf3' : t === 'Bakery' ? 'shelf2' : ['Tinned food', 'Sauce', 'Spread'].includes(t) ? 'shelf4' : t === 'Baking' ? 'shelf5' : ['Snack', 'Breakfast', 'Drink'].includes(t) ? 'shelf6' : 'shelf1');
/* Any other food with a picture becomes a one-item family the first time it's needed (search, shopping) */
const SKIP_AUTO = new Set(['tins', 'mince']);
let autoDone = false;
const fams = () => {
  if (!autoDone && window.PanPan && window.PanPan.EMOJI_GROUPS) {
    autoDone = true;
    const g = window.PanPan.EMOJI_GROUPS, fridge = g.Fridge || {}, taken = new Set(Object.values(FAM).map(f => f.icon));
    Object.keys(Object.assign({}, g.Fridge, g.Cupboard)).forEach(k => {
      if (FAM[k] || taken.has(k) || SKIP_AUTO.has(k)) return;
      const type = FOOD_TYPE[k] || 'Food';
      FAM[k] = { name: cap(k), icon: k, type, auto: true, items: { [k]: IT(k, 'unit', 100, 1, TYPE_DAYS[type] || 7, autoSpot(type, fridge[k] ? 'fridge' : 'cupboard')) } };
    });
  }
  return FAM;
};
const famOf = f => fams()[f];
const itemOf = (f, i) => { const F = famOf(f); if (!F) return null; return F.items[i] || F.items[Object.keys(F.items)[0]]; };
const firstItem = f => Object.keys(famOf(f).items)[0];
const multi = f => { const F = famOf(f); return !!F && Object.keys(F.items).length > 1; };
const famName = f => (famOf(f) || { name: cap(String(f)) }).name;
const iconOf = f => (famOf(f) || { icon: 'list' }).icon;
/* An item's short name: "penne", "diced". One-item families just use the family name */
const itemName = (f, i) => multi(f) ? itemOf(f, i).label : famName(f).toLowerCase();
const FRIDGE_SPOTS = ['door', 'f1', 'f2', 'f3', 'f4', 'drawer', 'freezer'];
const locOf = spot => FRIDGE_SPOTS.includes(spot) ? 'fridge' : 'cupboard';
const usable = b => b.days >= 0;
const toG = b => b.amt * itemOf(b.fam, b.item).gpu;
const byDays = (a, b) => a.days - b.days;
/* Amounts as shown: 450 g, 1.2 kg, 500 ml, 1 l, ×3, ×1½, ×½ */
const halves = n => { const w = Math.floor(n + 1e-9), h = n - w >= 0.25; return ((w ? String(w) : '') + (h ? '½' : '')) || '0'; };
const fmtAmt = (it, amt) => it.u === 'unit' ? '×' + halves(amt)
  : it.u === 'ml' ? (amt >= 1000 ? +(amt / 1000).toFixed(2) + ' l' : Math.round(amt) + ' ml')
  : (amt >= 1000 ? +(amt / 1000).toFixed(2) + ' kg' : Math.round(amt) + ' g');
/* How much of an item a recipe's grams come to: units round up to the nearest half */
const needAmt = (it, g) => it.u === 'unit' ? Math.max(0.5, Math.ceil(g / it.gpu * 2 - 1e-9) / 2) : g;
/* Take grams from batches in the order given. Units are taken in halves. Returns the new stock, the batches as they were (for undo), and how much was missing */
const takeG = (stock, ids, g) => {
  let left = g, out = stock.map(b => ({ ...b }));
  const before = [];
  ids.forEach(id => {
    if (left <= 0.5) return;
    const b = out.find(x => x.id === id); if (!b) return;
    const it = itemOf(b.fam, b.item), want = it.u === 'unit' ? Math.ceil(left / it.gpu * 2 - 1e-9) / 2 : left, take = Math.min(want, b.amt);
    before.push({ ...stock.find(x => x.id === id), idx: stock.findIndex(x => x.id === id) });
    left -= take * it.gpu;
    const rest = Math.round((b.amt - take) * 100) / 100;
    if (rest <= 0.001) out = out.filter(x => x.id !== id); else b.amt = rest;
  });
  return { stock: out, before, short: Math.max(0, left) };
};
/* One tile per family per place: the kitchen, cupboard and fridge show these. The most urgent batch leads */
const tilesOf = stock => {
  const map = new Map();
  stock.forEach(b => { const id = b.fam + '@' + b.spot; if (!map.has(id)) map.set(id, { id, fam: b.fam, spot: b.spot, batches: [] }); map.get(id).batches.push(b); });
  return [...map.values()].map(t => { t.batches.sort(byDays); return { ...t, loc: locOf(t.spot), icon: iconOf(t.fam), days: t.batches[0].days, qty: t.batches.length }; });
};
/* One entry per family across the whole kitchen */
const famsOf = stock => {
  const map = new Map();
  stock.forEach(b => { if (!map.has(b.fam)) map.set(b.fam, { fam: b.fam, batches: [] }); map.get(b.fam).batches.push(b); });
  return [...map.values()].map(f => {
    f.batches.sort(byDays); const ub = f.batches.filter(usable);
    return { ...f, icon: iconOf(f.fam), days: f.batches[0].days, usable: ub.length > 0, uDays: ub.length ? ub[0].days : null, usableG: ub.reduce((t, b) => t + toG(b), 0) };
  });
};
/* Search entries: every family by name (and icon), plus each item of a family with several */
const searchIndex = () => {
  const out = [];
  Object.entries(fams()).forEach(([k, F]) => {
    if (F.prep) return;
    out.push({ key: k, text: F.name.toLowerCase() });
    if (F.icon !== k) out.push({ key: k, text: F.icon });
    const its = Object.keys(F.items);
    if (its.length > 1) its.forEach(i => out.push({ key: k + '/' + i, text: F.items[i].label }));
  });
  return out;
};
const keyFam = key => String(key).split('/')[0];
const keyItem = key => String(key).split('/')[1] || null;
const isKey = key => { const F = famOf(keyFam(key)); return !!F && (!keyItem(key) || !!F.items[keyItem(key)]); };
const keyIcon = key => iconOf(keyFam(key));
const keyLabel = key => keyItem(key) ? cap(itemOf(keyFam(key), keyItem(key)).label) : famName(keyFam(key));
/* Seed kitchen: [family, item, spot, amount, days left]. A mix of grams and units, fresh, soon and expired */
const SEED = [
  ['chicken', 'breast', 'f2', 2, 3], ['chicken', 'diced', 'f2', 400, 1], ['chicken', 'thighs', 'freezer', 6, 60],
  ['beef', 'mince', 'f2', 500, -1], ['beef', 'steak', 'freezer', 2, 90],
  ['pasta', 'penne', 'shelf1', 500, 300], ['pasta', 'spaghetti', 'shelf1', 350, 200], ['rice', 'basmati', 'shelf1', 180, 400], ['salt', 'salt', 'open1', 80, 900],
  ['garlic', 'garlic', 'open2', 2, 20], ['bread', 'bread', 'shelf2', 1, 3], ['avocado', 'avocado', 'shelf2', 2, 2],
  ['onion', 'brown', 'shelf3', 3, 20], ['onion', 'red', 'shelf3', 1, 2], ['potato', 'baking', 'shelf3', 4, 14], ['potato', 'new', 'shelf3', 600, 6],
  ['tomato', 'tinned', 'shelf4', 2, 500], ['beans', 'beans', 'open2', 2, 600], ['flour', 'flour', 'shelf5', 1000, 240], ['sugar', 'sugar', 'open1', 500, 700],
  ['cereal', 'cereal', 'shelf6', 375, 120], ['biscuits', 'biscuits', 'shelf6', 300, 40],
  ['banana', 'banana', 'counter', 6, 2], ['apple', 'apple', 'counter', 4, 10],
  ['milk', 'milk', 'door', 1000, 2], ['juice', 'juice', 'door', 1000, 6], ['eggs', 'eggs', 'door', 6, 12], ['butter', 'butter', 'door', 100, 30],
  ['cheese', 'cheddar', 'f1', 400, 25], ['cheese', 'mozzarella', 'f1', 1, 1], ['yoghurt', 'yoghurt', 'f1', 500, 5],
  ['mushroom', 'chestnut', 'f3', 250, 3], ['tomato', 'salad', 'f4', 3, 4], ['tomato', 'cherry', 'f4', 250, 2], ['pepper', 'red', 'f4', 2, 5], ['pepper', 'green', 'f4', 1, 1],
  ['onion', 'spring', 'drawer', 1, -2], ['broccoli', 'broccoli', 'drawer', 1, 4], ['lettuce', 'lettuce', 'drawer', 1, 1], ['cucumber', 'cucumber', 'drawer', 1, 5], ['carrot', 'carrot', 'drawer', 6, 12],
  ['bacon', 'bacon', 'freezer', 300, 60], ['fish', 'fish', 'freezer', 2, 90]
];
const seedStock = () => SEED.map(([fam, item, spot, amt, days], i) => ({ id: 'b' + (i + 1), fam, item, spot, amt, days }));
let batchSeq = 1000;
const newId = () => 'b' + (++batchSeq);
/* Recipes: each ingredient is a family, the item it's written for, and grams */
const RECIPE_DATA = [
  ['Chicken tomato pasta', [['pasta', 'penne', 200], ['chicken', 'breast', 300], ['tomato', 'tinned', 400], ['onion', 'brown', 150], ['garlic', 'garlic', 25], ['cheese', 'parmesan', 30]]],
  ['Veggie omelette', [['eggs', 'eggs', 180], ['pepper', 'red', 80], ['mushroom', 'chestnut', 100], ['cheese', 'cheddar', 40]]],
  ['Chicken stir-fry', [['chicken', 'diced', 300], ['rice', 'basmati', 150], ['pepper', 'red', 160], ['broccoli', 'broccoli', 175], ['garlic', 'garlic', 25]]],
  ['BLT sandwich', [['bacon', 'bacon', 100], ['lettuce', 'lettuce', 75], ['tomato', 'salad', 100], ['bread', 'bread', 100]]],
  ['Creamy mushroom pasta', [['pasta', 'penne', 200], ['mushroom', 'chestnut', 250], ['garlic', 'garlic', 25], ['cheese', 'parmesan', 40], ['milk', 'milk', 200]]],
  ['Steak and chips', [['beef', 'steak', 450], ['potato', 'baking', 500], ['onion', 'brown', 150], ['butter', 'butter', 25]]],
  ['Fish with crispy potatoes', [['fish', 'fish', 280], ['potato', 'new', 400], ['broccoli', 'broccoli', 175], ['butter', 'butter', 25]]],
  ['Big crunchy salad', [['lettuce', 'lettuce', 300], ['cucumber', 'cucumber', 150], ['tomato', 'salad', 200], ['cheese', 'cheddar', 60], ['onion', 'red', 75]]],
  ['Banana pancakes', [['banana', 'banana', 240], ['eggs', 'eggs', 120], ['milk', 'milk', 150], ['honey', 'honey', 30]]]
].map(([name, ing]) => ({ name, ing: ing.map(([fam, item, g]) => ({ fam, item, g })) }));
const RECIPES = RECIPE_DATA.map(r => [r.name, r.ing.map(x => x.fam)]);
/* Recipes a mock "watch the video" import can return: TikTok and Instagram links turn into one of these */
const VIDEO_RECIPES = [
  { name: 'Baked feta pasta', ing: [['pasta', 'penne', 250], ['tomato', 'cherry', 400], ['cheese', 'feta', 200], ['garlic', 'garlic', null]],
    info: { time: '35 min', serves: 2, kit: ['oven', 'saucepan'], steps: ['Put the tomatoes and garlic in a dish with the feta block in the middle.', 'Bake for 25 minutes until the tomatoes burst.', 'Meanwhile boil the pasta.', 'Mash the feta and tomatoes together and stir in the pasta.'] } },
  { name: 'Honey garlic chicken', ing: [['chicken', 'thighs', 440], ['honey', 'honey', 60], ['garlic', 'garlic', 50], ['rice', 'basmati', 150], ['broccoli', 'broccoli', null]],
    info: { time: '30 min', serves: 2, kit: ['frying pan', 'saucepan', 'hob'], steps: ['Put the rice on to cook.', 'Fry the chicken skin side down until crisp.', 'Add the garlic and honey and let it go sticky.', 'Steam the broccoli and serve it all on the rice.'] } },
  { name: 'Crispy smashed potatoes', ing: [['potato', 'new', 600], ['butter', 'butter', 40], ['cheese', 'parmesan', 30], ['onion', 'spring', null]],
    info: { time: '45 min', serves: 2, kit: ['oven', 'baking tray', 'saucepan'], steps: ['Boil the potatoes until soft.', 'Smash each one flat on a tray and brush with melted butter.', 'Roast for 25 minutes until crisp.', 'Top with parmesan and sliced spring onion.'] } }
];
/* What a recipe ingredient draws on: the recipe's own item if you have any, otherwise the rest of its family, soonest first */
const poolFor = (stock, x) => { const fam = stock.filter(b => b.fam === x.fam && usable(b)).sort(byDays), own = fam.filter(b => b.item === x.item); return own.length ? own : fam; };
const poolG = (stock, x) => poolFor(stock, x).reduce((t, b) => t + toG(b), 0);
/* Receipt lines: family, item, amount in the item's own measure, and the name as printed */
const lineText = (fam, item) => itemName(fam, item).toUpperCase();
const printedQty = (fam, item, amt) => fmtAmt(itemOf(fam, item), amt).toUpperCase().replace(' ', '');
const seedReceipts = () => {
  const at = (d, hh, mm) => { const t = new Date(Date.now() - d * DAY); t.setHours(hh, mm, 0, 0); return t.getTime(); };
  const L = (fam, item, amt, text) => ({ fam, item, amt, text });
  return [
    { id: 'r3', at: at(3, 18, 42), total: 23.4, lines: [L('milk', 'milk', 1000, 'MILK'), L('eggs', 'eggs', 6, 'EGGS'), L('bread', 'bread', 1, 'BREAD'), L('chicken', 'breast', 2, 'CHKN BREAST'), L('broccoli', 'broccoli', 1, 'BROCCOLI'), L('tomato', 'salad', 6, 'TOMATOES'), L('cheese', 'cheddar', 400, 'CHEDDAR')] },
    { id: 'r2', at: at(10, 11, 5), total: 14.85, lines: [L('pasta', 'penne', 500, 'PENNE'), L('rice', 'basmati', 1000, 'BASMATI'), L('onion', 'brown', 3, 'ONIONS'), L('garlic', 'garlic', 1, 'GARLIC'), L('apple', 'apple', 4, 'APPLES'), L('banana', 'banana', 6, 'BANANAS')] },
    { id: 'r1', at: at(17, 19, 20), total: 31.1, lines: [L('beef', 'steak', 2, 'STEAK'), L('fish', 'fish', 2, 'FISH FILLETS'), L('bacon', 'bacon', 300, 'BACON'), L('potato', 'baking', 6, 'POTATOES'), L('lettuce', 'lettuce', 1, 'LETTUCE'), L('cucumber', 'cucumber', 1, 'CUCUMBER'), L('yoghurt', 'yoghurt', 500, 'YOGHURT'), L('juice', 'juice', 1000, 'JUICE'), L('butter', 'butter', 250, 'BUTTER'), { fam: null, item: null, amt: 1, text: 'BAG FOR LIFE', nonFood: true }] }
  ];
};
const fmtDate = t => {
  const d = new Date(t), n = new Date();
  if (d.toDateString() === n.toDateString()) return 'Today';
  if (d.toDateString() === new Date(n.getTime() - DAY).toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};
const fmtTime = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
/* MOCK: MACRO_100 and MACRO_TYPE stand in for a food database. Real: look each food up in a nutrition database by name or barcode.
   ---------- Macros: assumed calories, protein, carbs and fat ----------
   MACRO_100 is the prototype's food database: [kcal, protein g, carbs g, fat g] per 100 g (or 100 ml) for every food, with item overrides as 'family/item'.
   In the real app this is a lookup in a nutrition database (for example the UK CoFID tables, or Open Food Facts by barcode).
   MACRO_TYPE covers any other food by its type. A food's macros are kept per portion: 1 unit for things you count,
   100 g (or ml) otherwise, until the user changes it (state.macros, keyed 'family/item'). */
const MACRO_100 = {
  chicken: [165, 31, 0, 4], 'chicken/thighs': [209, 26, 0, 11], 'chicken/mince': [143, 17, 0, 8],
  beef: [250, 26, 0, 17], 'beef/steak': [271, 25, 0, 19], 'beef/diced': [200, 30, 0, 8],
  pasta: [360, 13, 72, 2], 'pasta/gnocchi': [130, 3, 28, 0.3], rice: [350, 7, 78, 1],
  onion: [40, 1, 9, 0.1], pepper: [30, 1, 6, 0.3], potato: [77, 2, 17, 0.1], tomato: [18, 1, 4, 0.2], 'tomato/tinned': [20, 1, 3.5, 0.1],
  mushroom: [22, 3, 3, 0.3], cheese: [410, 25, 1, 34], 'cheese/mozzarella': [280, 28, 3, 17], 'cheese/parmesan': [430, 38, 4, 29], 'cheese/feta': [265, 14, 4, 21],
  milk: [50, 3.5, 4.8, 1.8], eggs: [143, 13, 1, 10], butter: [717, 1, 0, 81], juice: [45, 0.7, 10, 0], yoghurt: [80, 6, 6, 3], bacon: [250, 16, 1, 20], fish: [100, 20, 0, 2],
  broccoli: [34, 3, 7, 0.4], lettuce: [15, 1.4, 3, 0.2], cucumber: [15, 0.7, 3.6, 0.1], carrot: [41, 1, 10, 0.2], garlic: [149, 6, 33, 0.5], bread: [250, 9, 49, 3],
  avocado: [160, 2, 9, 15], banana: [89, 1, 23, 0.3], apple: [52, 0.3, 14, 0.2], lemon: [29, 1, 9, 0.3], salt: [0, 0, 0, 0], honey: [304, 0.3, 82, 0],
  beans: [80, 5, 13, 0.4], flour: [364, 10, 76, 1], sugar: [400, 0, 100, 0], cereal: [380, 8, 80, 2], biscuits: [480, 6, 66, 21],
  orange: [47, 0.9, 12, 0.1], lime: [30, 0.7, 11, 0.2], grapes: [69, 0.7, 18, 0.2], strawberry: [32, 0.7, 7.7, 0.3], cherries: [63, 1.1, 16, 0.2], pear: [57, 0.4, 15, 0.1],
  peach: [39, 0.9, 10, 0.3], pineapple: [50, 0.5, 13, 0.1], watermelon: [30, 0.6, 7.6, 0.2], kiwi: [61, 1.1, 15, 0.5], blueberries: [57, 0.7, 14, 0.3], mango: [60, 0.8, 15, 0.4],
  coconut: [354, 3.3, 15, 33], corn: [86, 3.3, 19, 1.4], chilli: [40, 1.9, 9, 0.4], aubergine: [25, 1, 6, 0.2], 'sweet potato': [86, 1.6, 20, 0.1], peas: [81, 5.4, 14, 0.4],
  spinach: [23, 2.9, 3.6, 0.4], cauliflower: [25, 1.9, 5, 0.3], celery: [16, 0.7, 3, 0.2], courgette: [17, 1.2, 3.1, 0.3], beetroot: [43, 1.6, 10, 0.2], radish: [16, 0.7, 3.4, 0.1],
  ginger: [80, 1.8, 18, 0.8], herbs: [40, 3, 7, 0.6], cabbage: [25, 1.3, 6, 0.1], sausages: [270, 13, 9, 20], ham: [145, 21, 1.5, 6], prawns: [99, 24, 0.2, 0.3],
  salmon: [208, 20, 0, 13], tofu: [120, 13, 2, 7], cream: [340, 2, 3, 36], 'ice cream': [207, 3.5, 24, 11], pizza: [266, 11, 33, 10], croissant: [406, 8, 45, 21],
  bagel: [257, 10, 50, 1.6], oats: [379, 13, 68, 6.5], oil: [884, 0, 0, 100], jam: [250, 0.4, 62, 0.1], ketchup: [112, 1.2, 26, 0.1], coffee: [2, 0.1, 0, 0],
  tea: [1, 0, 0.3, 0], chocolate: [535, 7.7, 59, 30], crisps: [536, 7, 53, 34], noodles: [380, 12, 75, 2], water: [0, 0, 0, 0]
};
const MACRO_TYPE = { Fruit: [50, 0.7, 12, 0.2], Veg: [35, 2, 6, 0.3], Salad: [15, 1, 3, 0.2], 'Leafy greens': [25, 3, 3, 0.4], Herbs: [40, 3, 7, 0.6], Spice: [80, 2, 18, 0.8],
  Meat: [200, 22, 0, 12], Fish: [150, 22, 0, 6], Seafood: [100, 20, 1, 1.5], Dairy: [150, 8, 5, 10], Eggs: [143, 13, 1, 10], Snack: [500, 6, 60, 25], Bakery: [300, 8, 50, 6],
  Drink: [40, 0.5, 9, 0], Frozen: [200, 6, 25, 9], Grain: [350, 10, 70, 2], Breakfast: [380, 9, 70, 6], Spread: [260, 1, 60, 0.5], Sauce: [110, 1, 25, 0.2],
  'Cooking oil': [884, 0, 0, 100], Baking: [380, 5, 80, 1], 'Plant protein': [120, 13, 2, 7], 'Tinned food': [80, 4, 13, 0.5] };
const mKey = (fam, item) => fam + '/' + item;
const r1 = n => Math.round(n * 10) / 10;
const M0 = () => ({ kcal: 0, p: 0, c: 0, f: 0 });
const mAdd = (a, b) => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f });
const mScale = (m, k) => ({ kcal: m.kcal * k, p: m.p * k, c: m.c * k, f: m.f * k });
const mRound = m => ({ kcal: Math.round(m.kcal), p: r1(m.p), c: r1(m.c), f: r1(m.f) });
const fmtMacro = m => Math.round(m.kcal) + ' kcal · P ' + Math.round(m.p) + ' g · C ' + Math.round(m.c) + ' g · F ' + Math.round(m.f) + ' g';
/* A food's assumed macros from the database: its portion (in the item's own measure) and what that portion holds */
const roughMacro = (fam, item) => {
  const F = famOf(fam), it = itemOf(fam, item);
  if (!F || !it) return { amt: 100, kcal: 0, p: 0, c: 0, f: 0 };
  if (F.macro) return { amt: 1, ...F.macro };
  const per = MACRO_100[mKey(fam, item)] || MACRO_100[fam] || MACRO_TYPE[F.type] || [100, 3, 15, 3];
  const amt = it.u === 'unit' ? 1 : 100, g = amt * it.gpu;
  return { amt, ...mRound({ kcal: per[0] * g / 100, p: per[1] * g / 100, c: per[2] * g / 100, f: per[3] * g / 100 }) };
};
/* How an amount reads: meal prep in portions, everything else as usual */
const amtText = (fam, item, amt) => (famOf(fam) || {}).prep ? halves(amt) + (amt <= 1 ? ' portion' : ' portions') : fmtAmt(itemOf(fam, item), amt);
const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const noonAgo = ago => { const d = new Date(Date.now() - ago * DAY); d.setHours(12, 0, 0, 0); return d.getTime(); };
/* Meal prep: each cooked recipe kept for later is its own one-item family (icon: the happy tub). One batch is one tub, one portion.
   It keeps 3 days in the fridge and a month in the freezer. Its macros per portion come from the recipe */
const PREP_DAYS = { fridge: 3, freezer: 30 };
const prepFam = (name, macro, g) => {
  const key = 'prep:' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  FAM[key] = { name, icon: 'tub', type: 'Meal prep', prep: true, macro: mRound(macro), items: { portion: IT('portion', 'unit', Math.max(50, Math.round(g)), 1, PREP_DAYS.fridge, 'f3') } };
  return key;
};
/* Seed: two tubs of stir-fry in the freezer */
const SEED_PREP = prepFam('Chicken stir-fry', { kcal: 580, p: 56, c: 73, f: 7 }, 400);
SEED.push([SEED_PREP, 'portion', 'freezer', 1, 24], [SEED_PREP, 'portion', 'freezer', 1, 24]);
const GOALS = { kcal: 2000, p: 130, c: 230, f: 70 };
/* Seed log: the last six days, and breakfast today. [icon, name, amount, kcal, protein, carbs, fat] */
const seedLog = () => {
  const M = {
    B1: ['cereal', 'Cereal and milk', '1 bowl', 330, 13, 60, 5], B2: ['eggs', 'Eggs on toast', '2 eggs', 420, 24, 32, 20], B3: ['yoghurt', 'Yoghurt and banana', '1 bowl', 250, 12, 40, 5],
    L1: ['bread', 'Chicken sandwich', '1 sandwich', 480, 35, 48, 14], L2: ['pasta', 'Pasta salad', '1 bowl', 520, 18, 80, 14], L3: ['tomato', 'Tomato soup and bread', '1 bowl', 380, 10, 62, 9],
    D1: ['tub', 'Chicken stir-fry', '1 portion', 580, 56, 73, 7], D2: ['steak', 'Steak and chips', '1 portion', 780, 52, 60, 36], D3: ['fish', 'Fish with crispy potatoes', '1 portion', 540, 38, 52, 18],
    S1: ['apple', 'Apple', '1 apple', 95, 0.5, 25, 0.3], S2: ['biscuits', 'Biscuits', '3 biscuits', 210, 3, 28, 10], S3: ['banana', 'Banana', '1 banana', 105, 1.3, 27, 0.4]
  };
  const days = [['B1'], ['B1', 'L1', 'D2', 'S2'], ['B2', 'L2', 'D1', 'S1'], ['B3', 'L3', 'D3', 'S3', 'S2'], ['B1', 'L1', 'D1', 'S2'], ['B2', 'L2', 'D2'], ['B1', 'L3', 'D3', 'S1']];
  const hours = { B: 8, L: 13, D: 19, S: 16 }, out = [];
  days.forEach((list, ago) => list.forEach((k, j) => {
    const [icon, name, amt, kcal, pr, c, f] = M[k], t = new Date(Date.now() - ago * DAY); t.setHours(hours[k[0]], 10 + j, 0, 0);
    out.push({ id: 'm' + ago + '-' + j, day: dayKey(t.getTime()), at: t.getTime(), icon, name, amt, kcal, p: pr, c, f, hist: null, n: 1, per: { kcal, p: pr, c, f },
      ...(/^1 [a-z]+$/.test(amt) ? { unit: amt.slice(2) } : { base: amt }) });
  }));
  return out;
};
/* What a mock label scan on the Macros screen can find: packaged food, per portion */
const LABEL_FOODS = [
  { icon: 'chocolate', name: 'Protein bar', unit: 'bar', kcal: 210, p: 20, c: 22, f: 7 }, { icon: 'yoghurt', name: 'Granola pot', unit: 'pot', kcal: 290, p: 9, c: 38, f: 11 },
  { icon: 'bread', name: 'Meal deal sandwich', unit: 'pack', kcal: 410, p: 24, c: 44, f: 15 }, { icon: 'crisps', name: 'Crisps', unit: 'bag', kcal: 130, p: 1.6, c: 13, f: 8 }
];
/* A food's name in the log and messages: "Banana", "Chicken (breast)", or the recipe for meal prep */
const foodName = (fam, item) => { const F = famOf(fam); if (!F) return cap(String(fam)); return !F.prep && multi(fam) ? F.name + ' (' + itemOf(fam, item).label + ')' : F.name; };
/* Plural of a unit word: bowl -> bowls, sandwich -> sandwiches */
const plural = (w, n) => n > 1 ? w + (/(s|x|ch|sh)$/.test(w) ? 'es' : 's') : w;
/* How a meal log entry's amount reads at n portions: a kitchen food by its own amount, a scanned, typed or cooked food by its unit,
   anything older as "1½ × 2 eggs" */
const logAmt = (e, n) => e.fam && e.pAmt ? amtText(e.fam, e.item, e.pAmt * n) : e.unit ? halves(n) + ' ' + plural(e.unit, n) : n === 1 ? e.base : halves(n) + ' \u00d7 ' + e.base;
const addedText = (name, ago) => 'Added ' + name.toLowerCase() + (ago === 0 ? ' to your calories for today' : ago === 1 ? ' to yesterday\u2019s calories' : ' to that day\u2019s calories');
/* Everything faked in this prototype, for Settings > What's mocked. Each one also has a MOCK: comment where it is faked */
/* Cooking timers: a step's waiting time from its text ("simmer for 10 minutes"), in seconds, or null */
const stepSecs = text => { const m = /(\d+)\s*(minutes?|mins?|seconds?|secs?|hours?)/i.exec(text || ''); if (!m) return null; const n = +m[1], u = m[2].toLowerCase(); return u[0] === 'h' ? n * 3600 : u[0] === 's' ? n : n * 60; };
const mmss = n => Math.floor(n / 60) + ':' + String(Math.max(0, n) % 60).padStart(2, '0');
/* Adding and editing food by hand. Opened food keeps this many days at most (by type); anything not listed keeps 5 */
const OPEN_DAYS = { Dairy: 5, Meat: 2, Fish: 1, Seafood: 1, 'Tinned food': 3, Sauce: 30, Spread: 30, Drink: 5, Bakery: 4, Salad: 2, 'Leafy greens': 2, 'Meal prep': 1, 'Plant protein': 3 };
const spotLabel = (spot, labels) => locOf(spot) === 'fridge' ? (FRIDGE_SPOT[spot] || 'Fridge') : spot === 'counter' ? 'Fruit bowl' : OPEN_SHELVES.includes(spot) ? 'Open shelf' : (labels && labels[spot] ? 'Cupboard, ' + labels[spot] : 'Cupboard');
const shortDay = days => days < 0 ? 'Expired' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : new Date(Date.now() + days * DAY).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const MOCKS = [
  { name: 'Receipt scanning', where: 'Scan receipt; Receipt summary (amber lines, proposed use-by dates, greyed non-food)', real: 'Camera capture, OCR of the receipt with a confidence for each line, matching each line to a food, use-by dates from the product type and shop data, prices and totals.' },
  { name: 'Video import', where: 'Saved > Upload from TikTok / Instagram, then Check recipe', real: 'Fetch the video, transcribe the audio and captions, pull out ingredients with amounts and the steps.' },
  { name: 'Shared from TikTok', where: 'Home (From TikTok)', real: 'A share extension (iOS) or intent filter (Android), so sharing a video to PanPan opens it with the link.' },
  { name: 'Nutrition label scanning', where: 'Food macros (Scan label), My Macros (Scan a food label)', real: 'OCR of the nutrition panel: calories, protein, carbs and fat per portion.' },
  { name: 'Food database values', where: 'My Macros search (the ~ numbers), food macros, the ~ calories on the list and receipt, food cards', real: 'A nutrition database lookup by name or barcode (for example UK CoFID or Open Food Facts).' },
  { name: 'Timer alerts with the app closed', where: 'Cook with phone, Cook with AR (the timer on a step)', real: 'Schedule a local notification when a timer starts, so it alerts with the app closed or the phone locked.' },
  { name: 'Phone notifications', where: 'Settings > Use-soon alerts > Preview', real: 'Push notifications (APNs or FCM) scheduled from each food\u2019s use-by date and the alert period.' },
  { name: 'Smartwatch', where: 'Settings > Use-soon alerts > Pair smartwatch', real: 'A companion watch app (watchOS or Wear OS) that shows the alert with Keep and Bin actions.' },
  { name: 'Make something up', where: 'Recipe ideas > Make something up (Generated recipes)', real: 'A recipe generator (for example a language model) given your picks, what you have, your cookware and diet, with checks that the method and amounts are safe.' },
  { name: 'Cook with AR', where: 'Cook with AR: the counter picture, finding the counter, tracking lost (the Lose tracking test button), measuring with Pour, the approximate reading, and Send to headset', real: 'The camera feed with ARKit or ARCore surface finding and anchors, tracking state from the AR session, a connected kitchen scale or depth sensing for amounts, and a link to an AR headset.' }
];
/* State for the class diagram features (mock labels, timers, alerts, drafts, filters, editing, meal log, AR) */
/* Cook with AR (MOCK): surface finding, measuring, headset and where the panel sits */
const AR0 = () => ({ phase: 'finding', seq: 0, ms: null, got: {}, hs: null, hsSeq: 0, sheet: false, pos: 'centre', far: false });
const EXTRA_STATE = () => ({ rFix: null, fe: null, rFilter: null, draft: null, mockOn: true, timers: {}, notify: true, alertDays: 2, kept: {}, watch: null, banner: null, mNew: null, mOpen: null, ar: AR0() });
const MACRO_STATE = () => ({ msg: null, macroOn: true, goals: { ...GOALS }, macros: {}, mlog: seedLog(), mDay: 0, mEdit: null, mPick: false, mScan: null, scanMode: null, scanN: 0, ate: 1, prepWhere: 'fridge', mealSaved: null });

class Component extends DCLogic {
  static _r = (window.React = window.React || React);
  state = {
    stack: this.initStack(this.props.startScreen),
    stock: seedStock(), runOut: ['honey','lemon'],
    sel: null, fridgeSel: {}, fridgePick: null, shopSel: { honey: true, lemon: true }, extras: [], input: '',
    checked: {}, cookSel: {}, picks: [], drag: null, binHot: false, binNear: false, binBump: false, plateHot: false, plateBump: false, hintSeen: false, flash: false,
    serves: null, prep: {}, step: 0, cookDone: false, saved: ['Chicken tomato pasta', 'Banana pancakes'], imported: [], importLink: '', importErr: '', importing: null, scanFor: null,
    kSel: {}, custom: false, movePick: null, labels: { ...SHELF_LABELS }, cupOpen: { shelf1: true, shelf2: true, shelf3: false }, fridgeOpening: false, fridgeHover: false,
    receipts: seedReceipts().map(r => ({ ...r, confirmed: true })), receiptId: null, receiptPhoto: false, rInput: '', listQty: {}, history: [], toast: null, histOpen: false, list: null, clearAsk: false, recipe: null, cookedAt: null, motionOff: false, cardsOff: false, undoPopOff: false, resetAsk: false,
    cookware: { oven: true, hob: true, microwave: true, kettle: true, toaster: true, 'frying pan': true, saucepan: true, 'baking tray': true }, customCook: [], cookInput: '',
    ...MACRO_STATE(), ...EXTRA_STATE()
  };
  initStack(s) { return !s || s === 'home' ? ['home'] : ['home', s]; }
  scrRef = el => { this.scr = el; };
  binRef = el => { this.bin = el; };
  plateRef = el => { this.plate = el; };
  fbinRef = el => { this.fbin = el; };
  fplateRef = el => { this.fplate = el; };
  cbinRef = el => { this.cbin = el; };
  cplateRef = el => { this.cplate = el; };
  /* In the fridge, the bin and plate under the fridge count; in the kitchen, the kitchen ones */
  inFridge() { const st = this.state.stack; return st[st.length - 1] === 'fridge'; }
  inCup() { const st = this.state.stack; return st[st.length - 1] === 'cupboard'; }
  binEl() { return this.inFridge() ? this.fbin : this.inCup() ? this.cbin : this.bin; }
  plateEl() { return this.inFridge() ? this.fplate : this.inCup() ? this.cplate : this.plate; }
  componentDidMount() {
    /* On a real phone the app fills the screen: track the screen size, including turning the phone */
    this.rs = () => this.setState({ vw: window.innerWidth, vh: window.innerHeight });
    window.addEventListener('resize', this.rs);
    this.rs();
    this.mv = e => this.onMove(e); this.up = e => this.onUp(e);
    window.addEventListener('pointermove', this.mv);
    window.addEventListener('pointerup', this.up);
    window.addEventListener('pointercancel', this.up);
  }
  componentWillUnmount() {
    clearTimeout(this.trTimer); clearTimeout(this.holdT); clearTimeout(this.msgT); clearTimeout(this.bannerT); clearInterval(this.tickT);
    window.removeEventListener('resize', this.rs);
    window.removeEventListener('pointermove', this.mv);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.up);
  }
  componentDidUpdate(pp) {
    if (pp.startScreen !== this.props.startScreen) this.setState({ stack: this.initStack(this.props.startScreen) });
  }
  reduced() {
    return this.props.reducedMotion || (this.state && this.state.motionOff) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  go(s) { this.setState(st => ({ stack: [...st.stack, s], sel: null })); }
  trFor(s, screen) {
    const len = s.stack.length;
    if (this.lastScreen === undefined) { this.lastScreen = screen; this.lastLen = len; return null; }
    if (screen !== this.lastScreen) {
      const from = this.lastScreen, fwd = len >= this.lastLen;
      this.lastScreen = screen; this.lastLen = len;
      const fridgePair = (from === 'kitchen' && (screen === 'fridge' || screen === 'cupboard')) || ((from === 'fridge' || from === 'cupboard') && screen === 'kitchen');
      clearTimeout(this.trTimer);
      if (this.reduced() || fridgePair) { this.tr = null; return null; }
      const id = (this.trId = (this.trId || 0) + 1);
      this.tr = { id, from, dir: fwd ? 1 : -1, door: fwd ? from : screen };
      this.trTimer = setTimeout(() => { if (this.tr && this.tr.id === id) { this.tr = null; this.setState({ trDone: id }); } }, MS.move + 40);
    } else this.lastLen = len;
    return this.tr;
  }
  home = () => this.setState({ stack: ['home'], sel: null, custom: false, movePick: null, mPick: false, scanMode: null });
  back = () => this.setState(st => { const cur = st.stack[st.stack.length - 1];
    return { stack: st.stack.length > 1 ? st.stack.slice(0, -1) : st.stack, sel: null, custom: false, movePick: null, scanFor: null, scanMode: null,
      mPick: cur === 'fridge' || cur === 'cupboard' ? false : st.mPick }; });
  /* A recipe by name: one of the built-in ideas, or one imported from a video */
  recipeOf(s, name) {
    const imp = (s.imported || []).find(r => r.name === name);
    if (imp) return { d: imp, info: imp.info };
    const d = RECIPE_DATA.find(r => r.name === name) || RECIPE_DATA[0];
    return { d, info: RECIPE_INFO[d.name] || { time: '20 min', serves: 2, kit: [], steps: [] } };
  }
  hasRecipe(s, name) { return RECIPE_DATA.some(r => r.name === name) || (s.imported || []).some(r => r.name === name); }
  openRecipe(name) { this.setState({ recipe: name, cookedAt: null, serves: null, prep: {}, step: 0, cookDone: false }); this.go('recipe'); }
  toggleSave(name) { this.setState(s => ({ saved: s.saved.includes(name) ? s.saved.filter(n => n !== name) : [name, ...s.saved] })); }
  /* MOCK: picks one of VIDEO_RECIPES from the link and fakes the "watching" with timers. Real: fetch the video, transcribe the audio and captions,
     pull out the ingredients with amounts and the steps in order.
     Upload from TikTok / Instagram: check the link, "watch" the video in three steps, then save the recipe it found and open it */
  importVideo = () => {
    const s = this.state, link = s.importLink.trim();
    if (s.importing) return;
    if (!link) { this.setState({ importErr: 'Paste a link first' }); return; }
    if (!/tiktok\.com|instagram\.com|instagr\.am/i.test(link)) { this.setState({ importErr: 'That isn\u2019t a TikTok or Instagram link' }); return; }
    const source = /insta/i.test(link) ? 'Instagram' : 'TikTok';
    let h = 0; for (const ch of link) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const fresh = VIDEO_RECIPES.filter(v => !s.imported.some(r => r.base === v.name)), pool = fresh.length ? fresh : VIDEO_RECIPES, pick = pool[h % pool.length];
    const wait = this.reduced() ? 0 : MS.mock;
    const tick = step => {
      if (!this.state.importing) return;
      if (step < 3) { this.setState({ importing: { step, source } }); setTimeout(() => tick(step + 1), wait); return; }
      /* MOCK: links with "private" or "broken" in them fail, to show what happens when a video can't be read */
      if (/private|broken/i.test(link)) { this.setState({ importing: null, importErr: 'We couldn\u2019t read that video' }); return; }
      this.setState(st => ({ importing: null, importLink: '', stack: [...st.stack, 'draft'],
        draft: { name: pick.name, base: pick.name, src: source, link, ing: pick.ing.map(([fam, item, g]) => ({ fam, item, g })), steps: [...pick.info.steps],
          time: pick.info.time, serves: pick.info.serves, kit: pick.info.kit, q: '' } }));
    };
    this.setState({ importing: { step: 0, source }, importErr: '' });
    setTimeout(() => tick(1), wait);
  };
  /* MOCK: pretends a TikTok link arrived from the phone's share sheet. Real: a share extension (iOS) or intent filter (Android) that opens PanPan with the link */
  shareSim = () => this.setState({ importLink: 'https://www.tiktok.com/@pantrychef/video/7311', importErr: '', importing: null, stack: ['home', 'saved'] }, () => this.importVideo());
  /* ---------- Check recipe: the draft from a video (or typed in) before it's saved ---------- */
  setDraft = fn => this.setState(s => s.draft ? { draft: { ...s.draft, ...fn(s.draft) } } : null);
  typeItIn = () => this.setState(s => ({ importErr: '', importing: null, stack: [...s.stack, 'draft'],
    draft: { name: '', src: null, link: '', ing: [], steps: [''], manual: true, q: '' } }));
  /* Save needs at least one ingredient and one step. An ingredient with no amount gets one portion (1 unit, or 100 g) */
  saveDraft = () => this.setState(s => {
    const D = s.draft; if (!D) return null;
    const ing = D.ing.filter(x => famOf(x.fam)).map(x => { const it = itemOf(x.fam, x.item); return { fam: x.fam, item: x.item, g: x.g == null ? (it.u === 'unit' ? it.gpu : 100) : x.g }; });
    const steps = D.steps.map(t => t.trim()).filter(Boolean);
    if (!ing.length || !steps.length) return null;
    const first = D.name.trim() || 'My recipe'; let name = first, k = 2; while (this.hasRecipe(s, name)) name = first + ' ' + (k++);
    const r = { name, base: D.base || first, src: D.manual ? null : D.src, link: D.link, ing, info: { time: D.time || '20 min', serves: D.serves || 2, kit: D.kit || [], steps } };
    return { imported: [r, ...s.imported], saved: [name, ...s.saved.filter(n => n !== name)], draft: null,
      recipe: name, cookedAt: null, serves: null, prep: {}, step: 0, cookDone: false, stack: [...s.stack.slice(0, -1), 'recipe'] };
  });
  /* Just bought: what the recipe is missing goes straight into the kitchen, in shop-sized packs */
  boughtNow(lacks) {
    this.setState(s => {
      const stock = [...s.stock], added = new Set();
      lacks.forEach(l => { const it = itemOf(l.fam, l.item); stock.push({ id: newId(), fam: l.fam, item: l.item, spot: it.spot, amt: l.amt, days: it.days }); added.add(l.fam); });
      return { stock, runOut: s.runOut.filter(f => !added.has(f)) };
    });
  }
  /* Scan receipt from a recipe: the receipt that comes back holds what the recipe is missing */
  scanMissing(lacks) { this.setState({ scanFor: lacks }); this.go('scan'); }
  scale() { const r = this.scr.getBoundingClientRect(); return { r, k: r.width / this.scr.offsetWidth || 1 }; }
  rel(e) { const { r, k } = this.scale(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; }
  overBin(e) {
    const el = this.binEl(); if (!el) return false;
    const b = el.getBoundingClientRect(), p = 18;
    return e.clientX > b.left - p && e.clientX < b.right + p && e.clientY > b.top - p && e.clientY < b.bottom + p;
  }
  overPlate(e) {
    const el = this.plateEl(); if (!el) return false;
    const b = el.getBoundingClientRect(), p = 18;
    return e.clientX > b.left - p && e.clientX < b.right + p && e.clientY > b.top - p && e.clientY < b.bottom + p;
  }
  nearBin(e) {
    const el = this.binEl(); if (!el) return false;
    const b = el.getBoundingClientRect(), { k } = this.scale();
    return Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)) < 120 * k;
  }
  moveTo(spot, e) {
    if (e && e.target.closest && e.target.closest('.pp-tile')) return;
    const s = this.state, mp = s.movePick;
    if (!s.custom || !mp) return;
    const [fam, from] = mp.split('@');
    if (from === spot) { this.setState({ movePick: null }); return; }
    const here = new Set(s.stock.filter(b => b.spot === spot && b.fam !== fam).map(b => b.fam));
    if (here.size >= CAPS[spot]) return;
    this.setState({ stock: s.stock.map(b => b.fam === fam && b.spot === from ? { ...b, spot } : b), movePick: null });
  }
  /* Use up food: takes grams from the given batches and logs it in the history, so it can be undone */
  spend(s, fam, ids, g, how) {
    const r = takeG(s.stock, ids, g); if (!r.before.length) return null;
    const left = r.stock.some(b => b.fam === fam), ranOut = !left && !s.runOut.includes(fam) && !(famOf(fam) || {}).prep;
    const h = { id: (this.histId = (this.histId || 0) + 1), fam, name: iconOf(fam), label: famName(fam), how, at: Date.now(), before: r.before, ranOut, shopBefore: !!s.shopSel[fam], undone: false };
    return { stock: r.stock, history: [h, ...s.history].slice(0, 20), runOut: ranOut ? [...s.runOut, fam] : s.runOut,
      shopSel: ranOut ? { ...s.shopSel, [fam]: true } : s.shopSel, kSel: left ? s.kSel : { ...s.kSel, [fam]: false } };
  }
  /* Undo puts the batches back exactly as they were */
  undo = id => this.setState(s => {
    const h = s.history.find(x => x.id === id); if (!h || h.undone) return null;
    const stock = h.added ? s.stock.filter(x => x.id !== h.added) : [...s.stock];
    h.before.forEach(({ idx, ...b }) => { const k = stock.findIndex(x => x.id === b.id); if (k >= 0) stock[k] = b; else stock.splice(Math.min(idx, stock.length), 0, b); });
    let runOut = s.runOut, shopSel = s.shopSel;
    if (h.ranOut) { const k = runOut.lastIndexOf(h.fam); if (k >= 0) runOut = [...runOut.slice(0, k), ...runOut.slice(k + 1)]; shopSel = { ...shopSel, [h.fam]: h.shopBefore }; }
    return { stock, runOut, shopSel, history: s.history.map(x => x.id === id ? { ...x, undone: true } : x), toast: s.toast && s.toast.id === id ? null : s.toast,
      mlog: s.mlog.filter(e => e.hist !== id) };
  });
  /* My Inventory: tick the cookware you own, or add your own */
  toggleCook = name => this.setState(s => ({ cookware: { ...s.cookware, [name]: !s.cookware[name] } }));
  addCook = () => this.setState(s => {
    const v = s.cookInput.trim().replace(/\s+/g, ' '); if (!v) return null;
    const low = v.toLowerCase(), groups = (window.PanPan && window.PanPan.EMOJI_GROUPS) || {};
    if (groups.Cookware && groups.Cookware[low]) return { cookware: { ...s.cookware, [low]: true }, cookInput: '' };
    if (s.customCook.some(x => x.toLowerCase() === low)) return { cookInput: '' };
    return { customCook: [...s.customCook, v], cookInput: '' };
  });
  /* Settings: Reset demo puts everything back to how the prototype starts */
  resetDemo = () => this.setState({
    stock: seedStock(), runOut: ['honey', 'lemon'], receipts: seedReceipts().map(r => ({ ...r, confirmed: true })), receiptId: null, receiptPhoto: false,
    shopSel: { honey: true, lemon: true }, extras: [], input: '', rInput: '', list: null, clearAsk: false, checked: {}, listQty: {},
    vw: typeof window !== 'undefined' ? window.innerWidth : 0, vh: typeof window !== 'undefined' ? window.innerHeight : 0,
    history: [], toast: null, histOpen: false, info: null, kSel: {}, cookSel: {}, picks: [], sel: null, fridgePick: null, custom: false, movePick: null,
    labels: { ...SHELF_LABELS },
    cookware: { oven: true, hob: true, microwave: true, kettle: true, toaster: true, 'frying pan': true, saucepan: true, 'baking tray': true }, customCook: [], cookInput: '',
    serves: null, prep: {}, step: 0, cookDone: false, saved: ['Chicken tomato pasta', 'Banana pancakes'], imported: [], importLink: '', importErr: '', importing: null, scanFor: null,
    ...MACRO_STATE(), ...EXTRA_STATE(),
    resetAsk: false, stack: ['home']
  });
  /* Recipe page: put what's missing on the shopping list, or use one of each ingredient you have */
  /* Shopping Day's picks as list rows (used when a list is made) */
  draftRows(s) {
    return [...Object.keys(s.shopSel).filter(n => s.shopSel[n]).map(n => ({ key: n, name: n, item: null, emoji: iconOf(n), label: famName(n), qty: 1 })),
      ...s.extras.map((x, i) => isKey(x) ? { key: 'x' + i + '-' + x, name: keyFam(x), item: keyItem(x), emoji: keyIcon(x), label: keyLabel(x), qty: 1 }
        : { key: 'x' + i + '-' + x, name: null, item: null, emoji: 'list', label: cap(x), qty: 1 })];
  }
  /* Add missing (recipe page): the exact items and how many packs. Goes onto the active list, or starts one
     (with anything already picked on Shopping Day, so those aren't left behind) */
  addMissingToList = lacks => this.setState(s => {
    if (!lacks.length) return null;
    const rowOf = l => { const it = itemOf(l.fam, l.item), many = multi(l.fam);
      return { key: 'r-' + l.fam + (many ? '/' + l.item : ''), name: l.fam, item: l.item, emoji: iconOf(l.fam), label: many ? cap(it.label) : famName(l.fam), qty: Math.max(1, Math.round(l.amt / it.pack)) }; };
    if (s.list) {
      const have = new Set(s.list.rows.map(r => r.name)), add = lacks.filter(l => !have.has(l.fam)).map(rowOf);
      return add.length ? { list: { ...s.list, rows: [...s.list.rows, ...add] } } : null;
    }
    const draft = this.draftRows(s), have = new Set(draft.map(r => r.name));
    return { list: { at: Date.now(), rows: [...draft, ...lacks.filter(l => !have.has(l.fam)).map(rowOf)], checked: {} }, shopSel: {}, extras: [], input: '', clearAsk: false };
  });
  /* Cooked it: each ingredient's grams come out of the kitchen: the recipe's item (or its stand-in from the family), soonest to expire first */
  cookRecipe = (name, k = 1) => this.setState(s => {
    if (!this.hasRecipe(s, name)) return null;
    const rec = this.recipeOf(s, name).d;
    let st = s; const changes = {};
    rec.ing.forEach(x => {
      const ids = poolFor(st.stock, x).map(b => b.id);
      if (!ids.length) return;
      const ch = this.spend(st, x.fam, ids, x.g * k, 'plate'); if (!ch) return;
      st = { ...st, ...ch }; Object.assign(changes, ch);
    });
    return { ...changes, cookedAt: name };
  });
  openHist = () => this.setState({ histOpen: true, toast: null, info: null });
  closeHist = () => this.setState({ histOpen: false });
  /* Edit (in the cupboard): move food between shelves and the fruit bowl, and rename shelves. Picks for cooking are kept */
  toggleCustom = () => this.setState(s => ({ custom: !s.custom, movePick: null, mPick: false }));
  /* Macros edit mode (fridge and cupboard): a tap opens the food's macros instead of picking it */
  toggleMPick = () => this.setState(s => ({ mPick: !s.mPick, custom: false, movePick: null, info: null }));
  craft = () => this.setState(s => ({ cookSel: { ...s.kSel }, kSel: {} }), this.cook);
  openFridge = () => {
    if (this.state.fridgeOpening) return;
    this.setState({ fridgeOpening: true, fridgePick: null });
    setTimeout(() => { this.go('fridge'); this.setState({ fridgeOpening: false, fridgeHover: false }); }, this.reduced() ? 0 : MS.move);
  };
  fridgeIn = () => this.setState({ fridgeHover: true });
  fridgeOut = () => this.setState({ fridgeHover: false });
  /* Tap the wall unit in the kitchen to open the cupboard, like the fridge */
  openCup = () => {
    if (this.state.cupOpening) return;
    if (this.reduced()) { this.go('cupboard'); return; }
    this.setState({ cupOpening: true });
    setTimeout(() => { this.go('cupboard'); this.setState({ cupOpening: false, cupHover: false }); }, MS.move);
  };
  cupIn = () => this.setState({ cupHover: true });
  cupOut = () => this.setState({ cupHover: false });
  onDown(e, id, src) { this.press = { id, src, el: e.currentTarget, sx: e.clientX, sy: e.clientY, moved: false, pt: e.pointerType }; this.holdStart(e, id); }
  /* Food profile: hover with a mouse, or press and hold with a finger */
  /* The card sits beside the food (right if it fits, else left) so the food stays visible. It only shows while hovered or held; a tap just selects */
  showInfoEl(el, name) {
    if (!el || !this.scr || this.state.cardsOff) return;
    const b = el.getBoundingClientRect(), { r, k } = this.scale(), W = this.scr.offsetWidth, Hh = this.scr.offsetHeight, CW = 156, gap = 8;
    const left = (b.left - r.left) / k, right = (b.right - r.left) / k, cy = ((b.top + b.bottom) / 2 - r.top) / k;
    const x = right + gap + CW <= W - 6 ? right + gap : Math.max(6, left - gap - CW);
    const screen = this.state.stack[this.state.stack.length - 1];
    this.setState({ info: { name, x: Math.round(x), y: Math.round(Math.max(64, Math.min(Hh - 64, cy))), screen } });
  }
  hideInfo(name) { const i = this.state.info; if (i && (!name || i.name === name)) this.setState({ info: null }); }
  holdStart(e, name) {
    clearTimeout(this.holdT); this.hold = null;
    if (e.pointerType === 'mouse') return;
    const el = e.currentTarget;
    this.hold = { name, sx: e.clientX, sy: e.clientY, fired: false };
    /* A quarter of a second is enough to tell a hold from a tap */
    this.holdT = setTimeout(() => { if (this.hold && this.hold.name === name) { this.hold.fired = true; this.showInfoEl(el, name); } }, 250);
  }
  /* For tiles that select on click: hover or hold for the card; releasing a hold doesn't count as a tap */
  cardTile(name, onClick) {
    return { ...this.infoProps(name), onPointerDown: e => this.holdStart(e, name),
      onClick: e => { if (this.swallowAt && Date.now() - this.swallowAt < 500) return; onClick(e); } };
  }
  infoProps(name) {
    return {
      onPointerEnter: e => { if (e.pointerType === 'mouse') this.showInfoEl(e.currentTarget, name); },
      onPointerLeave: e => { if (e.pointerType === 'mouse') this.hideInfo(name); },
      onFocus: e => { const t = e.currentTarget; if (t.matches && t.matches(':focus-visible')) this.showInfoEl(t, name); },
      onBlur: () => this.hideInfo(name),
      onContextMenu: e => e.preventDefault()
    };
  }
  onMove(e) {
    /* A finger wobbles: allow 14px of drift before a hold is treated as a drag */
    if (this.hold && !this.hold.fired && Math.hypot(e.clientX - this.hold.sx, e.clientY - this.hold.sy) > 14) { clearTimeout(this.holdT); this.hold = null; }
    const p = this.press; if (!p) return;
    if (!p.moved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < (p.pt === 'mouse' ? 6 : 14)) return;
    p.moved = true;
    const pos = this.rel(e);
    this.setState({ drag: { id: p.id, x: pos.x, y: pos.y, dropping: false }, binHot: this.overBin(e), binNear: this.nearBin(e), plateHot: !this.overBin(e) && this.overPlate(e), sel: null, info: null });
  }
  onUp(e) {
    const held = !!(this.hold && this.hold.fired); clearTimeout(this.holdT); this.hold = null;
    if (held && !(this.press && this.press.moved)) { this.press = null; this.swallowAt = Date.now(); this.hideInfo(); return; }
    const p = this.press; this.press = null; if (!p) return;
    if (!p.moved) {
      if (p.src === 'fridge') return;
      if (this.state.custom) { const t = tilesOf(this.state.stock).find(x => x.id === p.id); if (t) this.openFood(t.batches[0].id); return; }
      else this.toggle('kSel', p.id.split('@')[0]);
      return;
    }
    /* Two places use food up: the bin (thrown away) and the plate (eaten) */
    const tgt = this.overBin(e) ? 'bin' : this.overPlate(e) ? 'plate' : null;
    if (!tgt) { this.setState({ drag: null, binHot: false, binNear: false, plateHot: false }); return; }
    const b = (tgt === 'bin' ? this.binEl() : this.plateEl()).getBoundingClientRect(), { r, k } = this.scale();
    const x = (b.left + b.width / 2 - r.left) / k, y = (b.top + b.height * (tgt === 'bin' ? 0.6 : 0.4) - r.top) / k;
    this.setState(tgt === 'bin' ? { drag: { id: p.id, x, y, dropping: true }, binHot: true, binNear: true, plateHot: false } : { drag: { id: p.id, x, y, dropping: true }, plateHot: true, binHot: false, binNear: false });
    setTimeout(() => {
      this.setState(s => {
        const fx = { drag: null, binHot: false, binNear: false, plateHot: false, [tgt === 'bin' ? 'binBump' : 'plateBump']: true, hintSeen: true };
        const t = tilesOf(s.stock).find(x => x.id === p.id); if (!t) return fx;
        /* Bin: the most urgent batch of that family goes. Plate: one portion of it is eaten (the food's macros portion: 1 unit, or 100 g, unless changed).
           With macro tracking on, what was eaten goes on today's log, tied to the history so Undo takes it off again */
        const b = t.batches[0], it = itemOf(b.fam, b.item), por = this.macroOf(s, b.fam, b.item).amt || (it.u === 'unit' ? 1 : 100);
        const g = tgt === 'bin' ? toG(b) : it.u === 'unit' ? Math.min(por, b.amt) * it.gpu : Math.min(por, b.amt);
        const ch = this.spend(s, b.fam, [b.id], g, tgt) || {};
        const gone = !(ch.stock || s.stock).some(x => x.fam === t.fam && x.spot === t.spot);
        let mlog = s.mlog, msg = s.msg;
        if (tgt === 'plate' && s.macroOn && ch.history) {
          const h = ch.history[0], now = Date.now();
          const q = it.u === 'unit' ? g / it.gpu : g;
          const e = { id: 'm' + now, day: dayKey(now), at: now, icon: iconOf(b.fam), name: foodName(b.fam, b.item), fam: b.fam, item: b.item, pAmt: por, n: q / por,
            per: this.macroG(s, b.fam, b.item, it.u === 'unit' ? por * it.gpu : por), amt: amtText(b.fam, b.item, q), ...mRound(this.macroG(s, b.fam, b.item, g)), hist: h.id };
          mlog = [e, ...s.mlog];
          msg = { id: now, icon: e.icon, text: addedText(e.name, 0), sub: e.amt + ' · ' + e.kcal + ' kcal', hist: h.id, logId: e.id };
        }
        return { ...fx, ...ch, mlog, msg, movePick: gone && s.movePick === p.id ? null : s.movePick };
      }, this.armMsg);
      setTimeout(() => this.setState({ binBump: false, plateBump: false }), MS.release);
    }, this.reduced() ? 0 : MS.drop);
  }
  toggle(key, id) { this.setState(s => ({ [key]: { ...s[key], [id]: !s[key][id] } })); }
  /* The shopping list: made once from Shopping Day's picks, then it stays until the shop is confirmed or the list is deleted */
  makeList = () => this.setState(s => {
    if (s.list) return { stack: [...s.stack, 'list'] };
    const rows = this.draftRows(s);
    if (!rows.length) return null;
    return { list: { at: Date.now(), rows, checked: {} }, shopSel: {}, extras: [], input: '', clearAsk: false, stack: [...s.stack, 'list'], sel: null };
  });
  tickRow = key => this.setState(s => s.list ? { list: { ...s.list, checked: { ...s.list.checked, [key]: !s.list.checked[key] } } } : null);
  rowQty = (key, delta) => this.setState(s => s.list ? { list: { ...s.list, rows: s.list.rows.map(r => r.key === key ? { ...r, qty: Math.min(99, Math.max(1, r.qty + delta)) } : r) } } : null);
  setListQty(key, delta) { this.setState(s => ({ listQty: { ...s.listQty, [key]: Math.min(99, Math.max(1, (s.listQty[key] || 1) + delta)) } })); }
  /* Receipt amounts step by the item's pack (500 g of pasta) or by 1 unit */
  setReceiptQty(idx, delta) {
    this.setState(s => {
      const id = (s.receipts.find(r => r.id === s.receiptId) || s.receipts[0]).id;
      return { receipts: s.receipts.map(r => r.id !== id ? r : { ...r, lines: r.lines.map((l, j) => {
        if (j !== idx || !l.fam) return l;
        const it = itemOf(l.fam, l.item), step = it.u === 'unit' ? 1 : it.pack;
        return { ...l, amt: Math.max(step, Math.min(step * 50, l.amt + delta * step)) };
      }) }) };
    });
  }
  addFood(name) {
    const v = name.trim(); if (!v) return;
    this.setState(s => (s.extras.some(x => x.toLowerCase() === v.toLowerCase()) || s.shopSel[v]) ? { input: '' } : { extras: [...s.extras, v], input: '' });
  }
  addExtra() {
    const v = this.state.input.trim(); if (!v) return;
    this.addFood(suggestFoods(v, 1)[0] || v);
  }
  /* Receipt summary: add something the scan missed, with the same search as Shopping Day */
  addToReceipt(name) {
    const v = name.trim(); if (!v) return;
    this.setState(s => {
      const id = (s.receipts.find(r => r.id === s.receiptId) || s.receipts[0]).id;
      return { rInput: '', receipts: s.receipts.map(r => {
        if (r.id !== id) return r;
        if (isKey(v)) {
          const fam = keyFam(v), item = keyItem(v) || firstItem(fam), it = itemOf(fam, item);
          return r.lines.some(l => l.fam === fam && l.item === item) ? r : { ...r, lines: [...r.lines, { fam, item, amt: it.pack, text: lineText(fam, item) }] };
        }
        return r.lines.some(l => !l.fam && l.text.toLowerCase() === v.toLowerCase()) ? r : { ...r, lines: [...r.lines, { fam: null, item: null, amt: 1, text: v.toUpperCase() }] };
      }) };
    });
  }
  /* Receipt summary: change one line (its proposed use-by, or what food it is) */
  rLine = (idx, fn) => this.setState(s => { const id = (s.receipts.find(r => r.id === s.receiptId) || s.receipts[0]).id;
    return { receipts: s.receipts.map(r => r.id !== id ? r : { ...r, lines: r.lines.map((l, j) => j === idx ? { ...l, ...fn(l) } : l) }) }; });
  /* Fix an unsure line: the food picked from the search replaces the scan's guess */
  fixLine = k => { const idx = this.state.rFix; if (idx == null) return;
    const fam = keyFam(k), item = keyItem(k) || firstItem(fam), it = itemOf(fam, item);
    this.rLine(idx, l => ({ fam, item, conf: 1, text: lineText(fam, item), days: it.days, amt: l.fam === fam && l.item === item ? l.amt : it.pack }));
    this.setState({ rFix: null, rInput: '' }); };
  /* Confirm shop: every line with a family becomes a new batch in the kitchen (repeat buys stay separate) */
  confirmShop = () => this.setState(s => {
    const cur = s.receipts.find(r => r.id === s.receiptId) || s.receipts[0];
    if (!cur || cur.confirmed) return null;
    const stock = [...s.stock], added = new Set();
    cur.lines.forEach(l => {
      if (!l.fam || !famOf(l.fam)) return;
      const it = itemOf(l.fam, l.item);
      stock.push({ id: newId(), fam: l.fam, item: l.item, spot: it.spot, amt: l.amt, days: l.days != null ? l.days : it.days });
      added.add(l.fam);
    });
    return { stock, runOut: s.runOut.filter(n => !added.has(n)), list: cur.forRecipe ? s.list : null, clearAsk: false,
      receipts: s.receipts.map(r => r.id === cur.id ? { ...r, confirmed: true } : r) };
  });
  hidePhoto = () => {
    if (this.state.receiptPhoto !== true) return;
    if (this.reduced()) { this.setState({ receiptPhoto: false }); return; }
    this.setState({ receiptPhoto: 'closing' });
    setTimeout(() => this.setState({ receiptPhoto: false }), MS.pop);
  };
  cook = () => {
    const s = this.state, picked = Object.keys(s.cookSel).filter(k => s.cookSel[k]);
    const fv = famsOf(s.stock), have = new Set(fv.filter(f => f.usable).map(f => f.fam));
    const off = new Set(fv.filter(f => f.usable && f.uDays <= OFF).map(f => f.fam));
    const scored = RECIPES.map(([name, ing], i) => ({
      name, icons: ing.map(iconOf), i,
      score: ing.filter(x => picked.includes(x)).length * 10 + ing.filter(x => off.has(x)).length * 2 + ing.filter(x => have.has(x)).length
    })).sort((a, b) => b.score - a.score || a.i - b.i);
    this.setState({ picks: scored });
    this.go('recipes');
  };
  /* MOCK: a canned recipe built from your picks (or the food going off soonest). Real: a recipe generator (for example a language model)
     given your picks, what you have, your cookware and diet, with checks that the method and amounts are safe */
  makeUp = () => this.setState(s => {
    let picks = Object.keys(s.cookSel).filter(k => s.cookSel[k] && famOf(k) && !famOf(k).prep);
    if (!picks.length) picks = famsOf(s.stock).filter(f => f.usable && !famOf(f.fam).prep).sort((a, b) => a.uDays - b.uDays).slice(0, 2).map(f => f.fam);
    picks = picks.slice(0, 4);
    const names = picks.map(f => famName(f).toLowerCase());
    const title = cap(names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || 'pantry') + ' skillet';
    let name = title, k = 2; while (this.hasRecipe(s, name)) name = title + ' ' + (k++);
    const ing = picks.map(f => { const b = s.stock.find(x => x.fam === f && usable(x)), item = b ? b.item : firstItem(f), it = itemOf(f, item); return { fam: f, item, g: it.u === 'unit' ? it.gpu : 150 }; });
    const steps = ['Chop the ' + names.join(' and ') + ' into bite-size pieces.', 'Heat a little oil and fry the ' + (names[0] || 'food') + ' for 6 minutes.',
      ...(names.length > 1 ? ['Add the rest and cook for 5 minutes, stirring.'] : []), 'Season, taste and serve.'];
    const r = { name, base: title, src: 'Generated', gen: true, ing, info: { time: '20 min', serves: 2, kit: ['frying pan', 'hob'], steps } };
    return { imported: [r, ...s.imported], recipe: name, cookedAt: null, serves: null, prep: {}, step: 0, cookDone: false, stack: [...s.stack, 'recipe'] };
  });
  /* MOCK: the camera is a placeholder. A receipt scan builds its lines from the shopping list (or the recipe's missing food), and label scans go to readLabel.
     Real: camera capture, OCR of the receipt, matching each line to a food, prices and totals */
  shoot = () => {
    this.setState({ flash: true });
    setTimeout(() => {
      /* Label scans (mock OCR): a nutrition label fills in a food's macros, or a packaged food comes back to the Macros screen to log */
      if (this.state.scanMode === 'label' || this.state.scanMode === 'food') { this.setState(s => this.readLabel(s)); return; }
      this.setState(s => {
        const src = s.list ? s.list.rows.filter(r => r.name && famOf(r.name)).map(r => [r.name, r.item, r.qty])
          : [...Object.keys(s.shopSel).filter(n => s.shopSel[n] && famOf(n)).map(n => [n, null, 1]), ...s.extras.filter(isKey).map(x => [keyFam(x), keyItem(x), 1])];
        let lines = s.scanFor ? s.scanFor.map(l => ({ fam: l.fam, item: l.item, amt: l.amt, text: lineText(l.fam, l.item) }))
          : src.map(([fam, item, q]) => { const i = item || firstItem(fam); return { fam, item: i, amt: itemOf(fam, i).pack * q, text: lineText(fam, i) }; });
        if (!lines.length) lines = ['milk', 'bread', 'eggs'].map(f => ({ fam: f, item: f, amt: itemOf(f, f).pack, text: lineText(f, f) }));
        /* MOCK: OCR confidence and use-by dates are made up. Every third line comes back unsure (amber, with a garbled name and a best guess),
           each line proposes its food's usual keeping time, and a carrier bag shows non-food being left out.
           Real: a confidence score per OCR line, and use-by dates from the product type and the shop's data */
        lines = lines.map((l, i) => ({ ...l, days: itemOf(l.fam, l.item).days, conf: i % 3 === 1 ? 0.55 : 0.95,
          ...(i % 3 === 1 ? { guess: famName(l.fam).slice(0, 4).toLowerCase(), text: l.text.replace(/[AEIOU]/g, '').slice(0, 10) } : {}) }));
        lines.push({ fam: null, item: null, amt: 1, text: 'CARRIER BAG', nonFood: true });
        const id = 'r' + Date.now();
        const forRecipe = !!s.scanFor;
        return { flash: false, scanFor: null, receipts: [{ id, at: Date.now(), total: Math.round(lines.length * 235) / 100, lines, forRecipe }, ...s.receipts],
          receiptId: id, receiptPhoto: false, stack: forRecipe ? [...s.stack.slice(0, -1), 'receipt'] : [...s.stack.slice(0, -1), 'receipts', 'receipt'] };
      });
    }, this.reduced() ? 0 : MS.quick);
  };

  /* ---------- Macros ---------- */
  /* A food's macros per portion: the user's own numbers if set, otherwise the rough ones */
  macroOf(s, fam, item) { return (s.macros || {})[mKey(fam, item)] || roughMacro(fam, item); }
  /* The calories tag on list and receipt rows: "~165 kcal" while it's the database's guess, "165 kcal" once it's yours (typed or scanned) */
  macroTag(s, fam, item, label) {
    const own = !!(s.macros || {})[mKey(fam, item)], m = this.macroOf(s, fam, item);
    return { tag: (own ? '' : '~') + m.kcal + ' kcal', tagLabel: 'Macros for ' + label + ': ' + m.kcal + ' kcal a portion, ' + (own ? 'set by you' : 'assumed from the food database') + '. Edit or scan the label', open: () => this.openMacro(fam, item) };
  }
  /* What a number of grams of a food holds */
  macroG(s, fam, item, g) {
    const m = this.macroOf(s, fam, item), it = itemOf(fam, item), pg = (m.amt || 1) * (it ? it.gpu : 1) || 1;
    return mScale(m, g / pg);
  }
  /* A recipe's macros for one portion, from its own items and amounts */
  recipeMacro(s, rec, base) { return mScale(rec.ing.reduce((t, x) => mAdd(t, this.macroG(s, x.fam, x.item, x.g)), M0()), 1 / (base || 1)); }
  openMacro(fam, item) {
    const m = this.macroOf(this.state, fam, item);
    this.setState({ mEdit: { fam, item, amt: m.amt, kcal: m.kcal, p: m.p, c: m.c, f: m.f, label: false }, info: null });
    this.go('macroedit');
  }
  /* MOCK: a label scan makes up numbers close to the database's, or picks a canned packaged food (LABEL_FOODS). Real: OCR of the nutrition panel.
     A label scan comes back: on the Macros screen as a packaged food to log, in Food macros as the label's numbers */
  /* MOCK: Cook with AR. There is no camera: an illustrated counter stands in for it. Finding the counter is a timed animation, losing
     tracking is a test button, measuring fills a gauge on a timer, and the headset "connects" after a pause.
     Real: the camera feed with ARKit or ARCore plane finding and anchors, tracking state from the AR session, a connected kitchen
     scale (or depth sensing) for amounts, and a link to an AR headset (for example visionOS or Android XR) */
  arSet = f => this.setState(st => ({ ar: { ...(st.ar || AR0()), ...f(st.ar || AR0()) } }));
  arFind = () => {
    const seq = Date.now(); this.arSet(() => ({ phase: 'finding', seq }));
    setTimeout(() => this.setState(st => st.ar && st.ar.seq === seq && st.ar.phase === 'finding' ? { ar: { ...st.ar, phase: 'placed' } } : null), this.reduced() ? MS.pop : 1600);
  };
  arLose = () => this.arSet(a => ({ phase: 'lost', ms: a.ms ? { ...a.ms, pour: false } : null }));
  /* Use phone instead: Cook with phone takes over at the same step (timers keep running) */
  arToPhone = () => this.setState(st => ({ stack: [...st.stack.slice(0, -1), 'steps'] }));
  arHeadset = () => {
    const a = this.state.ar || AR0();
    if (a.hs) { this.arSet(x => ({ sheet: !x.sheet })); return; }
    const seq = Date.now(); this.arSet(() => ({ hs: 'connecting', hsSeq: seq, sheet: true }));
    setTimeout(() => this.setState(st => st.ar && st.ar.hs === 'connecting' && st.ar.hsSeq === seq ? { ar: { ...st.ar, hs: 'on' } } : null), this.reduced() ? MS.pop : 1500);
  };
  /* Measuring: pick an ingredient, set a target, and the gauge fills while you "pour" (tap Pour, tap again to stop) */
  arMeasure = (fam, item, unit, target) => this.arSet(() => ({ ms: { fam, item, unit, target, got: 0, pour: false, typing: false, typed: '', manual: false } }));
  arPour = () => {
    const a = this.state.ar, m = a && a.ms; if (!m || a.phase !== 'placed' || m.got >= m.target) return;
    if (m.pour) { this.arSet(x => ({ ms: { ...x.ms, pour: false } })); return; }
    const seq = Date.now(); this.arSet(x => ({ ms: { ...x.ms, pour: seq, manual: false, typing: false } })); this.arTick(seq);
  };
  arTick = seq => setTimeout(() => this.setState(st => {
    const a = st.ar, m = a && a.ms; if (!m || m.pour !== seq || a.phase !== 'placed') return null;
    const got = m.got + Math.max(1, m.target / 14), hit = got >= m.target;
    /* A real pour overshoots a little */
    return { ar: { ...a, ms: { ...m, got: hit ? Math.round(m.target * 1.02) : Math.round(got), pour: hit ? false : seq } } };
  }, () => { const m = this.state.ar && this.state.ar.ms; if (m && m.pour === seq) this.arTick(seq); }), 140);
  arConfirm = () => this.setState(st => {
    const a = st.ar, m = a && a.ms; if (!m) return null; const now = Date.now();
    return { ar: { ...a, ms: null, got: { ...a.got, [m.fam]: m.got } },
      msg: { id: now, icon: iconOf(m.fam), text: 'Measured ' + itemName(m.fam, m.item), sub: Math.round(m.got) + ' ' + m.unit + ' of ' + m.target + ' ' + m.unit, hist: null } };
  }, this.armMsg);
  /* Meal log: add a food (searched, typed in or scanned) to the chosen day, and change an entry's amount afterwards */
  logAdd = (x, n) => this.setState(st => {
    const at = st.mDay === 0 ? Date.now() : noonAgo(st.mDay), per = { kcal: x.kcal, p: x.p, c: x.c, f: x.f };
    const e = { id: 'm' + Date.now(), day: dayKey(at), at, icon: x.icon, name: x.name, fam: x.fam || null, item: x.item || null, pAmt: x.pAmt || null,
      unit: x.fam ? null : x.unit || 'portion', n, per, hist: null };
    Object.assign(e, { amt: logAmt(e, n) }, mRound(mScale(per, n)));
    return { mScan: null, mNew: null, mlog: [e, ...st.mlog], msg: { id: Date.now(), icon: e.icon, text: addedText(e.name, st.mDay), sub: e.amt + ' · ' + e.kcal + ' kcal', hist: null, logId: e.id } };
  }, this.armMsg);
  logN = (id, d) => this.setState(st => ({ mlog: st.mlog.map(e => {
    if (e.id !== id) return e;
    const n0 = e.n || 1, per = e.per || mScale(e, 1 / n0), base = e.base || e.amt, n = Math.max(0.5, Math.min(20, Math.round((n0 + d) * 2) / 2));
    const e2 = { ...e, per, base, n };
    return { ...e2, amt: logAmt(e2, n), ...mRound(mScale(per, n)) };
  }) }));
  readLabel(s) {
    const out = { flash: false, scanMode: null, stack: s.stack.slice(0, -1) };
    if (s.scanMode === 'food') return { ...out, mScan: { ...LABEL_FOODS[s.scanN % LABEL_FOODS.length], n: 1 }, scanN: s.scanN + 1 };
    const e = s.mEdit; if (!e) return out;
    /* Mock OCR: close to the rough numbers but exact, as a real label would be */
    const r = roughMacro(e.fam, e.item), k = e.amt / (r.amt || 1);
    let hsh = 0; for (const ch of e.fam + e.item) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    const w = 0.9 + (hsh % 21) / 100;
    return { ...out, mEdit: { ...e, ...mRound(mScale(r, k * w)), label: true } };
  }
  /* Meal done: log what you ate, and keep the rest as meal prep tubs (one per portion) in the fridge or freezer */
  saveMeal = () => this.setState(s => {
    if (s.mealSaved) return null;
    const name = s.recipe || RECIPE_DATA[0].name, o = this.recipeOf(s, name), base = o.info.serves || 2, serves = s.serves || base;
    const per = this.recipeMacro(s, o.d, base), ate = Math.min(s.ate, serves), left = Math.max(0, serves - ate), now = Date.now();
    const out = { mealSaved: { ate, tubs: 0, where: s.prepWhere } };
    if (ate > 0 && s.macroOn) {
      const e = { id: 'm' + now, day: dayKey(now), at: now, icon: iconOf(o.d.ing[0].fam), name, unit: 'portion', n: ate, per: mScale(per, 1), amt: halves(ate) + (ate <= 1 ? ' portion' : ' portions'), ...mRound(mScale(per, ate)), hist: null };
      out.mlog = [e, ...s.mlog]; out.msg = { id: now, icon: e.icon, text: addedText(name, 0), sub: e.amt + ' · ' + e.kcal + ' kcal', hist: null, logId: e.id };
    }
    if (left > 0 && s.prepWhere !== 'none') {
      const g = o.d.ing.reduce((t, x) => t + x.g, 0) / base, fam = prepFam(name, per, g), spot = s.prepWhere === 'freezer' ? 'freezer' : 'f3', days = PREP_DAYS[s.prepWhere];
      const stock = [...s.stock]; let l = left, n = 0;
      while (l > 1e-9) { const a = Math.min(1, l); stock.push({ id: newId(), fam, item: 'portion', spot, amt: a, days }); l = Math.round((l - a) * 100) / 100; n++; }
      out.stock = stock; out.mealSaved.tubs = n;
    }
    return out;
  }, this.armMsg);
  /* Message toast: says what was just added, for a few seconds, with Undo */
  armMsg = () => {
    const m = this.state.msg; if (!m) return;
    clearTimeout(this.msgT);
    this.msgT = setTimeout(() => { if (this.state.msg && this.state.msg.id === m.id) this.setState({ msg: null }); }, m.alarm ? MS.alarm : MS.msg);
  };
  closeMsg = () => this.setState({ msg: null });
  /* ---------- Add and edit food by hand (fridge and cupboard). Saving goes in the history, so it can be undone ---------- */
  openFood = id => { const b = this.state.stock.find(x => x.id === id); if (!b) return;
    this.setState({ fe: { mode: 'edit', id, fam: b.fam, item: b.item, spot: b.spot, amt: b.amt, days: b.days, days0: b.days0 != null ? b.days0 : b.days, opened: !!b.opened, q: '' }, info: null }); this.go('foodedit'); };
  openAdd = loc => { this.setState({ fe: { mode: 'add', loc, fam: null, q: '' }, info: null }); this.go('foodedit'); };
  setFe = fn => this.setState(s => s.fe ? { fe: { ...s.fe, ...fn(s.fe) } } : null);
  /* A food picked from the search: a shop pack of it, fresh, in its usual place (or the right shelf for its type in this fridge or cupboard) */
  pickFood = k => { const fam = keyFam(k), item = keyItem(k) || firstItem(fam), it = itemOf(fam, item);
    this.setFe(f => ({ fam, item, amt: it.pack, days: it.days, days0: it.days, opened: false, q: '', spot: locOf(it.spot) === f.loc ? it.spot : autoSpot(famOf(fam).type, f.loc) })); };
  /* Opened: the use-by shortens to what that type keeps once opened. Closing it again puts the date back */
  toggleOpened = () => this.setFe(f => { const keep = OPEN_DAYS[(famOf(f.fam) || {}).type] || 5;
    return f.opened ? { opened: false, days: f.days0 } : { opened: true, days0: f.days, days: Math.min(f.days, keep) }; });
  saveFood = () => this.setState(s => {
    const f = s.fe; if (!f || !f.fam) return null;
    const now = Date.now(), hid = (this.histId = (this.histId || 0) + 1), name = foodName(f.fam, f.item).toLowerCase(), back = s.stack.length > 1 ? s.stack.slice(0, -1) : s.stack;
    if (f.mode === 'add') {
      const id = newId(), h = { id: hid, fam: f.fam, name: iconOf(f.fam), label: famName(f.fam), how: 'add', at: now, before: [], added: id, undone: false };
      return { stock: [...s.stock, { id, fam: f.fam, item: f.item, spot: f.spot, amt: f.amt, days: f.days, opened: f.opened, days0: f.days0 }], runOut: s.runOut.filter(x => x !== f.fam),
        history: [h, ...s.history].slice(0, 20), fe: null, stack: back, msg: { id: now, icon: iconOf(f.fam), text: 'Added ' + name, sub: spotLabel(f.spot, s.labels), hist: hid } };
    }
    const i = s.stock.findIndex(x => x.id === f.id); if (i < 0) return { fe: null, stack: back };
    const old = s.stock[i], h = { id: hid, fam: old.fam, name: iconOf(old.fam), label: famName(old.fam), how: 'edit', at: now, before: [{ ...old, idx: i }], undone: false };
    return { stock: s.stock.map((x, j) => j === i ? { ...x, amt: f.amt, days: f.days, opened: f.opened, days0: f.days0 } : x), history: [h, ...s.history].slice(0, 20), fe: null, stack: back,
      msg: { id: now, icon: iconOf(old.fam), text: 'Updated ' + name, sub: amtText(old.fam, old.item, f.amt) + ' \u00b7 ' + useByText(f.days), hist: hid } };
  }, this.armMsg);
  /* ---------- Use-soon alerts: food going off within the alert period (Settings), unless you chose to keep it ---------- */
  expiring(s) { return s.stock.filter(b => b.days <= s.alertDays && !s.kept[b.id]).sort(byDays); }
  /* Keep it, mark it used, bin it (then offer the shopping list), or pick it for What Do I Cook? */
  expAct = (id, act) => this.setState(s => {
    const b = s.stock.find(x => x.id === id); if (!b) return null;
    if (act === 'keep') return { kept: { ...s.kept, [id]: true } };
    if (act === 'cook') return { cookSel: { ...s.cookSel, [b.fam]: true }, kSel: { ...s.kSel, [b.fam]: true }, stack: [...s.stack, 'cook'] };
    const ch = this.spend(s, b.fam, [id], toG(b), act === 'bin' ? 'bin' : 'used'); if (!ch) return null;
    const h = ch.history[0], now = Date.now(), name = foodName(b.fam, b.item).toLowerCase();
    return { ...ch, msg: act === 'bin' ? { id: now, icon: iconOf(b.fam), text: 'Binned ' + name, sub: 'Add it to your shopping list?', hist: h.id, fam: b.fam }
      : { id: now, icon: iconOf(b.fam), text: 'Used up ' + name, sub: amtText(b.fam, b.item, b.amt), hist: h.id } };
  }, this.armMsg);
  /* From the toast after binning: put that food on the shopping list (the active list, or Shopping Day's picks) */
  msgList = () => {
    const m = this.state.msg; if (!m || !m.fam) return;
    const fam = m.fam;
    this.setState(s => s.list ? { msg: null, list: s.list.rows.some(r => r.name === fam) ? s.list : { ...s.list, rows: [...s.list.rows, { key: 'e-' + fam, name: fam, item: null, emoji: iconOf(fam), label: famName(fam), qty: 1 }] } }
      : { msg: null, shopSel: { ...s.shopSel, [fam]: true } });
  };
  /* MOCK: a fake phone notification drawn inside the app. Real: push notifications (APNs or FCM) scheduled from each food's use-by date and the alert period */
  pushPreview = () => {
    const b = this.expiring(this.state)[0];
    const text = b ? foodName(b.fam, b.item) + (b.days < 0 ? ' has gone off' : b.days === 0 ? ' goes off today' : b.days === 1 ? ' goes off tomorrow' : ' goes off in ' + b.days + ' days') : 'Nothing is going off soon';
    this.setState({ banner: { id: Date.now(), icon: b ? iconOf(b.fam) : 'kitchen', text } });
    clearTimeout(this.bannerT); this.bannerT = setTimeout(() => this.setState({ banner: null }), 4000);
  };
  /* MOCK: pairing just waits, and the watch alert is a drawing. Real: a companion watch app (watchOS or Wear OS) with Keep and Bin actions on the alert */
  pairWatch = () => {
    if (this.state.watch) { this.setState({ watch: null }); return; }
    this.setState({ watch: 'pairing' });
    setTimeout(() => this.setState(s => s.watch === 'pairing' ? { watch: 'paired' } : null), this.reduced() ? 0 : 1500);
  };
  /* ---------- Cooking timers: one per recipe step that has a time. They keep running when you change step or screen ---------- */
  timerStart = (key, rec, step, total, label) => this.setState(s => ({ timers: { ...s.timers, [key]: { key, rec, step, label, total, left: total, endAt: Date.now() + total * 1000, state: 'running' } } }), this.tickOn);
  timerPause = key => this.setState(s => { const t = s.timers[key]; if (!t || t.state !== 'running') return null;
    return { timers: { ...s.timers, [key]: { ...t, state: 'paused', left: Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000)), endAt: null } } }; });
  timerResume = key => this.setState(s => { const t = s.timers[key]; if (!t || t.state !== 'paused') return null;
    return { timers: { ...s.timers, [key]: { ...t, state: 'running', endAt: Date.now() + t.left * 1000 } } }; }, this.tickOn);
  timerCancel = key => this.setState(s => { const timers = { ...s.timers }; delete timers[key]; return { timers }; });
  tickOn = () => { if (!this.tickT) this.tickT = setInterval(this.tick, 500); };
  /* MOCK: the alert only shows inside the app. Real: schedule a local notification when the timer starts, so it also alerts with the app closed or the phone locked */
  tick = () => {
    const s = this.state, now = Date.now(), all = Object.values(s.timers || {});
    const done = all.filter(t => t.state === 'running' && t.endAt <= now), still = all.some(t => t.state === 'running' && t.endAt > now);
    if (done.length) {
      const timers = { ...s.timers }; done.forEach(t => { timers[t.key] = { ...t, state: 'done', left: 0, endAt: null }; });
      const t = done[0];
      this.setState({ timers, msg: { id: now, icon: 'timer', text: 'Time\u2019s up', sub: 'Step ' + (t.step + 1) + ': ' + t.label, alarm: true } }, this.armMsg);
    } else this.setState({ tickAt: now });
    if (!still) { clearInterval(this.tickT); this.tickT = null; }
  };
  undoMsg = () => {
    const m = this.state.msg; if (!m) return;
    if (m.hist) this.undo(m.hist); else this.setState(s => ({ mlog: s.mlog.filter(e => e.id !== m.logId) }));
    this.setState({ msg: null });
  };

  renderVals() {
    const s = this.state, P = this.props;
    const screen = s.stack[s.stack.length - 1];
    const SCREENS = ['home','kitchen','fridge','cupboard','shopping','list','scan','receipts','receipt','cook','recipes','soon','inventory','settings','recipe','cookhow','steps','ar','saved','macros','macroedit','meal','expiring','draft','foodedit'];
    const tr = this.trFor(s, screen), shown = n => screen === n || !!(tr && tr.from === n);
    const is = {}; SCREENS.forEach(n => is[n] = shown(n));
    /* Card shuffle: forward, the card you leave slides out and tucks behind while the next rises from the deck; back, the reverse (keyframes in ds/panpan.css, section 8) */
    const dr = {}; SCREENS.forEach(n => dr[n] = { on: 'n', z: 'auto', anim: 'none' });
    if (tr && tr.from !== screen) {
      const T = ' var(--duration-move) var(--easing-shuffle) both';
      dr[tr.from] = { on: 'y', z: 40, anim: (tr.dir > 0 ? 'pp-card-out' : 'pp-card-down') + T };
      dr[screen] = { on: 'y', z: 20, anim: (tr.dir > 0 ? 'pp-card-up' : 'pp-card-back') + T };
    }
    const go = {}; ['kitchen','fridge','shopping','list','scan','receipts','cook','soon','inventory','settings','saved','macros'].forEach(n => go[n] = () => this.go(n));
    const SE = (P.device || '').indexOf('SE') >= 0;
    const inFridge = shown('fridge'), inCupS = shown('cupboard'), zoomed = inFridge || s.fridgeOpening, calm = this.reduced();
    is.kitchen = shown('kitchen') || inFridge || inCupS;
    /* Phone-sized screen (a real phone): fill it edge to edge. Bigger screens show the phone mock-up at the chosen device size */
    const full = s.vw > 0 && s.vw <= 520 && s.vh > 0;
    const pW = full ? s.vw : SE ? 375 : 390, pH = full ? s.vh : SE ? 667 : 844, kEx = Math.max(0, pH - 667);
    const shell = full ? { minH: '100%', pad: '0', radius: '0px', outline: 'none', shadow: 'none' } : { minH: '100vh', pad: '32px 16px', radius: '36px', outline: '8px solid var(--brownie)', shadow: '0 30px 60px rgba(94,48,35,.25)' };
    const HOME_BTN_MAX = 96, LOGO_PER_BTN = 1.5;
    /* Five buttons on Home when macro tracking is on, so each is a little shorter */
    const homeBtnH = Math.min(HOME_BTN_MAX, Math.round(pH * (s.macroOn ? 0.085 : 0.105))), homeLogoH = Math.round(homeBtnH * LOGO_PER_BTN);
    const kz = { origin: Math.round((pW - 375) / 2 + 299) + 'px ' + (pH - Math.round(kEx * 0.55) - 372 + 156) + 'px',
      filter: 'none', tf: 'none',
      tr: calm ? 'none' : 'transform var(--duration-move) var(--easing-shuffle), filter var(--duration-move) ease', pe: zoomed || inCupS || s.cupOpening ? 'none' : 'auto' };
    const cz = { origin: Math.round((pW - 375) / 2 + 203) + 'px ' + (78 + Math.round(kEx * 0.1) + 105) + 'px' };
    const fz = { anim: calm ? 'none' : 'pp-fridge-zoom var(--duration-move) var(--easing-glide) both', fade: calm ? 'none' : 'pp-fade var(--duration-quick) ease both' };
    const isOff = i => i.days <= OFF;
    const qStep = () => ({ name: 'list', qty: 1, aria: '', atMin: true, decOp: 0.45, dec: () => {}, inc: () => {} });
    /* Tiles: one per family per place. Families: one per family across the kitchen */
    const tiles = tilesOf(s.stock), fv = famsOf(s.stock), fvMap = {};
    fv.forEach(x => { fvMap[x.fam] = x; });

    const kTile = i => ({ name: i.id, sel: s.custom ? s.movePick === i.id : !!s.kSel[i.fam], p: {
      name: i.icon, label: famName(i.fam), goingOff: isOff(i), count: i.qty,
      style: { ...(isOff(i) ? OFF_STYLE : null), touchAction: 'none', WebkitTouchCallout: 'none', opacity: s.drag && s.drag.id === i.id ? 0.25 : 1 },
      ...this.infoProps(i.id),
      onPointerDown: e => this.onDown(e, i.id)
    }});
    const by = spot => tiles.filter(i => i.spot === spot);
    /* One set of picks for cooking, shared by the fruit bowl, the cupboard and the fridge */
    const picked = Object.keys(s.kSel).filter(n => s.kSel[n] && fvMap[n]);
    const nK = picked.length;
    const pTile = i => ({ name: i.id, sel: !!s.kSel[i.fam], p: { name: i.icon, label: famName(i.fam), goingOff: isOff(i), count: i.qty, tabIndex: -1, 'aria-hidden': true,
      style: { ...(isOff(i) ? OFF_STYLE : null), width: 48, pointerEvents: 'none' } } });
    const cupAll = tiles.filter(i => CUP_SHELVES.includes(i.spot));
    const cupMore = cupAll.length - Object.keys(PREVIEW).reduce((t, key) => t + Math.min(PREVIEW[key], by(key).length), 0);
    const setL = key => e => { const v = e.target.value; this.setState(st => ({ labels: { ...st.labels, [key]: v } })); };
    const k = { shelf1: by('shelf1').map(kTile), shelf2: by('shelf2').map(kTile), counter: by('counter').map(kTile),
      editing: false, notEditing: true, editText: 'Edit', editBg: 'var(--beige)',
      editHint: s.movePick ? 'Now tap a shelf or the fruit bowl' : 'Tap food, then tap where it goes',
      ol: 'none', cur: 'default',
      l1: s.labels.shelf1, l2: s.labels.shelf2, setL1: setL('shelf1'), setL2: setL('shelf2'),
      to1: e => this.moveTo('shelf1', e), to2: e => this.moveTo('shelf2', e), toBowl: e => this.moveTo('counter', e),
      /* The wall unit is a preview of the cupboard's top two shelves; tapping it opens the cupboard */
      rows: Object.keys(PREVIEW).map(key => {
        const label = s.labels[key] || '';
        return { tiles: by(key).slice(0, PREVIEW[key]).map(pTile), to: () => {}, label, setLabel: setL(key), showTab: !!label, w: 'auto' };
      }),
      badge: cupMore > 0 ? cupMore + ' more inside' : 'Tap to open', cupAria: 'Open the cupboard, ' + cupAll.length + (cupAll.length === 1 ? ' food' : ' foods') + ' inside',
      bowlW: Math.max(1, by('counter').length) * 56 + 8, showCraft: false,
      /* Open shelves under the cupboard: tap to pick, hold for the card, drag to the bin or plate, like the fruit bowl */
      open: OPEN_SHELVES.map((key, n) => ({ x: n ? 132 : 20, aria: OPEN_LABELS[key], tiles: by(key).map(t => { const o = kTile(t); o.p = { ...o.p, style: { ...o.p.style, width: 48 } }; return o; }) })),
      showQty: false, q: qStep() };

    const fTile = (i, w) => ({ sel: !!s.kSel[i.fam], p: {
      name: i.icon, label: famName(i.fam) + (s.kSel[i.fam] ? ', picked for a recipe' : ''), 'aria-pressed': !!s.kSel[i.fam], goingOff: isOff(i), count: i.qty,
      style: { ...(w ? { width: w } : null), ...(isOff(i) ? OFF_STYLE : null), flex: 'none', WebkitTouchCallout: 'none', touchAction: 'none', opacity: s.drag && s.drag.id === i.id ? 0.25 : 1 },
      ...this.infoProps(i.id), onPointerDown: e => this.onDown(e, i.id, 'fridge'),
      onClick: e => {
        if (this.swallowAt && Date.now() - this.swallowAt < 500) return;
        if (s.custom) { this.openFood(i.batches[0].id); return; }
        this.toggle('kSel', i.fam);
      }
    }});
    const f = {
      shelves: ['f1','f2','f3','f4'].map(sp => ({ tiles: by(sp).map(i => fTile(i, 48)) })),
      drawer: by('drawer').map(i => fTile(i, 48)), freezer: by('freezer').map(i => fTile(i, 48)),
      door: by('door').map(i => fTile(i)),
      picking: false, q: qStep(null), nPicked: nK, canCraft: false, notCrafting: true,
      craftAria: 'Find recipes with your ' + nK + ' picked ' + (nK === 1 ? 'food' : 'foods'), craftAnim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both'
    };
    f.notPicking = !f.picking;
    Object.assign(f, { editing: !!s.custom, editText: s.custom ? 'Done' : 'Edit', editBg: s.custom ? 'var(--beige-pressed)' : 'var(--beige)', add: () => this.openAdd('fridge') });
    const cb = {
      shelves: [...CUP_SHELVES, ...(s.custom ? ['counter', ...OPEN_SHELVES] : [])].map(key => {
        const tiles = by(key).map(i => { const t = kTile(i); t.p = { ...t.p, style: { ...t.p.style, width: 48 } }; return t; });
        const bowl = key === 'counter' || OPEN_SHELVES.includes(key), label = key === 'counter' ? 'Fruit bowl' : OPEN_LABELS[key] || s.labels[key] || '';
        return { tiles, empty: !tiles.length, to: e => this.moveTo(key, e), label, setLabel: setL(key), rename: s.custom && !bowl, showTab: !(s.custom && !bowl) && !!label };
      }),
      editing: s.custom, editText: s.custom ? 'Done' : 'Edit', editBg: s.custom ? 'var(--beige-pressed)' : 'var(--beige)', add: () => this.openAdd('cupboard'),
      editHint: s.movePick ? 'Now tap the shelf it goes on' : 'Tap a food to edit it',
      ol: s.custom ? '2px dashed var(--brownie)' : 'none', cur: s.custom && s.movePick ? 'pointer' : 'default'
    };
    const pb = { show: nK > 0 && !s.custom, n: nK,
      icons: picked.map(n => ({ name: iconOf(n), aria: 'Unpick ' + famName(n), rm: () => this.toggle('kSel', n) })),
      aria: 'Picked to cook: ' + picked.map(famName).join(', '), cookAria: 'Find recipes with your ' + nK + ' picked ' + (nK === 1 ? 'food' : 'foods'),
      anim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both' };

    /* Food card: kitchen, cupboard, fridge, Shopping Day and What Do I Cook?. Food you've run out of gets a card too */
    const infOn = !!s.info && !s.cardsOff && !s.drag && s.info.screen === screen && ['kitchen', 'fridge', 'cupboard', 'shopping', 'cook', 'recipe', 'expiring'].includes(screen);
    const infKey = infOn ? s.info.name : null;
    const infSrc = !infKey ? null : infKey.indexOf('@') >= 0 ? tiles.find(t => t.id === infKey) : fvMap[infKey];
    const spotText = spot => locOf(spot) === 'fridge' ? (FRIDGE_SPOT[spot] || 'Fridge') : spot === 'counter' ? 'Fruit bowl' : OPEN_SHELVES.includes(spot) ? 'Open shelf' : (s.labels[spot] ? 'Cupboard, ' + s.labels[spot] : 'Cupboard');
    const infNone = infKey && !infSrc && famOf(keyFam(infKey)) ? keyFam(infKey) : null;
    const info = infSrc ? (() => {
      const b0 = infSrc.batches[0], it0 = itemOf(b0.fam, b0.item), n = infSrc.batches.length, d = b0.days;
      return { show: true, x: s.info.x, y: s.info.y, pe: 'none', role: 'tooltip', padR: 0, l1: 'Use by', l2: 'Kept in',
        name: iconOf(b0.fam), title: famName(b0.fam), type: famOf(b0.fam).type,
        qty: n === 1 ? amtText(b0.fam, b0.item, b0.amt) + (multi(b0.fam) ? ' ' + it0.label : '') : n + (famOf(b0.fam).prep ? ' tubs' : ' items'),
        hasMacro: !!s.macroOn, ...(() => { const m = this.macroOf(s, b0.fam, b0.item), g = v => (v >= 10 ? Math.round(v) : r1(v)) + ' g';
          return { macro: amtText(b0.fam, b0.item, m.amt) + ', ' + m.kcal + ' kcal', mrows: [['Protein', m.p], ['Carbs', m.c], ['Fat', m.f]].map(([l, v]) => ({ l, v: g(v) })) }; })(),
        expiry: useByText(d) + (d >= 0 && d <= OFF ? ', use soon' : ''), where: spotText(b0.spot),
        bar: d < 0 ? '0%' : Math.max(8, Math.min(100, Math.round(d / 14 * 100))) + '%',
        barC: d <= 2 ? 'var(--tomato)' : d <= 5 ? 'var(--amber)' : 'var(--leaf)', anim: this.reduced() ? 'none' : 'pp-fade var(--duration-quick) ease both' };
    })() : infNone ? {
      show: true, x: s.info.x, y: s.info.y, pe: 'none', role: 'tooltip', padR: 0, l1: 'Status', l2: 'Goes in',
      name: iconOf(infNone), title: famName(infNone), type: famOf(infNone).type, qty: 'none left', hasMacro: false, macro: '', mrows: [],
      expiry: s.shopSel[infNone] || (s.list && s.list.rows.some(r => r.name === infNone)) ? 'Run out, on your list' : 'Run out',
      where: spotText(itemOf(infNone, firstItem(infNone)).spot), bar: '0%', barC: 'var(--tomato)', anim: this.reduced() ? 'none' : 'pp-fade var(--duration-quick) ease both'
    } : { show: false, x: 0, y: 0, pe: 'none', role: 'tooltip', padR: 0, l1: 'Use by', l2: 'Kept in', name: 'list', title: '', type: '', qty: '', expiry: '', where: '', hasMacro: false, macro: '', mrows: [], bar: '0%', barC: 'var(--leaf)', anim: 'none' };
    const tH = s.toast && s.history.find(h => h.id === s.toast.id && !h.undone);
    const hx = {
      count: s.history.filter(h => !h.undone).length, open: s.histOpen && screen === 'kitchen', openFn: this.openHist, close: this.closeHist,
      empty: s.history.length === 0, toastTop: s.custom ? 128 : 96,
      rows: s.history.map(h => ({ name: h.name, title: cap(h.name), time: fmtTime(h.at), bin: h.how === 'bin', plate: h.how === 'plate' || h.how === 'used',
        other: h.how === 'add' || h.how === 'edit', otherIcon: h.how === 'add' ? 'kitchen' : 'list',
        canUndo: !h.undone, undone: h.undone, op: h.undone ? 0.5 : 1, undo: () => this.undo(h.id),
        aria: 'Undo ' + ({ bin: 'binning ', add: 'adding ', edit: 'changing ', used: 'using up ' }[h.how] || 'eating ') + h.name + ' at ' + fmtTime(h.at) })),
      toastShow: !!tH && !s.undoPopOff && !s.histOpen && screen === 'kitchen' && !s.drag,
      tName: tH ? tH.name : 'bin', tBin: !!tH && tH.how === 'bin', tPlate: !!tH && tH.how !== 'bin',
      tAria: tH ? 'Undo ' + (tH.how === 'bin' ? 'binning ' : 'eating ') + tH.name : 'Undo', tUndo: () => { if (tH) this.undo(tH.id); }, tClose: () => this.setState({ toast: null }),
      tAnim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both', pAnim: this.reduced() ? 'none' : 'pp-fade var(--duration-quick) ease both'
    };
    hx.hasCount = hx.count > 0;
    const cookNames = Object.keys(((window.PanPan && window.PanPan.EMOJI_GROUPS) || {}).Cookware || {});
    const nCook = cookNames.filter(n => s.cookware[n]).length + s.customCook.length;
    const inv = {
      count: nCook + (nCook === 1 ? ' thing' : ' things'),
      tiles: cookNames.map(n => ({ label: cap(n), on: !!s.cookware[n], op: s.cookware[n] ? 1 : 0.55,
        p: { name: n, label: cap(n) + (s.cookware[n] ? ', you have this' : ''), 'aria-pressed': !!s.cookware[n], style: s.cookware[n] ? { background: 'var(--milk)' } : { background: 'var(--beige-pressed)' }, onClick: () => this.toggleCook(n) } })),
      custom: s.customCook.map(c => ({ label: c, aria: 'Remove ' + c, remove: () => this.setState(st => ({ customCook: st.customCook.filter(x => x !== c) })) })),
      hasCustom: s.customCook.length > 0, add: this.addCook,
      inputProps: { value: s.cookInput, placeholder: 'Add something else', 'aria-label': 'Add other cookware', autoComplete: 'off', enterKeyHint: 'done', maxLength: 30,
        onChange: e => this.setState({ cookInput: e.target.value }),
        onKeyDown: e => { if (e.key === 'Enter') this.addCook(); else if (e.key === 'Escape') this.setState({ cookInput: '' }); } }
    };
    const sw = (on, key) => ({ on: on ? 'true' : 'false', bg: on ? 'var(--lime)' : 'var(--beige-pressed)', x: on ? 27 : 2, toggle: () => this.setState(st => ({ [key]: !st[key] })) });
    const set = { motion: sw(!s.motionOff, 'motionOff'), cards: sw(!s.cardsOff, 'cardsOff'), macro: sw(!!s.macroOn, 'macroOn'), mock: sw(!!s.mockOn, 'mockOn'), macroOn: !!s.macroOn, openMacros: () => this.setState(st => st.stack[st.stack.length - 2] === 'macros' ? { stack: st.stack.slice(0, -1) } : { stack: [...st.stack, 'macros'] }),
      askReset: () => this.setState({ resetAsk: true }), cancelReset: () => this.setState({ resetAsk: false }), reset: this.resetDemo, confirming: s.resetAsk,
      popAnim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both' };
    const recName = s.recipe || RECIPE_DATA[0].name, recO = this.recipeOf(s, recName), recD = recO.d, rec = [recD.name, recD.ing.map(x => x.fam)];
    const ri = recO.info, knownArt = new Set(Object.keys(window.PanPan ? window.PanPan.EMOJI : {}));
    /* On list means on the active shopping list. Picks on Shopping Day aren't a list yet */
    const onList = n => !!s.list && s.list.rows.some(r => r.name === n);
    /* Servings scale every amount. Each ingredient is checked against what you have (grams across the family) */
    const base = ri.serves || 2, serves = s.serves || base, kS = serves / base;
    const need = recD.ing.map(x => {
      const it = itemOf(x.fam, x.item), g = Math.max(5, Math.round(x.g * kS / 5) * 5), mine = poolFor(s.stock, x), have = mine.reduce((t, b) => t + toG(b), 0);
      const stand = mine.length && mine[0].item !== x.item ? itemOf(x.fam, mine[0].item).label : null;
      const enough = have >= g * 0.98, missing = have <= 0, per = x.g / base;
      const amtText = it.u === 'unit' ? '×' + halves(needAmt(it, g)) + ' · ' + g + ' g' : fmtAmt(it, g);
      const soon = mine.some(b => b.days <= OFF);
      return { x, it, g, have, mine, stand, enough, missing, short: !missing && !enough, canServe: per > 0 ? Math.floor((have + 1) / per) : 99, amtText, soon };
    });
    const perP = this.recipeMacro(s, recD, base);
    const maxServ = Math.min(...need.map(n => n.canServe)), nReady = need.filter(n => n.enough).length, allIn = nReady === need.length;
    const lacking = need.filter(n => !n.enough).map(n => n.x.fam), allListed = lacking.length > 0 && lacking.every(onList);
    /* What's missing, in shop-sized packs of the recipe's own item: used by Just bought and Scan receipt */
    const lacks = need.filter(n => !n.enough).map(n => { const it = n.it, short = n.mine.length && n.mine[0].item !== n.x.item ? n.g : n.g - n.have; return { fam: n.x.fam, item: n.x.item, amt: it.pack * Math.max(1, Math.ceil(short / (it.pack * it.gpu))) }; });
    const isSaved = s.saved.includes(rec[0]);
    const setServes = v => this.setState({ serves: Math.max(1, Math.min(12, v)) });
    const rp = {
      title: rec[0], time: ri.time, serves, hero: rec[1].slice(0, 4).map(n => ({ name: iconOf(n) })),
      lessPeople: () => setServes(serves - 1), morePeople: () => setServes(serves + 1), minPeople: serves <= 1, maxPeople: serves >= 12, lessOp: serves <= 1 ? 0.4 : 1, moreOp: serves >= 12 ? 0.4 : 1,
      haveText: allIn ? 'Got everything' : nReady + ' of ' + need.length + ' ready', haveBg: allIn ? 'var(--mint)' : 'var(--milk)',
      /* Too many people for what you have: say so, and offer the most it will stretch to */
      warn: maxServ >= 1 && serves > maxServ, warnText: 'Only enough for ' + maxServ + (maxServ === 1 ? ' person' : ' people'), fitText: 'Make it ' + maxServ, fitPeople: () => setServes(maxServ),
      warnAnim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both',
      hasKit: ri.kit.length > 0,
      kit: ri.kit.map(k => ({ name: knownArt.has(k) ? k : 'cooking', label: cap(k), bg: s.cookware[k] ? 'var(--milk)' : 'var(--beige)', line: s.cookware[k] ? 'solid' : 'dashed', op: s.cookware[k] ? 1 : 0.6 })),
      /* Each ingredient: how much, where it is in the kitchen, and a box to tick once it's prepared */
      ing: need.map(n => { const fam = n.x.fam, prepped = !!s.prep[fam];
        return { label: cap(itemName(fam, n.x.item)), amt: n.amtText, soon: n.soon && !n.missing, missing: n.missing, canPrep: !n.missing, need: onList(fam) ? 'On list' : 'Need',
          where: n.missing ? 'none in the kitchen' : (n.stand ? 'using ' + n.stand + ' · ' : '') + (n.short ? 'only ' + Math.round(n.have) + ' g · ' : '') + spotText(n.mine[0].spot),
          whereC: n.missing ? 'var(--tomato)' : n.short ? 'var(--amber-ink)' : 'var(--coffee)',
          prepped, prepAria: prepped ? 'true' : 'false', prepLabel: cap(itemName(fam, n.x.item)) + ' prepared', prepBg: prepped ? 'var(--mint)' : 'var(--milk)',
          togglePrep: () => this.setState(st => ({ prep: { ...st.prep, [fam]: !st.prep[fam] } })),
          tile: { name: iconOf(fam), size: 26, label: famName(fam), style: { width: 42, height: 42, flex: 'none', WebkitTouchCallout: 'none' }, ...this.infoProps(fam), onPointerDown: e => this.holdStart(e, fam) } }; }),
      allIn, notAll: !allIn,
      go: () => this.setState({ step: 0, cookDone: false }, () => this.go('cookhow')),
      goBtn: { style: { width: '100%' } }, goBtn2: { style: { width: '100%', fontSize: 17, paddingLeft: 8, paddingRight: 8, gap: 6, whiteSpace: 'nowrap' } },
      addMissing: () => this.addMissingToList(lacks.filter(l => !onList(l.fam))),
      addText: allListed ? 'On the list' : 'Add missing',
      bought: () => this.boughtNow(lacks), scan: () => this.scanMissing(lacks),
      toggleSave: () => this.toggleSave(rec[0]), savedAria: isSaved ? 'true' : 'false', heartIcon: isSaved ? 'heart' : 'heartline',
      heartAnim: isSaved && !this.reduced() ? 'pp-beat var(--duration-move) ease both' : 'none',
      addBtn: { disabled: allListed, style: { width: '100%', fontSize: 17, paddingLeft: 8, paddingRight: 8, gap: 6, whiteSpace: 'nowrap', opacity: allListed ? 0.5 : 1 } },
      showMacro: !!s.macroOn, macroText: 'Each: ' + fmtMacro(perP), gen: !!recD.gen
    };
    /* Cooking: choose AR or phone, then go step by step. Done takes the amounts (for this many people) out of the kitchen */
    const ch = { title: rec[0], hero: rp.hero, meta: 'Serves ' + serves + ' · ' + ri.time, ar: () => this.setState({ step: 0, cookDone: false, ar: AR0() }, () => { this.go('ar'); this.arFind(); }), phone: () => this.setState({ step: 0, cookDone: false }, () => this.go('steps')),
      bigBtn: { style: { width: '100%', height: 96, fontSize: 22, gap: 12 } } };
    const total = Math.max(1, ri.steps.length), stI = Math.min(s.step, total - 1), stText = ri.steps[stI] || '', low = stText.toLowerCase();
    const arS = s.ar || AR0();
    const use = need.filter(n => [famName(n.x.fam).toLowerCase(), n.it.label].some(w => w && low.includes(w))).map(n => {
      const fam = n.x.fam, canM = n.it.u !== 'unit', got = (arS.got || {})[fam];
      return { name: iconOf(fam), amt: n.amtText, canMeasure: canM, plain: !canM, mIcon: got != null ? 'done' : 'scales', mOn: got != null ? 'true' : 'false',
        mAria: 'Measure ' + itemName(fam, n.x.item) + ', ' + n.amtText + (got != null ? ', measured ' + got + ' ' + n.it.u : ''),
        measure: () => this.arMeasure(fam, n.x.item, n.it.u, n.g) }; });
    const cs = { title: rec[0], n: stI + 1, of: 'Step ' + (stI + 1) + ' of ' + total, text: stText, use, hasUse: use.length > 0,
      dots: Array.from({ length: total }, (_, i) => ({ w: i === stI ? 24 : 12, bg: i < stI ? 'var(--caramel)' : i === stI ? 'var(--brownie)' : 'var(--milk)' })),
      cooking: !s.cookDone, done: !!s.cookDone, anim: this.reduced() ? 'none' : 'pp-step-in var(--duration-pop) var(--easing-glide) both',
      ringAnim: this.reduced() ? 'none' : 'pp-ring 2.4s ease-in-out infinite', doneAnim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both',
      prev: () => this.setState(x => ({ step: Math.max(0, x.step - 1) })), prevBtn: { disabled: stI === 0, style: { width: '100%', opacity: stI === 0 ? 0.5 : 1 } },
      next: () => { if (stI < total - 1) this.setState({ step: stI + 1 }); else { this.cookRecipe(rec[0], kS); this.setState(st => ({ cookDone: true, ate: Math.min(1, serves), prepWhere: 'fridge', mealSaved: null, stack: [...st.stack.slice(0, -1), 'meal'] })); } },
      nextText: stI < total - 1 ? 'Next' : 'Done', nextBtn: { style: { width: '100%' } }, homeBtn: { style: { width: '100%' } } };
    /* Timer on this step (if it has a time), and chips for this recipe's other timers, which keep running */
    const tKey = rec[0] + '#' + stI, tSecs = stepSecs(stText), tmr = (s.timers || {})[tKey];
    const leftOf = t => t.state === 'running' ? Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000)) : t.left;
    cs.hasTimer = !!tSecs;
    cs.timer = { state: tmr ? tmr.state : 'idle', time: mmss(tmr ? leftOf(tmr) : tSecs || 0), pct: tmr && tmr.total ? Math.round(leftOf(tmr) / tmr.total * 100) : 100,
      label: 'Timer for step ' + (stI + 1), mock: !!s.mockOn && !!tmr && tmr.state !== 'done',
      onStart: () => this.timerStart(tKey, rec[0], stI, tSecs, stText.length > 42 ? stText.slice(0, 40) + '\u2026' : stText),
      onPause: () => this.timerPause(tKey), onResume: () => this.timerResume(tKey), onCancel: () => this.timerCancel(tKey) };
    cs.others = Object.values(s.timers || {}).filter(t => t.rec === rec[0] && t.key !== tKey).sort((a, b) => a.step - b.step)
      .map(t => ({ text: 'Step ' + (t.step + 1) + ' \u00b7 ' + (t.state === 'done' ? 'done' : mmss(leftOf(t))) + (t.state === 'paused' ? ' \u275a\u275a' : ''),
        aria: 'Go to step ' + (t.step + 1) + ', its timer', go: () => this.setState({ step: t.step }) }));
    cs.hasOthers = cs.others.length > 0;
    /* Cook with AR (MOCK): the counter, the panel on it, measuring and the headset */
    const red = this.reduced(), AM = arS.ms, numA = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x >= 0 ? x : 0; };
    const arv = { phase: arS.phase, finding: !s.cookDone && arS.phase === 'finding', placed: !s.cookDone && arS.phase === 'placed', lost: !s.cookDone && arS.phase === 'lost',
      pos: arS.pos, far: arS.far ? 'true' : 'false', hsOn: arS.hs === 'on' ? 'true' : 'false',
      status: arS.hs === 'on' ? 'Headset' : 'AR', statusIcon: arS.hs === 'on' ? 'headset' : 'camera',
      props: [{ name: 'cooking', x: '4%' }, { name: (rp.hero[0] || { name: 'tomato' }).name, x: '76%' }],
      landAnim: red ? 'none' : 'pp-ar-land var(--duration-move) var(--easing-pop) both', sweepAnim: red ? 'none' : 'pp-ar-sweep 1.1s ease-in-out infinite alternate',
      fadeAnim: red ? 'none' : 'pp-fade var(--duration-move) ease both', ringAnim: cs.ringAnim, popAnim: red ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both',
      lose: this.arLose, retry: this.arFind, toPhone: this.arToPhone,
      hsTap: this.arHeadset, hsPressed: arS.hs ? 'true' : 'false', hsAria: arS.hs === 'on' ? 'Headset connected: panel position' : arS.hs ? 'Connecting to headset' : 'Send to headset',
      hsOpen: !!arS.hs && !!arS.sheet, hsConnecting: arS.hs === 'connecting', hsConnected: arS.hs === 'on',
      hsText: arS.hs === 'on' ? 'On your headset. Move the panel:' : 'Connecting to your headset\u2026',
      hsBlink: arS.hs === 'connecting' && !red ? 'pp-blink 1s ease-in-out infinite' : 'none',
      hsClose: () => this.arSet(() => ({ sheet: false })), hsOff: () => this.arSet(() => ({ hs: null, sheet: false })),
      posBtns: [['left', '\u2039', 'Panel to the left'], ['centre', '\u2022', 'Panel in the middle'], ['right', '\u203a', 'Panel to the right']].map(([k, glyph, aria]) =>
        ({ glyph, aria, on: arS.pos === k ? 'true' : 'false', set: () => this.arSet(() => ({ pos: k })) })),
      distBtns: [[false, 'Near'], [true, 'Far']].map(([v, label]) => ({ label, aria: label === 'Near' ? 'Panel nearer' : 'Panel further away', on: !!arS.far === v ? 'true' : 'false', set: () => this.arSet(() => ({ far: v })) })),
      measuring: !!AM };
    if (AM) {
      const mStep = AM.target < 100 ? 5 : 10, reached = AM.got >= AM.target, ready = reached || (AM.manual && AM.got > 0);
      const useTyped = () => this.arSet(a => a.ms ? { ms: { ...a.ms, got: Math.round(numA(a.ms.typed)), manual: true, typing: false, pour: false } } : {});
      arv.m = { icon: iconOf(AM.fam), name: cap(itemName(AM.fam, AM.item)), aria: 'Measure ' + itemName(AM.fam, AM.item),
        target: AM.target + ' ' + AM.unit, lessOff: AM.target <= mStep,
        less: () => this.arSet(a => ({ ms: { ...a.ms, target: Math.max(mStep, a.ms.target - mStep) } })), more: () => this.arSet(a => ({ ms: { ...a.ms, target: Math.min(2000, a.ms.target + mStep) } })),
        w: Math.min(100, Math.round(AM.got / AM.target * 100)) + '%', col: reached ? 'var(--lime)' : 'var(--caramel)', now: Math.round(AM.got), max: AM.target,
        gotText: Math.round(AM.got) + ' / ' + AM.target + ' ' + AM.unit, reached,
        /* MOCK: the reading is "approximate" for liquids and for small amounts (under 50 g), as a camera estimate would be */
        approx: !AM.manual && (AM.unit === 'ml' || AM.target < 50), unit: AM.unit,
        typing: !!AM.typing, typePressed: AM.typing ? 'true' : 'false', typeIt: () => this.arSet(a => ({ ms: { ...a.ms, typing: !a.ms.typing, pour: false } })),
        typeProps: { value: AM.typed, type: 'number', inputMode: 'decimal', min: 0, placeholder: String(AM.target), 'aria-label': 'Amount you poured, ' + AM.unit, className: 'pp-num-input', autoFocus: true,
          onChange: e => { const v = e.target.value; this.arSet(a => ({ ms: { ...a.ms, typed: v } })); }, onKeyDown: e => { if (e.key === 'Enter' && numA(AM.typed) > 0) useTyped(); } },
        useOff: !(numA(AM.typed) > 0), useTyped,
        notReady: !ready, ready, pour: this.arPour, pourText: AM.pour ? 'Stop' : 'Pour', pourOff: arS.phase !== 'placed',
        again: () => this.arSet(a => ({ ms: { ...a.ms, got: 0, manual: false, pour: false, typed: '' } })), confirm: this.arConfirm,
        close: () => this.arSet(() => ({ ms: null })) };
    } else arv.m = { icon: 'list', name: '', aria: '', target: '', lessOff: true, less: () => {}, more: () => {}, w: '0%', col: 'var(--caramel)', now: 0, max: 1, gotText: '', reached: false,
      approx: false, unit: '', typing: false, typePressed: 'false', typeIt: () => {}, typeProps: {}, useOff: true, useTyped: () => {}, notReady: true, ready: false, pour: () => {}, pourText: '', pourOff: true,
      again: () => {}, confirm: () => {}, close: () => {} };
    const sTile = (name, off) => ({ sel: !!s.shopSel[name], p: {
      name: iconOf(name), label: famName(name) + (s.shopSel[name] ? ', on the list' : ''), goingOff: off, style: { ...(off ? OFF_STYLE : null), WebkitTouchCallout: 'none' },
      ...this.cardTile(name, () => this.toggle('shopSel', name))
    }});
    const offItems = fv.filter(x => isOff(x) && !famOf(x.fam).prep).sort((a, b) => a.days - b.days), outFams = s.runOut.filter(n => !fvMap[n] || !fvMap[n].usable);
    const sh = {
      out: outFams.slice(-5).map(n => sTile(n, false)), outEmpty: outFams.length === 0,
      /* Running low: less than a set amount left (150 g, or the family's own level) */
      low: fv.filter(x => x.usable && !famOf(x.fam).prep && x.usableG < (famOf(x.fam).lowG || 150)).slice(0, 5).map(x => sTile(x.fam, false)),
      off: offItems.slice(0, 5).map(x => sTile(x.fam, true)),
      inputProps: {
        value: s.input, placeholder: 'Search food to add', 'aria-label': 'Search food to add', autoComplete: 'off', enterKeyHint: 'done',
        style: { paddingLeft: 50 },
        onChange: e => this.setState({ input: e.target.value }),
        onKeyDown: e => { if (e.key === 'Enter') this.addExtra(); else if (e.key === 'Escape') this.setState({ input: '' }); }
      }
    };
    const q = s.input.trim(), sug = suggestFoods(q, 4);
    Object.assign(sh, {
      searching: q.length > 0, showAdded: q.length === 0 && s.extras.length > 0,
      stripLabel: q.length ? 'Suggestions' : 'Added to your list',
      suggest: sug.map((n, i) => ({ name: keyIcon(n), label: keyLabel(n), aria: 'Add ' + keyLabel(n), cls: i === 0 ? 'pp-suggest is-top' : 'pp-suggest', pick: () => this.addFood(n) })),
      showTyped: q.length > 0 && !sug.some(k => keyLabel(k).toLowerCase() === q.toLowerCase()), typedLabel: q, typedAria: 'Add ' + q + ' without a picture', addTyped: () => this.addFood(q),
      keepFocus: e => e.preventDefault(),
      added: s.extras.map((x, i) => ({ emoji: isKey(x) ? keyIcon(x) : 'list', label: isKey(x) ? keyLabel(x) : cap(x), aria: 'Remove ' + (isKey(x) ? keyLabel(x) : x),
        remove: () => this.setState(st => ({ extras: st.extras.filter((_, j) => j !== i) })) }))
    });

    const list = s.list, rowsSrc = list ? list.rows : [];
    const nDone = rowsSrc.filter(r => list.checked[r.key]).length;
    const l = {
      rows: rowsSrc.map(r => ({ label: r.label, deco: list.checked[r.key] ? 'line-through' : 'none', color: list.checked[r.key] ? 'var(--coffee)' : 'var(--brownie)',
        p: { emoji: r.emoji, checked: !!list.checked[r.key], onChange: () => this.tickRow(r.key),
          qty: r.qty, qtyLabel: 'How many ' + r.label, onLess: () => this.rowQty(r.key, -1), onMore: () => this.rowQty(r.key, 1),
          ...(s.macroOn && r.name && famOf(r.name) ? (() => { const t = this.macroTag(s, r.name, r.item || firstItem(r.name), r.label);
            return { tag: t.tag, tagLabel: t.tagLabel, onTag: t.open }; })() : {}) } })),
      empty: rowsSrc.length === 0, hasList: !!list,
      countText: rowsSrc.length ? nDone + ' of ' + rowsSrc.length + ' in the basket' : '',
      askClear: () => this.setState({ clearAsk: true }), cancelClear: () => this.setState({ clearAsk: false }),
      clear: () => this.setState({ list: null, clearAsk: false }), confirming: !!list && s.clearAsk,
      popAnim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both'
    };
    const nPicks = Object.keys(s.shopSel).filter(n => s.shopSel[n]).length + s.extras.length;
    Object.assign(sh, { locked: !!list, lockOp: list ? 0.45 : 1, lockPe: list ? 'none' : 'auto',
      makeLabel: list ? 'Open my list' : 'Make shopping list', makeClick: this.makeList,
      makeBtn: { disabled: !list && nPicks === 0, style: !list && nPicks === 0 ? { opacity: 0.5 } : {} } });
    const nLeft = rowsSrc.length - nDone;
    const hl = { show: !!list && rowsSrc.length > 0, left: nLeft, open: () => this.go('list'),
      aria: 'Shopping list in progress, ' + nLeft + ' left to buy', anim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both' };
    const stockF = fv.filter(x => x.usable && !famOf(x.fam).prep).sort((a, b) => ((b.uDays <= OFF) - (a.uDays <= OFF)) || a.uDays - b.uDays);
    const nPicked = Object.keys(s.cookSel).filter(n => s.cookSel[n]).length;
    const c = {
      tiles: stockF.map(x => { const dd = x.uDays, off = dd <= OFF; return { sel: !!s.cookSel[x.fam],
        days: dd > 30 ? '30+' : String(dd),
        pbg: off ? 'var(--tomato)' : dd <= 5 ? 'var(--amber)' : 'var(--milk)', pfg: off ? 'var(--milk)' : 'var(--brownie)',
        p: { name: x.icon, label: famName(x.fam) + ', ' + dd + (dd === 1 ? ' day' : ' days') + ' left' + (s.cookSel[x.fam] ? ', selected' : ''), goingOff: off,
          style: { ...(off ? OFF_STYLE : dd <= 5 ? { boxShadow: 'var(--ring-soon)' } : null), WebkitTouchCallout: 'none' }, ...this.cardTile(x.fam, () => this.toggle('cookSel', x.fam)) } }; }),
      disabled: nPicked === 0, label: 'What do I cook?', btn: { style: { width: '100%' } },
      nSaved: s.saved.filter(n => this.hasRecipe(s, n)).length, hasSaved: s.saved.some(n => this.hasRecipe(s, n)), savedAria: 'Saved recipes, ' + s.saved.filter(n => this.hasRecipe(s, n)).length + ' saved'
    };
    /* Saved recipes, and the video import */
    const savedNames = s.saved.filter(n => this.hasRecipe(s, n)), imp = s.importing;
    const sv = { idle: !imp, busy: !!imp, source: imp ? 'Watching the ' + imp.source + ' video' : '',
      steps: ['Watching the video', 'Spotting the ingredients', 'Writing the method'].map((t, i) => { const at = imp ? imp.step : -1; return { text: t, op: i <= at ? 1 : 0.4, bg: i < at ? 'var(--lime)' : i === at ? 'var(--butter)' : 'var(--milk)' }; }),
      pct: imp ? Math.round((imp.step + 1) / 3 * 100) + '%' : '0%', pulse: this.reduced() ? 'none' : 'pp-blink 900ms ease-in-out infinite',
      inputProps: { value: s.importLink, placeholder: 'Paste a TikTok or Instagram link', 'aria-label': 'TikTok or Instagram link', autoComplete: 'off', inputMode: 'url', enterKeyHint: 'go',
        onChange: e => this.setState({ importLink: e.target.value, importErr: '' }), onKeyDown: e => { if (e.key === 'Enter') this.importVideo(); } },
      examples: [['Example TikTok', 'https://www.tiktok.com/@pantrychef/video/7311'], ['Example reel', 'https://www.instagram.com/reel/C9kitchen'], ['Private video', 'https://www.tiktok.com/@someone/video/private']].map(([label, url]) => ({ label, fill: () => this.setState({ importLink: url, importErr: '' }) })),
      typeIn: this.typeItIn, importIt: this.importVideo, importBtn: { style: { width: '100%' } }, hasErr: !!s.importErr, err: s.importErr,
      cards: savedNames.map(name => { const d = this.recipeOf(s, name).d, short = d.ing.filter(x => poolG(s.stock, x) < x.g * 0.98).length;
        return { icon: short ? 'cart' : 'done', n: short ? String(short) : '', cls: short ? 'pp-recipe-badge' : 'pp-recipe-badge is-ready', hasSrc: !!d.src, src: d.src || '',
          p: { name, ingredients: d.ing.map(x => iconOf(x.fam)), 'aria-label': name + (short ? ', ' + short + ' missing' : ', you have everything'), onClick: () => this.openRecipe(name) } }; }),
      empty: savedNames.length === 0 };
    /* Recipe ideas: your picks first, then food going off and what you have. Filters for meal, time and diet.
       Recipes that need cookware you don't own (My Inventory) rank lower and show what's missing */
    const rf = s.rFilter || { meal: null, time: null, diet: [] };
    const ownKit = k => !!s.cookware[k] || s.customCook.some(c => c.toLowerCase() === k);
    const ranked = (s.picks || []).map(p => { const info = RECIPE_INFO[p.name] || { kit: [], time: '30 min' }, tg = RECIPE_TAGS[p.name] || { meal: 'Dinner', diet: [] };
        const miss = (info.kit || []).filter(k => !ownKit(k)); return { ...p, miss, tg, mins: parseInt(info.time, 10) || 30, rank: p.score - miss.length * 15 }; })
      .filter(p => (!rf.meal || p.tg.meal === rf.meal) && (!rf.time || p.mins <= rf.time) && rf.diet.every(x => p.tg.diet.includes(x)))
      .sort((a, b) => b.rank - a.rank || a.i - b.i).slice(0, 3);
    const setF = fn => this.setState(st => { const f0 = st.rFilter || { meal: null, time: null, diet: [] }; return { rFilter: { ...f0, ...fn(f0) } }; });
    const chipF = (label, on, fn) => ({ label, on: on ? 'true' : 'false', cls: on ? 'pp-chip pp-filter is-on' : 'pp-chip pp-filter', pick: fn });
    const r = { cards: ranked.map(p => {
      const d = this.recipeOf(s, p.name).d, short = d.ing.filter(x => poolG(s.stock, x) < x.g * 0.98).length;
      return { icon: short ? 'cart' : 'done', n: short ? String(short) : '', cls: short ? 'pp-recipe-badge' : 'pp-recipe-badge is-ready',
        hasMiss: p.miss.length > 0, miss: p.miss.map(k => ({ name: knownArt.has(k) ? k : 'cooking' })), missAria: 'You don\u2019t have: ' + p.miss.join(', '),
        p: { name: p.name, ingredients: p.icons, 'aria-label': p.name + (short ? ', ' + short + ' missing' : ', you have everything') + (p.miss.length ? ', needs ' + p.miss.join(', ') : ''),
          onClick: () => this.openRecipe(p.name) } };
    }),
      filters: [...MEALS.map(m => chipF(m, rf.meal === m, () => setF(f => ({ meal: f.meal === m ? null : m })))),
        ...[15, 30].map(t => chipF('\u2264 ' + t + ' min', rf.time === t, () => setF(f => ({ time: f.time === t ? null : t })))),
        ...DIETS.map(x => chipF(x, rf.diet.includes(x), () => setF(f => ({ diet: f.diet.includes(x) ? f.diet.filter(y => y !== x) : [...f.diet, x] }))))],
      empty: ranked.length === 0, anyF: !!(rf.meal || rf.time || rf.diet.length), clear: () => this.setState({ rFilter: null }), makeUp: this.makeUp };

    const rc = s.receipts.map(x => ({ date: fmtDate(x.at), meta: fmtTime(x.at) + ' · ' + x.lines.length + ' items', total: '£' + x.total.toFixed(2),
      aria: 'Receipt from ' + fmtDate(x.at) + ', ' + x.lines.length + ' items, £' + x.total.toFixed(2),
      open: () => this.setState(st => ({ receiptId: x.id, receiptPhoto: false, stack: [...st.stack, 'receipt'], sel: null })) }));
    const cur = s.receipts.find(x => x.id === s.receiptId) || s.receipts[0];
    const rd = { date: fmtDate(cur.at), meta: fmtTime(cur.at) + ' · ' + cur.lines.length + ' items', stamp: new Date(cur.at).toLocaleDateString('en-GB') + ' ' + fmtTime(cur.at), total: '£' + cur.total.toFixed(2),
      rows: cur.lines.map((l, j) => {
        const it = l.fam ? itemOf(l.fam, l.item) : null, txt = it ? fmtAmt(it, l.amt) : '\u00d71', step = it ? (it.u === 'unit' ? 1 : it.pack) : 1, atMin = !it || l.amt <= step;
        const mt = s.macroOn && l.fam ? this.macroTag(s, l.fam, l.item, itemName(l.fam, l.item)) : { tag: '', tagLabel: '', open: () => {} };
        /* Unsure lines (amber, tap to fix) and proposed use-by dates only while the shop isn't confirmed. Non-food is greyed and left out */
        const low = !cur.confirmed && !!l.fam && (l.conf == null ? 1 : l.conf) < 0.75, days = l.days != null ? l.days : it ? it.days : 0, lab = l.fam ? cap(itemName(l.fam, l.item)) : cap(l.text.toLowerCase());
        const extra = { low, sure: !low, isFood: !!l.fam, rowCls: l.nonFood || !l.fam ? 'pp-r-row is-nonfood' : low ? 'pp-r-row is-low' : 'pp-r-row',
          fix: () => this.setState({ rFix: j, rInput: l.guess || '' }), fixAria: 'Not sure this is ' + lab + '. Fix it',
          showDate: !cur.confirmed && !!l.fam, date: shortDay(days), dLessOff: days <= 0, dateAria: 'Use by for ' + lab,
          dLess: () => this.rLine(j, x => ({ days: Math.max(0, (x.days != null ? x.days : days) - 1) })), dMore: () => this.rLine(j, x => ({ days: (x.days != null ? x.days : days) + 1 })) };
        return { ...extra, name: l.fam ? iconOf(l.fam) : 'list', label: lab, upper: l.text, qty: it ? printedQty(l.fam, l.item, l.amt) : '1',
          hasMacro: !!(s.macroOn && l.fam), mTag: mt.tag, mAria: mt.tagLabel, mOpen: mt.open,
          q: { qty: txt, text: txt, aria: 'How much ' + (l.fam ? itemName(l.fam, l.item) : l.text.toLowerCase()), atMin, decOp: atMin ? 0.45 : 1, dec: () => this.setReceiptQty(j, -1), inc: () => this.setReceiptQty(j, 1) } };
      }), photo: !!s.receiptPhoto,
      showPhoto: () => this.setState({ receiptPhoto: true, rInput: '' }), hidePhoto: this.hidePhoto,
      canConfirm: !cur.confirmed, confirmed: !!cur.confirmed, confirm: this.confirmShop, doneAnim: this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both',
      paperAnim: this.reduced() ? 'none' : s.receiptPhoto === 'closing' ? 'pp-receipt-out var(--duration-pop) cubic-bezier(0.5,0,0.75,0) both' : 'pp-receipt-in var(--duration-move) var(--easing-glide) both',
      fadeAnim: this.reduced() ? 'none' : s.receiptPhoto === 'closing' ? 'pp-fade-out var(--duration-quick) ease-in both' : 'pp-fade var(--duration-quick) ease both' };
    const rq = s.rInput.trim(), rSug = suggestFoods(rq, 4);
    Object.assign(rd, {
      fixing: s.rFix != null, cancelFix: () => this.setState({ rFix: null, rInput: '' }),
      fixText: s.rFix != null && cur.lines[s.rFix] ? 'Which food is \u201c' + cur.lines[s.rFix].text + '\u201d?' : '',
      inputProps: { value: s.rInput, placeholder: s.rFix != null ? 'Which food is it?' : 'Add something missing', 'aria-label': s.rFix != null ? 'Which food is this line?' : 'Add something missing from this receipt', autoComplete: 'off', enterKeyHint: 'done',
        style: { paddingLeft: 50 }, onChange: e => this.setState({ rInput: e.target.value }),
        onKeyDown: e => { if (e.key === 'Enter') { if (s.rFix != null) { if (rSug[0]) this.fixLine(rSug[0]); } else if (rq) this.addToReceipt(rSug[0] || rq); } else if (e.key === 'Escape') this.setState({ rInput: '', rFix: null }); } },
      searching: rq.length > 0, keepFocus: e => e.preventDefault(),
      suggest: rSug.map((n, i) => ({ name: keyIcon(n), label: keyLabel(n), aria: 'Add ' + keyLabel(n), cls: i === 0 ? 'pp-suggest is-top' : 'pp-suggest', pick: () => s.rFix != null ? this.fixLine(n) : this.addToReceipt(n) })),
      showTyped: s.rFix == null && rq.length > 0 && !rSug.some(k => keyLabel(k).toLowerCase() === rq.toLowerCase()), typedLabel: rq, typedAria: 'Add ' + rq + ' without a picture', addTyped: () => this.addToReceipt(rq)
    });
    /* ---------- Macros screens ---------- */
    const pop = this.reduced() ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both';
    const gl = s.goals, gStep = { kcal: 50, p: 5, c: 5, f: 5 }, gMax = { kcal: 5000, p: 400, c: 600, f: 250 };
    const setGoal = (k, d) => this.setState(st => ({ goals: { ...st.goals, [k]: Math.max(k === 'kcal' ? 800 : 0, Math.min(gMax[k], st.goals[k] + d)) } }));
    const MROWS = [['kcal', 'Calories', 'kcal'], ['p', 'Protein', 'g'], ['c', 'Carbs', 'g'], ['f', 'Fat', 'g']];
    const mg = MROWS.map(([k, label, u]) => ({ label, text: gl[k] + ' ' + u, less: () => setGoal(k, -gStep[k]), more: () => setGoal(k, gStep[k]),
      lessAria: label + ' goal down', moreAria: label + ' goal up' }));
    /* Macros: the chosen day (0 = today) against the goals, the last seven days, and what was eaten */
    const selKey = dayKey(noonAgo(s.mDay)), sumDay = key => s.mlog.filter(e => e.day === key).reduce((t, e) => mAdd(t, e), M0());
    const tot = sumDay(selKey), pct = (v, g) => Math.min(100, Math.round(v / (g || 1) * 100)) + '%', kc = Math.round(tot.kcal), over = kc > gl.kcal;
    const wk = [6, 5, 4, 3, 2, 1, 0].map(ago => { const t = noonAgo(ago), k = sumDay(dayKey(t)).kcal; return { ago, t, k }; });
    const ms = s.mScan, mN = s.mNew || {};
    const mq = mN.mode === 'search' ? (mN.q || '').trim() : '', msug = mq ? suggestFoods(mq, 4) : [];
    /* A searched food comes in at one portion of its macros (yours if you set them, otherwise the database's ~ guess) */
    const pickLog = k => { const fam = keyFam(k), item = keyItem(k) || firstItem(fam), it = itemOf(fam, item), m = this.macroOf(s, fam, item);
      this.setState({ mNew: null, mScan: { fam, item, pAmt: m.amt || (it.u === 'unit' ? 1 : 100), icon: iconOf(fam), name: foodName(fam, item),
        kcal: m.kcal, p: m.p, c: m.c, f: m.f, est: !(s.macros || {})[mKey(fam, item)], n: 1 } }); };
    const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x >= 0 ? x : 0; };
    const setT = k => e => { const v = e.target.value; this.setState(st => st.mNew ? { mNew: { ...st.mNew, [k]: v } } : null); };
    const typeOk = mN.mode === 'type' && String(mN.name || '').trim().length > 0 && num(mN.kcal) > 0;
    const mc = {
      dayText: s.mDay === 0 ? 'Today' : s.mDay === 1 ? 'Yesterday' : new Date(noonAgo(s.mDay)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }),
      dayShort: s.mDay === 0 ? 'today' : s.mDay === 1 ? 'yesterday' : new Date(noonAgo(s.mDay)).toLocaleDateString('en-GB', { weekday: 'long' }),
      prev: () => this.setState(st => ({ mDay: Math.min(6, st.mDay + 1) })), next: () => this.setState(st => ({ mDay: Math.max(0, st.mDay - 1) })),
      prevOff: s.mDay >= 6, nextOff: s.mDay === 0,
      kcal: kc, goal: gl.kcal, leftText: over ? (kc - gl.kcal) + ' over' : (gl.kcal - kc) + ' left', leftC: over ? 'var(--tomato)' : 'var(--coffee)',
      kcalW: pct(kc, gl.kcal), kcalC: over ? 'var(--tomato)' : 'var(--caramel)',
      rows: [['Protein', 'p', 'var(--strawberry)'], ['Carbs', 'c', 'var(--butter)'], ['Fat', 'f', 'var(--leaf)']].map(([label, k, col]) => ({ label, text: Math.round(tot[k]) + ' / ' + gl[k] + ' g', w: pct(tot[k], gl[k]), col })),
      week: wk.map(w => ({ label: new Date(w.t).toLocaleDateString('en-GB', { weekday: 'narrow' }), on: w.ago === s.mDay ? 'true' : 'false',
        bg: w.ago === s.mDay ? 'var(--beige-pressed)' : 'var(--milk)', bar: w.k > gl.kcal ? 'var(--tomato)' : 'var(--caramel)',
        h: Math.max(4, Math.min(52, Math.round(w.k / gl.kcal * 44))) + 'px', pick: () => this.setState({ mDay: w.ago }),
        aria: new Date(w.t).toLocaleDateString('en-GB', { weekday: 'long' }) + ', ' + Math.round(w.k) + ' kcal' })),
      weekText: 'Average ' + Math.round(wk.reduce((t, w) => t + w.k, 0) / 7) + ' kcal a day',
      /* Each entry opens to change how much was eaten; the macros scale with it */
      entries: s.mlog.filter(e => e.day === selKey).sort((a, b) => a.at - b.at).map(e => { const open = s.mOpen === e.id, n = e.n || 1; return { icon: e.icon, name: e.name,
        meta: e.amt + ' · P ' + Math.round(e.p) + ' C ' + Math.round(e.c) + ' F ' + Math.round(e.f), kcal: Math.round(e.kcal) + ' kcal', time: fmtTime(e.at),
        aria: 'Remove ' + e.name, remove: () => this.setState(st => ({ mlog: st.mlog.filter(x => x.id !== e.id), mOpen: null })),
        open, expanded: open ? 'true' : 'false', openAria: e.name + ', ' + e.amt + (open ? '. Close' : '. Change how much'),
        toggle: () => this.setState(st => ({ mOpen: st.mOpen === e.id ? null : e.id })),
        amt: e.amt, lessOff: n <= 0.5, moreOff: n >= 20, less: () => this.logN(e.id, -0.5), more: () => this.logN(e.id, 0.5) }; }),
      /* Add food: search, type it in, or scan a label (mock) */
      searchOn: mN.mode === 'search', typeOn: mN.mode === 'type', searchPressed: mN.mode === 'search' ? 'true' : 'false', typePressed: mN.mode === 'type' ? 'true' : 'false',
      openSearch: () => this.setState(st => ({ mNew: st.mNew && st.mNew.mode === 'search' ? null : { mode: 'search', q: '' }, mScan: null })),
      openType: () => this.setState(st => ({ mNew: st.mNew && st.mNew.mode === 'type' ? null : { mode: 'type', name: '', kcal: '', p: '', c: '', f: '' }, mScan: null })),
      closeNew: () => this.setState({ mNew: null }),
      scanIt: () => this.setState({ scanMode: 'food', mScan: null, mNew: null }, () => this.go('scan')),
      searchProps: { value: mN.q || '', placeholder: 'Search food', 'aria-label': 'Search food to log', autoComplete: 'off', enterKeyHint: 'done', autoFocus: true,
        onChange: e => { const v = e.target.value; this.setState(st => st.mNew ? { mNew: { ...st.mNew, q: v } } : null); }, onKeyDown: e => { if (e.key === 'Enter' && msug[0]) pickLog(msug[0]); } },
      searching: mq.length > 0, keepFocus: e => e.preventDefault(),
      suggest: msug.map((k, i) => ({ name: keyIcon(k), label: keyLabel(k), aria: 'Log ' + keyLabel(k), cls: i === 0 ? 'pp-suggest is-top' : 'pp-suggest', pick: () => pickLog(k) })),
      typeName: { value: mN.name || '', placeholder: 'What did you eat?', 'aria-label': 'Food name', autoComplete: 'off', autoFocus: true, onChange: setT('name') },
      typeNums: [['kcal', 'kcal', 'Calories'], ['p', 'g protein', 'Protein, grams'], ['c', 'g carbs', 'Carbs, grams'], ['f', 'g fat', 'Fat, grams']].map(([k, unit, aria]) => ({ unit,
        props: { value: mN[k] || '', type: 'number', inputMode: 'decimal', min: 0, placeholder: '0', 'aria-label': aria, className: 'pp-num-input', onChange: setT(k) } })),
      typeOff: !typeOk, typeAdd: () => { if (typeOk) this.logAdd({ icon: 'list', name: cap(String(mN.name).trim()), unit: 'portion', kcal: num(mN.kcal), p: num(mN.p), c: num(mN.c), f: num(mN.f) }, 1); },
      /* The food about to be logged: from search (database or your own macros) or a label scan */
      hasScan: !!ms, popAnim: pop,
      scan: ms ? { icon: ms.icon, name: ms.name, aria: 'Log ' + ms.name,
        per: ms.fam ? (ms.est ? '~' : '') + ms.kcal + ' kcal ' + (itemOf(ms.fam, ms.item).u === 'unit' && ms.pAmt === 1 ? 'each' : 'per ' + amtText(ms.fam, ms.item, ms.pAmt)) : 'From the label: ' + ms.kcal + ' kcal a ' + ms.unit,
        mockShow: !!s.mockOn && (!ms.fam || !!ms.est), qty: logAmt(ms, ms.n), total: fmtMacro(mScale(ms, ms.n)),
        lessOff: ms.n <= 0.5, less: () => this.setState(st => ({ mScan: { ...st.mScan, n: Math.max(0.5, st.mScan.n - 0.5) } })), more: () => this.setState(st => ({ mScan: { ...st.mScan, n: Math.min(10, st.mScan.n + 0.5) } })),
        drop: () => this.setState({ mScan: null }), add: () => this.logAdd(ms, ms.n) }
        : { icon: 'list', name: '', aria: '', per: '', mockShow: false, qty: '', total: '', lessOff: true, less: () => {}, more: () => {}, drop: () => {}, add: () => {} }
    };
    mc.empty = mc.entries.length === 0;
    /* Food macros: the portion and what it holds, by hand or from a label scan. Changing the portion scales the numbers */
    const mE = s.mEdit || { fam: 'chicken', item: 'breast', ...roughMacro('chicken', 'breast'), label: false };
    const meIt = itemOf(mE.fam, mE.item) || IT('food', 'g', 0, 100, 7, 'f3'), meF = famOf(mE.fam) || { name: 'Food', icon: 'list' };
    const pStep = meIt.u === 'unit' ? 0.5 : meIt.u === 'ml' ? 25 : 10, pMin = pStep, pMax = meIt.u === 'unit' ? 20 : 2000;
    const setEdit = fn => this.setState(st => st.mEdit ? { mEdit: { ...st.mEdit, ...fn(st.mEdit), label: false } } : null);
    const mStep = { kcal: 10, p: 1, c: 1, f: 1 }, mMax = { kcal: 3000, p: 300, c: 300, f: 300 };
    const me = { icon: meF.icon, name: multi(mE.fam) ? meF.name + ', ' + meIt.label : meF.name,
      dbMock: !!s.mockOn && !meF.prep && !(s.macros || {})[mKey(mE.fam, mE.item)],
      sub: meF.prep ? 'Meal prep, per portion' : (s.macros || {})[mKey(mE.fam, mE.item)] ? 'Your numbers, per portion' : 'Assumed from the food database, per portion. Change them or scan the label',
      portion: amtText(mE.fam, mE.item, mE.amt) + (meIt.u === 'unit' && !meF.prep ? ' · ' + Math.round(mE.amt * meIt.gpu) + ' g' : ''),
      lessOff: mE.amt <= pMin, moreOff: mE.amt >= pMax,
      less: () => setEdit(e => { const a = Math.max(pMin, Math.round((e.amt - pStep) * 100) / 100); return { amt: a, ...mRound(mScale(e, a / e.amt)) }; }),
      more: () => setEdit(e => { const a = Math.min(pMax, Math.round((e.amt + pStep) * 100) / 100); return { amt: a, ...mRound(mScale(e, a / e.amt)) }; }),
      rows: MROWS.map(([k, label, u]) => ({ label, text: (k === 'kcal' ? Math.round(mE[k]) : r1(mE[k])) + ' ' + u, lessOff: mE[k] <= 0,
        less: () => setEdit(e => ({ [k]: Math.max(0, r1(e[k] - mStep[k])) })), more: () => setEdit(e => ({ [k]: Math.min(mMax[k], r1(e[k] + mStep[k])) })),
        lessAria: label + ' down', moreAria: label + ' up' })),
      fromLabel: !!mE.label,
      reset: () => this.setState(st => st.mEdit ? { mEdit: { ...st.mEdit, ...roughMacro(st.mEdit.fam, st.mEdit.item), label: false } } : null),
      scan: () => this.setState({ scanMode: 'label' }, () => this.go('scan')),
      save: () => this.setState(st => { const e = st.mEdit; if (!e) return null;
        return { macros: { ...st.macros, [mKey(e.fam, e.item)]: { amt: e.amt, kcal: e.kcal, p: e.p, c: e.c, f: e.f } }, stack: st.stack.length > 1 ? st.stack.slice(0, -1) : st.stack }; })
    };
    /* Meal done: how much you ate, and what happens to the rest */
    const ateN = Math.min(s.ate, serves), leftN = Math.max(0, serves - ateN), sv2 = s.mealSaved;
    const ml = { title: rec[0], hero: rp.hero, anim: pop,
      ofText: 'You made ' + halves(serves) + (serves === 1 ? ' portion' : ' portions'),
      ateText: ateN === 0 ? 'None' : halves(ateN) + (ateN <= 1 ? ' portion' : ' portions'),
      lessOff: ateN <= 0 || !!sv2, moreOff: ateN >= serves || !!sv2,
      less: () => this.setState(st => ({ ate: Math.max(0, Math.min(st.ate, serves) - 0.5) })), more: () => this.setState(st => ({ ate: Math.min(serves, st.ate + 0.5) })),
      showMacro: !!s.macroOn && ateN > 0, macroText: fmtMacro(mScale(perP, ateN)),
      hasLeft: leftN > 0 && !sv2, leftText: halves(leftN) + (leftN <= 1 ? ' portion' : ' portions') + ' left. Keep ' + (leftN <= 1 ? 'it' : 'them') + ' as meal prep?',
      where: [['fridge', 'fridge', 'Fridge', '3 days'], ['freezer', 'freezer', 'Freezer', '1 month'], ['none', 'bin', 'Don\u2019t keep', '']].map(([k, icon, label, sub]) => ({
        icon, label, sub, on: s.prepWhere === k ? 'true' : 'false', cls: s.prepWhere === k ? 'pp-choice is-selected' : 'pp-choice', pick: () => this.setState({ prepWhere: k }) })),
      notSaved: !sv2, saved: !!sv2, save: this.saveMeal, btn: { style: { width: '100%' } },
      saveText: s.macroOn && ateN > 0 ? 'Log it' : 'Done',
      savedText: !sv2 ? '' : [sv2.ate > 0 && s.macroOn ? 'Logged ' + halves(sv2.ate) + (sv2.ate <= 1 ? ' portion' : ' portions') + ' on today\u2019s macros.' : '',
        sv2.tubs ? sv2.tubs + (sv2.tubs === 1 ? ' tub' : ' tubs') + ' of meal prep in the ' + sv2.where + ', good for ' + (sv2.where === 'freezer' ? 'a month.' : '3 days.') : ''].filter(Boolean).join(' ') || 'All done.',
      savedIcon: sv2 && sv2.tubs ? 'tub' : 'macros',
      showMacrosBtn: !!s.macroOn, toMacros: () => this.setState({ mDay: 0, stack: ['home', 'macros'] })
    };
    const mm = s.msg;
    const msg = { show: !!mm, icon: mm ? mm.icon : 'macros', text: mm ? mm.text : '', sub: mm ? mm.sub : '', undo: this.undoMsg, close: this.closeMsg, anim: pop,
      canUndo: !!(mm && (mm.hist || mm.logId)), noUndo: !(mm && (mm.hist || mm.logId)), iconAnim: mm && mm.alarm && !this.reduced() ? 'pp-beat 600ms ease-in-out 3' : 'none' };
    /* Use-soon alerts: the Home strip and the list. Colours follow the food card (red by 2 days, amber by 5) */
    const expL = this.expiring(s);
    /* Home: today's calories against the goal */
    const hmK = Math.round(s.mlog.filter(e => e.day === dayKey(Date.now())).reduce((t, e) => t + e.kcal, 0)), hmG = (s.goals || GOALS).kcal;
    const hm = { text: hmK + ' / ' + hmG, w: Math.min(100, Math.round(hmK / (hmG || 1) * 100)) + '%', col: hmK > hmG ? 'var(--tomato)' : 'var(--caramel)',
      aria: 'Today ' + hmK + ' of ' + hmG + ' kcal. Open My Macros' };
    const ex = { show: expL.length > 0, n: expL.length, days: s.alertDays + (s.alertDays === 1 ? ' day' : ' days'), empty: expL.length === 0, open: () => this.go('expiring'),
      icons: expL.slice(0, 3).map(b => ({ name: iconOf(b.fam) })),
      aria: expL.length + (expL.length === 1 ? ' food goes' : ' foods go') + ' off within ' + s.alertDays + (s.alertDays === 1 ? ' day' : ' days'),
      rows: expL.map(b => { const label = foodName(b.fam, b.item);
        return { label, when: useByText(b.days), whenC: b.days <= OFF ? 'var(--tomato)' : b.days <= 5 ? 'var(--amber-ink)' : 'var(--coffee)', where: spotText(b.spot) + ' \u00b7 ' + amtText(b.fam, b.item, b.amt),
          keep: () => this.expAct(b.id, 'keep'), used: () => this.expAct(b.id, 'used'), bin: () => this.expAct(b.id, 'bin'), cook: () => this.expAct(b.id, 'cook'),
          tile: { name: iconOf(b.fam), size: 26, label, goingOff: b.days <= OFF, style: { width: 42, height: 42, flex: 'none', WebkitTouchCallout: 'none' }, ...this.infoProps(b.fam), onPointerDown: e => this.holdStart(e, b.fam) } }; }) };
    Object.assign(set, { notify: sw(!!s.notify, 'notify'), notifyOn: !!s.notify, alertText: s.alertDays + (s.alertDays === 1 ? ' day' : ' days'),
      alertLess: () => this.setState(st => ({ alertDays: Math.max(1, st.alertDays - 1) })), alertMore: () => this.setState(st => ({ alertDays: Math.min(7, st.alertDays + 1) })),
      alertLessOff: s.alertDays <= 1, alertMoreOff: s.alertDays >= 7, push: this.pushPreview, pairWatch: this.pairWatch, watchOn: s.watch === 'paired',
      watchText: !s.watch ? 'Pair smartwatch' : s.watch === 'pairing' ? 'Pairing\u2026' : 'Unpair watch',
      wIcon: expL[0] ? iconOf(expL[0].fam) : 'done', wName: expL[0] ? foodName(expL[0].fam, expL[0].item) : 'All good', wWhen: expL[0] ? useByText(expL[0].days) : 'Nothing going off' });
    const bn = { show: !!s.banner, icon: s.banner ? s.banner.icon : 'kitchen', text: s.banner ? s.banner.text : '', anim: this.reduced() ? 'none' : 'pp-banner-in var(--duration-move) var(--easing-glide) both' };
    msg.canList = !!(mm && mm.fam); msg.list = this.msgList;
    /* Check recipe (the draft): name, ingredients with amounts (no amount is flagged amber), steps in order */
    const D = s.draft || { name: '', ing: [], steps: [], q: '' }, dq = (D.q || '').trim(), dsug = suggestFoods(dq, 4);
    const addIng = k => { const fam = keyFam(k), item = keyItem(k) || firstItem(fam);
      this.setDraft(d0 => ({ q: '', ing: d0.ing.some(y => y.fam === fam && y.item === item) ? d0.ing : [...d0.ing, { fam, item, g: null }] })); };
    const dSteps = D.steps.filter(t => t.trim()).length, dIng = D.ing.length, canSave = dIng > 0 && dSteps > 0;
    const dft = { src: D.manual ? 'Typed in' : 'From ' + (D.src || 'the video'), isVideo: !D.manual,
      nameProps: { value: D.name, placeholder: 'Recipe name', 'aria-label': 'Recipe name', maxLength: 40, autoComplete: 'off', onChange: e => { const v = e.target.value; this.setDraft(() => ({ name: v })); } },
      ing: D.ing.map((x, i) => { const it = itemOf(x.fam, x.item), miss = x.g == null, st = it.u === 'unit' ? it.gpu / 2 : it.pack >= 500 ? 50 : 25, label = foodName(x.fam, x.item);
        return { name: iconOf(x.fam), label, cls: miss ? 'pp-draft-row is-missing' : 'pp-draft-row', amt: miss ? '?' : it.u === 'unit' ? '\u00d7' + halves(x.g / it.gpu) : fmtAmt(it, x.g),
          lessOff: miss || x.g <= st, aria: 'How much ' + label, rmAria: 'Remove ' + label,
          less: () => this.setDraft(d0 => ({ ing: d0.ing.map((y, j) => j === i && y.g != null ? { ...y, g: Math.max(st, y.g - st) } : y) })),
          more: () => this.setDraft(d0 => ({ ing: d0.ing.map((y, j) => j === i ? { ...y, g: y.g == null ? (it.u === 'unit' ? it.gpu : 100) : y.g + st } : y) })),
          remove: () => this.setDraft(d0 => ({ ing: d0.ing.filter((_, j) => j !== i) })) }; }),
      nMissing: D.ing.filter(x => x.g == null).length, hasMissing: D.ing.some(x => x.g == null),
      searchProps: { value: D.q || '', placeholder: 'Add an ingredient', 'aria-label': 'Add an ingredient', autoComplete: 'off', enterKeyHint: 'done',
        onChange: e => { const v = e.target.value; this.setDraft(() => ({ q: v })); }, onKeyDown: e => { if (e.key === 'Enter' && dsug[0]) addIng(dsug[0]); } },
      searching: dq.length > 0, keepFocus: e => e.preventDefault(),
      suggest: dsug.map((k, i) => ({ name: keyIcon(k), label: keyLabel(k), aria: 'Add ' + keyLabel(k), cls: i === 0 ? 'pp-suggest is-top' : 'pp-suggest', pick: () => addIng(k) })),
      steps: D.steps.map((t, i) => ({ n: i + 1, rmAria: 'Remove step ' + (i + 1), upAria: 'Move step ' + (i + 1) + ' up', upOff: i === 0,
        props: { value: t, placeholder: 'What to do', 'aria-label': 'Step ' + (i + 1), autoComplete: 'off', onChange: e => { const v = e.target.value; this.setDraft(d0 => ({ steps: d0.steps.map((y, j) => j === i ? v : y) })); } },
        up: () => this.setDraft(d0 => { if (!i) return {}; const a = [...d0.steps]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { steps: a }; }),
        remove: () => this.setDraft(d0 => ({ steps: d0.steps.filter((_, j) => j !== i) })) })),
      addStep: () => this.setDraft(d0 => ({ steps: [...d0.steps, ''] })),
      canSave, cantSave: !canSave, save: this.saveDraft, saveBtn: { disabled: !canSave, style: { width: '100%', opacity: canSave ? 1 : 0.5 } } };
    /* Add or edit food: search (adding), then amount, use-by and Opened. Edit also has Move (cupboard) and Macros */
    const F0 = s.fe || { mode: 'add', fam: null, q: '' }, feIt = F0.fam ? itemOf(F0.fam, F0.item) : null;
    const feStep = !feIt ? 1 : feIt.u === 'unit' ? 0.5 : Math.max(10, Math.round(feIt.pack / 100) * 10), fq = (F0.q || '').trim(), fsug = suggestFoods(fq, 4).filter(k => !(famOf(keyFam(k)) || {}).prep);
    const fe = { title: F0.mode === 'add' ? 'Add food' : 'Edit food', picking: F0.mode === 'add' && !F0.fam, chosen: !!F0.fam,
      icon: F0.fam ? iconOf(F0.fam) : 'list', name: F0.fam ? foodName(F0.fam, F0.item) : '', where: F0.fam ? spotLabel(F0.spot, s.labels) : '',
      searchProps: { value: F0.q || '', placeholder: 'Search food', 'aria-label': 'Search food to add', autoComplete: 'off', enterKeyHint: 'done',
        onChange: e => { const v = e.target.value; this.setFe(() => ({ q: v })); }, onKeyDown: e => { if (e.key === 'Enter' && fsug[0]) this.pickFood(fsug[0]); } },
      searching: fq.length > 0, keepFocus: e => e.preventDefault(),
      suggest: fsug.map((k, i) => ({ name: keyIcon(k), label: keyLabel(k), aria: 'Add ' + keyLabel(k), cls: i === 0 ? 'pp-suggest is-top' : 'pp-suggest', pick: () => this.pickFood(k) })),
      amt: F0.fam ? amtText(F0.fam, F0.item, F0.amt) : '', amtLessOff: (F0.amt || 0) <= feStep,
      amtLess: () => this.setFe(f => ({ amt: Math.max(feStep, Math.round((f.amt - feStep) * 100) / 100) })), amtMore: () => this.setFe(f => ({ amt: Math.round((f.amt + feStep) * 100) / 100 })),
      when: shortDay(F0.days || 0), dayLessOff: (F0.days || 0) <= -7,
      dayLess: () => this.setFe(f => ({ days: f.days - 1 })), dayMore: () => this.setFe(f => ({ days: f.days + 1 })),
      opened: { on: F0.opened ? 'true' : 'false', toggle: this.toggleOpened },
      canMove: F0.mode === 'edit' && !!F0.fam && locOf(F0.spot) === 'cupboard',
      move: () => this.setState(st => ({ movePick: F0.fam + '@' + F0.spot, custom: true, fe: null, stack: st.stack.slice(0, -1) })),
      canMacros: !!s.macroOn && !!F0.fam, macros: () => { if (F0.fam) this.openMacro(F0.fam, F0.item); },
      save: this.saveFood, saveText: F0.mode === 'add' ? 'Add' : 'Save', saveBtn: { disabled: !F0.fam, style: { width: '100%', opacity: F0.fam ? 1 : 0.5 } } };
    const scn = s.scanMode === 'label' ? { title: 'Scan label', hint: 'Fit the nutrition label in the frame' }
      : s.scanMode === 'food' ? { title: 'Scan food', hint: 'Fit the food\u2019s nutrition label in the frame' } : { title: 'Scan receipt', hint: 'Fit the whole receipt in the frame' };
    const binOpen = s.binNear || s.binHot;
    /* Plate and bin (one component each, in the kitchen, fridge and cupboard) */
    const plateTfV = s.plateHot ? 'scale(1.18)' : s.plateBump ? 'scale(1.12, 0.84)' : 'scale(1)', binTfV = s.binHot ? 'scale(1.15)' : s.binBump ? 'scale(1.08, 0.92)' : 'scale(1)';
    const binP = ref => ({ elRef: ref, tf: binTfV, lidTf: binOpen ? 'translateY(-4px) rotate(-58deg)' : 'none', openOp: binOpen ? 1 : 0 });
    pb.p = { label: pb.aria, icons: pb.icons, n: pb.n, cookAria: pb.cookAria, onCook: this.craft };
    const d = s.drag;
    const ghost = d ? { x: d.x, y: d.y, name: iconOf(String(d.id).split('@')[0]),
      tf: d.dropping ? 'scale(0)' : 'scale(1.15)', op: d.dropping ? 0 : 1,
      tr: d.dropping && !this.reduced() ? 'left var(--duration-drop) ease-out, top var(--duration-drop) ease-out, transform var(--duration-drop) ease-out, opacity var(--duration-drop) ease-out' : 'none' } : { x: 0, y: 0, name: 'bin', tf: 'none', op: 0, tr: 'none' };

    return {
      is, dr, info, hx, inv, set, rp, ch, cs, sv, go, back: this.back, home: this.home, rc, rd, hl, craft: this.craft, toggleCustom: this.toggleCustom, openFridge: this.openFridge, fridgeIn: this.fridgeIn, fridgeOut: this.fridgeOut, kz, fz, cz, cb, pb, openCup: this.openCup, cupIn: this.cupIn, cupOut: this.cupOut,
      /* Doors open only a little: just ajar on hover, a short swing when tapped, then the screen zooms in */
      cupTf: s.cupOpening ? 'rotateY(-40deg)' : s.cupHover ? 'rotateY(-8deg)' : 'rotateY(0deg)',
      /* Doors: shut at rest, ajar on hover, swung right open while opening */
      fridgeTf: zoomed ? 'rotateY(40deg)' : s.fridgeHover ? 'rotateY(8deg)' : 'rotateY(0deg)',
      lidTf: binOpen ? 'translateY(-4px) rotate(-58deg)' : 'none', binOpenOp: binOpen ? 1 : 0,
      homeBtn: { style: { width: '100%', height: '100%', fontSize: Math.round(homeBtnH * 0.24), gap: 12 } }, homeEmoji: Math.round(homeBtnH * 0.36), homeBtnH, homeLogoH,
      halfBtn: { style: { width: '100%', fontSize: 17, paddingLeft: 8, paddingRight: 8, gap: 6, whiteSpace: 'nowrap' } },
      craftBtn: { style: { width: '100%', fontSize: 18, paddingLeft: 10, paddingRight: 10, whiteSpace: 'nowrap' } }, cook: this.cook, shoot: this.shoot, flash: s.flash,
      scrRef: this.scrRef, binRef: this.binRef, plateRef: this.plateRef, fbinRef: this.fbinRef, fplateRef: this.fplateRef, cbinRef: this.cbinRef, cplateRef: this.cplateRef,
      plateTf: s.plateHot ? 'scale(1.18)' : s.plateBump ? 'scale(1.12, 0.84)' : 'scale(1)',
      phoneW: pW, phoneH: pH, shell,
      motionAttr: P.reducedMotion ? 'reduced' : undefined,
      deselect: () => s.sel && this.setState({ sel: null }),
      k, f, s: sh, kg: (() => { const ex = Math.max(0, pH - 667), top = 78 + Math.round(ex * 0.1), bottom = Math.round(ex * 0.55);
        /* Open shelves: centred in the wall space between the cupboard and the food in the fruit bowl */
        const cupBottom = top + 215, bowlTop = pH - bottom - 292;
        return { top, bottom, floor: 82 + bottom, shelf: cupBottom + Math.max(2, Math.round((bowlTop - cupBottom - 72) / 2)) }; })(), l, c, r,
      hasGhost: !!d, ghost, msg, ex, hm, bn, arv, dft, fe, shareSim: this.shareSim, mockOn: !!s.mockOn, mocks: MOCKS, plateK: { elRef: this.plateRef, tf: plateTfV }, plateF: { elRef: this.fplateRef, tf: plateTfV }, plateC: { elRef: this.cplateRef, tf: plateTfV },
      binK: binP(this.binRef), binF: binP(this.fbinRef), binC: binP(this.cbinRef), macroOn: !!s.macroOn, mc, mg, me, ml, scn,
      binTf: s.binHot ? 'scale(1.15)' : s.binBump ? 'scale(1.08, 0.92)' : 'scale(1)',
      showBinHint: !s.hintSeen && !d
    };
  }
}
