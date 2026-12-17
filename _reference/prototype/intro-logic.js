/* READ ONLY REFERENCE. Extracted from _reference/prototype/Intro.dc.html so it is easier to read.
   This is the prototype's logic (data, rules, state). It runs inside Claude Design's runtime,
   not in the new app. Port its rules and data; never import this file. */

void"}}'>
/* =============================================================================
   PanPan intro: first-run setup. Scan the kitchen, set macros, save go-to recipes.
   Built on its own for now. Everything it collects comes out as ONE setup object
   whose keys are the app's own state keys, so the app applies it as it is:

     { introDone: true, stock: [{ id, fam, item, spot, amt, days }], cookware: { oven: true, ... },
       macroOn: true, goals: { kcal, p, c, f }, saved: ['Recipe name', ...], imported: [recipe, ...] }

   ADDING IT TO THE APP (PanPan Prototype.dc.html), four small changes:
   1. Markup, as the first child of the .pp-phone div:
        <sc-if value="{{ showIntro }}" hint-placeholder-val="{{ false }}"><div style="position:absolute;inset:0;z-index:90">
          <dc-import name="Intro" embedded="{{ true }}" mock-on="{{ mockOn }}" reduced-motion="{{ calmIntro }}" on-done="{{ finishIntro }}" hint-size="100%,100%"></dc-import>
        </div></sc-if>
   2. State: add  introDone: false  to EXTRA_STATE (so Reset demo shows the intro again).
   3. renderVals: return  showIntro: !s.introDone,  calmIntro: this.reduced(),
        finishIntro: setup => this.setState({ ...setup, stack: ['home'] })
   4. Settings: a "Set up again" row whose button does  this.setState({ introDone: false }).
   Skip for now hands back { introDone: true } alone, so the app keeps what it has.

   Food keys (fam, item, spot) in FOODS below must match FAM in the app. New foods go in both.
   Style rules: as in the app (ds/panpan.css). Intro-only styles are in ds/screens.css, "Intro".
   MOCK: scanning the kitchen (FINDS) and reading recipe videos (VIDEOS). Each has a MOCK: comment.
   ============================================================================= */
const DAY = 864e5;
const MS = { quick: 140, pop: 220, move: 320, scan: 650, watch: 1400 };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
/* The food catalogue: [family, item, name, icon, unit (g, ml or unit), grams per unit, pack size, days it keeps, where it lives] */
const FOODS = [
  ['milk', 'milk', 'Milk', 'milk', 'ml', 1, 1000, 7, 'door'], ['juice', 'juice', 'Juice', 'juice', 'ml', 1, 1000, 7, 'door'],
  ['eggs', 'eggs', 'Eggs', 'eggs', 'unit', 60, 6, 21, 'door'], ['butter', 'butter', 'Butter', 'butter', 'g', 1, 250, 40, 'door'],
  ['cheese', 'cheddar', 'Cheese (cheddar)', 'cheese', 'g', 1, 400, 30, 'f1'], ['cheese', 'mozzarella', 'Cheese (mozzarella)', 'cheese', 'unit', 125, 1, 7, 'f1'],
  ['cheese', 'parmesan', 'Cheese (parmesan)', 'cheese', 'g', 1, 150, 60, 'f1'], ['cheese', 'feta', 'Cheese (feta)', 'cheese', 'g', 1, 200, 10, 'f1'],
  ['yoghurt', 'yoghurt', 'Yoghurt', 'yoghurt', 'g', 1, 500, 10, 'f1'],
  ['chicken', 'breast', 'Chicken (breast)', 'chicken', 'unit', 150, 2, 3, 'f2'], ['chicken', 'diced', 'Chicken (diced)', 'chicken', 'g', 1, 400, 2, 'f2'],
  ['chicken', 'thighs', 'Chicken (thighs)', 'chicken', 'unit', 110, 6, 3, 'f2'], ['chicken', 'mince', 'Chicken (mince)', 'chicken', 'g', 1, 500, 2, 'f2'],
  ['beef', 'mince', 'Beef (mince)', 'steak', 'g', 1, 500, 3, 'f2'], ['beef', 'steak', 'Beef (steak)', 'steak', 'unit', 225, 2, 4, 'f2'], ['beef', 'diced', 'Beef (diced)', 'steak', 'g', 1, 400, 3, 'f2'],
  ['bacon', 'bacon', 'Bacon', 'bacon', 'g', 1, 300, 10, 'f2'], ['fish', 'fish', 'Fish', 'fish', 'unit', 140, 2, 2, 'f2'],
  ['mushroom', 'button', 'Mushroom (button)', 'mushroom', 'g', 1, 250, 5, 'f3'], ['mushroom', 'chestnut', 'Mushroom (chestnut)', 'mushroom', 'g', 1, 250, 5, 'f3'],
  ['mushroom', 'portobello', 'Mushroom (portobello)', 'mushroom', 'unit', 90, 2, 4, 'f3'],
  ['pepper', 'red', 'Pepper (red)', 'pepper', 'unit', 160, 1, 8, 'f4'], ['pepper', 'green', 'Pepper (green)', 'pepper', 'unit', 160, 1, 8, 'f4'], ['pepper', 'yellow', 'Pepper (yellow)', 'pepper', 'unit', 160, 1, 8, 'f4'],
  ['tomato', 'salad', 'Tomato (salad)', 'tomato', 'unit', 100, 6, 6, 'f4'], ['tomato', 'cherry', 'Tomato (cherry)', 'tomato', 'g', 1, 250, 5, 'f4'], ['tomato', 'tinned', 'Tomato (tinned)', 'tomato', 'unit', 400, 1, 600, 'shelf4'],
  ['broccoli', 'broccoli', 'Broccoli', 'broccoli', 'unit', 350, 1, 5, 'drawer'], ['lettuce', 'lettuce', 'Lettuce', 'lettuce', 'unit', 300, 1, 5, 'drawer'],
  ['cucumber', 'cucumber', 'Cucumber', 'cucumber', 'unit', 300, 1, 7, 'drawer'], ['carrot', 'carrot', 'Carrot', 'carrot', 'unit', 80, 6, 21, 'drawer'],
  ['onion', 'brown', 'Onion (brown)', 'onion', 'unit', 150, 3, 21, 'shelf3'], ['onion', 'red', 'Onion (red)', 'onion', 'unit', 150, 3, 18, 'shelf3'], ['onion', 'spring', 'Onion (spring)', 'onion', 'unit', 100, 1, 7, 'drawer'],
  ['potato', 'baking', 'Potato (baking)', 'potato', 'unit', 250, 4, 21, 'shelf3'], ['potato', 'new', 'Potato (new)', 'potato', 'g', 1, 750, 10, 'shelf3'], ['potato', 'mashing', 'Potato (mashing)', 'potato', 'unit', 180, 6, 21, 'shelf3'],
  ['garlic', 'garlic', 'Garlic', 'garlic', 'unit', 50, 1, 30, 'shelf2'], ['bread', 'bread', 'Bread', 'bread', 'unit', 800, 1, 5, 'shelf2'], ['avocado', 'avocado', 'Avocado', 'avocado', 'unit', 170, 2, 4, 'shelf2'],
  ['pasta', 'penne', 'Pasta (penne)', 'pasta', 'g', 1, 500, 400, 'shelf1'], ['pasta', 'spaghetti', 'Pasta (spaghetti)', 'pasta', 'g', 1, 500, 400, 'shelf1'],
  ['pasta', 'fusilli', 'Pasta (fusilli)', 'pasta', 'g', 1, 500, 400, 'shelf1'], ['pasta', 'gnocchi', 'Pasta (gnocchi)', 'pasta', 'g', 1, 500, 45, 'shelf1'],
  ['rice', 'basmati', 'Rice (basmati)', 'rice', 'g', 1, 1000, 400, 'shelf1'], ['rice', 'risotto', 'Rice (risotto)', 'rice', 'g', 1, 500, 400, 'shelf1'], ['salt', 'salt', 'Salt', 'salt', 'g', 1, 750, 900, 'shelf1'],
  ['beans', 'beans', 'Beans', 'beans', 'unit', 400, 1, 600, 'shelf4'], ['honey', 'honey', 'Honey', 'honey', 'g', 1, 340, 700, 'shelf4'],
  ['flour', 'flour', 'Flour', 'flour', 'g', 1, 1000, 240, 'shelf5'], ['sugar', 'sugar', 'Sugar', 'sugar', 'g', 1, 1000, 700, 'shelf5'],
  ['cereal', 'cereal', 'Cereal', 'cereal', 'g', 1, 500, 120, 'shelf6'], ['biscuits', 'biscuits', 'Biscuits', 'biscuits', 'g', 1, 300, 60, 'shelf6'],
  ['banana', 'banana', 'Banana', 'banana', 'unit', 120, 6, 5, 'counter'], ['apple', 'apple', 'Apple', 'apple', 'unit', 180, 4, 14, 'counter'], ['lemon', 'lemon', 'Lemon', 'lemon', 'unit', 100, 1, 14, 'counter']
].map(([fam, item, name, icon, u, gpu, pack, days, spot]) => ({ key: fam + '/' + item, fam, item, name, icon, u, gpu, pack, days, spot }));
const FOOD = {}; FOODS.forEach(f => { FOOD[f.key] = f; });
const famIcon = fam => (FOODS.find(f => f.fam === fam) || { icon: 'list' }).icon;
const amtText = (f, n) => f.u === 'unit' ? '×' + n : n >= 1000 ? (Math.round(n / 100) / 10) + (f.u === 'ml' ? ' l' : ' kg') : n + ' ' + f.u;
const stepOf = f => f.u === 'unit' ? 1 : f.pack >= 1000 ? 100 : f.pack >= 250 ? 50 : 10;
const shortDay = days => new Date(Date.now() + days * DAY).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const matchFoods = (q, max) => { const t = q.trim().toLowerCase(); if (!t) return [];
  return FOODS.map(f => { const n = f.name.toLowerCase(), i = n.indexOf(t); return { f, s: i === 0 ? 0 : n.split(/[ (]+/).some(w => w.startsWith(t)) ? 1 : i > 0 ? 2 : 9 }; })
    .filter(x => x.s < 9).sort((a, b) => a.s - b.s || a.f.name.length - b.f.name.length).slice(0, max).map(x => x.f); };

/* Where food goes: the four places you scan, and cookware */
const TABS = [
  { k: 'fridge', label: 'Fridge', icon: 'fridge', cam: true, hint: 'Point at a fridge shelf' },
  { k: 'freezer', label: 'Freezer', icon: 'freezer', cam: true, hint: 'Point into the freezer' },
  { k: 'cupboard', label: 'Cupboard', icon: 'tins', cam: true, hint: 'Point at a cupboard shelf' },
  { k: 'bowl', label: 'Fruit bowl', icon: 'banana', cam: true, hint: 'Point at the fruit bowl' },
  { k: 'kit', label: 'Cookware', icon: 'cooking', cam: false }
];
const FRIDGE_SPOTS = ['f1', 'f2', 'f3', 'f4', 'door', 'drawer'];
const tabOf = spot => spot === 'freezer' ? 'freezer' : spot === 'counter' ? 'bowl' : FRIDGE_SPOTS.indexOf(spot) >= 0 ? 'fridge' : 'cupboard';
const spotFor = (f, tab) => tab === 'freezer' ? 'freezer' : tab === 'bowl' ? 'counter' : tabOf(f.spot) === tab ? f.spot : tab === 'fridge' ? 'f3' : 'shelf2';
const daysFor = (f, tab) => tab === 'freezer' ? 90 : f.days;

/* MOCK: what each scan "finds", in order, per place: [food, amount, best guesses when unsure]. Unsure finds show amber with a ?.
   Real: camera capture, food recognition with a confidence per item (packaging, labels and loose produce), an amount
   estimate from pack size, and use-by dates from the product type */
const FINDS = {
  fridge: [
    [['milk/milk', 2000], ['eggs/eggs', 6], ['cheese/cheddar', 400], ['yoghurt/yoghurt', 500], ['chicken/breast', 2], ['pepper/red', 1, ['pepper/red', 'tomato/salad', 'pepper/yellow']]],
    [['butter/butter', 250], ['mushroom/chestnut', 250], ['broccoli/broccoli', 1], ['lettuce/lettuce', 1, ['lettuce/lettuce', 'cucumber/cucumber']], ['carrot/carrot', 6], ['juice/juice', 1000]]
  ],
  freezer: [[['chicken/thighs', 6], ['fish/fish', 2], ['bacon/bacon', 300, ['bacon/bacon', 'beef/mince', 'beef/diced']], ['beef/mince', 500]]],
  cupboard: [
    [['pasta/penne', 500], ['rice/basmati', 1000], ['tomato/tinned', 4], ['beans/beans', 2], ['cereal/cereal', 500, ['cereal/cereal', 'biscuits/biscuits']], ['flour/flour', 1000]],
    [['onion/brown', 3], ['potato/baking', 4], ['garlic/garlic', 2], ['honey/honey', 340], ['sugar/sugar', 1000], ['salt/salt', 750], ['bread/bread', 1]]
  ],
  bowl: [[['banana/banana', 6], ['apple/apple', 4], ['avocado/avocado', 2, ['avocado/avocado', 'lemon/lemon']], ['lemon/lemon', 2]]]
};
const KIT = ['oven', 'hob', 'microwave', 'air fryer', 'toaster', 'kettle', 'blender', 'slow cooker', 'rice cooker', 'frying pan', 'saucepan', 'baking tray'];
const KIT_ON = { oven: true, hob: true, microwave: true, kettle: true, 'frying pan': true, saucepan: true };
/* Macro aims: starting points the steppers then adjust */
const AIMS = [
  { k: 'steady', label: 'Keep steady', icon: 'plate', goals: { kcal: 2000, p: 130, c: 230, f: 70 } },
  { k: 'lighter', label: 'A bit lighter', icon: 'lettuce', goals: { kcal: 1700, p: 130, c: 180, f: 60 } },
  { k: 'protein', label: 'More protein', icon: 'chicken', goals: { kcal: 2300, p: 170, c: 240, f: 75 } }
];
const G_STEP = { kcal: 50, p: 5, c: 5, f: 5 }, G_MIN = { kcal: 800, p: 0, c: 0, f: 0 }, G_MAX = { kcal: 5000, p: 400, c: 600, f: 250 };
/* Recipe ideas: names match the app's own recipes, so saving one just saves its name */
const STARTERS = [['Chicken tomato pasta', ['pasta', 'chicken', 'tomato', 'onion']], ['Veggie omelette', ['eggs', 'pepper', 'mushroom', 'cheese']],
  ['Chicken stir-fry', ['chicken', 'rice', 'pepper', 'broccoli']], ['BLT sandwich', ['bacon', 'lettuce', 'tomato', 'bread']],
  ['Creamy mushroom pasta', ['pasta', 'mushroom', 'garlic', 'cheese']], ['Steak and chips', ['beef', 'potato', 'onion', 'butter']],
  ['Fish with crispy potatoes', ['fish', 'potato', 'broccoli', 'butter']], ['Big crunchy salad', ['lettuce', 'cucumber', 'tomato', 'cheese']],
  ['Banana pancakes', ['banana', 'eggs', 'milk', 'honey']]];
/* MOCK: the recipes a video link "turns into", in turn (the same three as the app's video import). Real: fetch the video, transcribe the
   audio and captions, pull out the ingredients with amounts and the steps. Links with "private" or "broken" in them fail */
const VIDEOS = [
  { name: 'Baked feta pasta', ing: [['pasta', 'penne', 250], ['tomato', 'cherry', 400], ['cheese', 'feta', 200], ['garlic', 'garlic', null]],
    info: { time: '35 min', serves: 2, kit: ['oven', 'saucepan'], steps: ['Put the tomatoes and garlic in a dish with the feta block in the middle.', 'Bake for 25 minutes until the tomatoes burst.', 'Meanwhile boil the pasta.', 'Mash the feta and tomatoes together and stir in the pasta.'] } },
  { name: 'Honey garlic chicken', ing: [['chicken', 'thighs', 440], ['honey', 'honey', 60], ['garlic', 'garlic', 50], ['rice', 'basmati', 150], ['broccoli', 'broccoli', null]],
    info: { time: '30 min', serves: 2, kit: ['frying pan', 'saucepan', 'hob'], steps: ['Put the rice on to cook.', 'Fry the chicken skin side down until crisp.', 'Add the garlic and honey and let it go sticky.', 'Steam the broccoli and serve it all on the rice.'] } },
  { name: 'Crispy smashed potatoes', ing: [['potato', 'new', 600], ['butter', 'butter', 40], ['cheese', 'parmesan', 30], ['onion', 'spring', null]],
    info: { time: '45 min', serves: 2, kit: ['oven', 'baking tray', 'saucepan'], steps: ['Boil the potatoes until soft.', 'Smash each one flat on a tray and brush with melted butter.', 'Roast for 25 minutes until crisp.', 'Top with parmesan and sliced spring onion.'] } }
];
const ORDER = ['hello', 'kitchen', 'macros', 'recipes', 'done'];
const START = () => ({ step: 'hello', dir: 1, tab: 'fridge', scans: {}, items: [], fresh: [], fixId: null, scanning: false, note: '', addOpen: false, q: '',
  kit: { ...KIT_ON }, macroOn: true, aim: 'steady', goals: { ...AIMS[0].goals },
  link: '', importing: false, linkErr: '', saved: [], imported: [], typeOpen: false, ty: { name: '', q: '', ing: [], steps: '' }, sent: false, skipped: false });
let seq = 0;

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { ...START(), vw: typeof window !== 'undefined' ? window.innerWidth : 1200, vh: typeof window !== 'undefined' ? window.innerHeight : 900 };
  }
  componentDidMount() { this.onResize = () => this.setState({ vw: window.innerWidth, vh: window.innerHeight }); window.addEventListener('resize', this.onResize); }
  componentWillUnmount() { window.removeEventListener('resize', this.onResize); }
  reduced() { return !!this.props.reducedMotion || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  goTo(step) { const d = ORDER.indexOf(step) - ORDER.indexOf(this.state.step); this.setState({ step, dir: d >= 0 ? 1 : -1, fixId: null, addOpen: false, q: '' }); }
  next = () => this.goTo(ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(this.state.step) + 1)]);
  back = () => this.goTo(ORDER[Math.max(0, ORDER.indexOf(this.state.step) - 1)]);

  /* ---------- Kitchen ---------- */
  /* MOCK: a scan takes a moment, then adds the next canned batch for this place (FINDS) */
  scan = () => {
    const t = this.state.tab; if (this.state.scanning || !FINDS[t]) return;
    this.setState({ scanning: true, note: 'Looking…' });
    setTimeout(() => this.setState(st => {
      const n = st.scans[t] || 0, batch = FINDS[t][n];
      if (!batch) return { scanning: false, note: 'Nothing new here. Try another shelf, or add food by hand.' };
      let items = st.items.slice(); const fresh = []; let unsure = 0;
      batch.forEach(([key, amt, guess]) => {
        const f = FOOD[key], spot = spotFor(f, t), same = items.find(x => x.fam === f.fam && x.item === f.item && x.spot === spot);
        if (same && !guess) { items = items.map(x => x === same ? { ...x, amt: x.amt + amt } : x); fresh.push(same.id); return; }
        const id = 'i' + (++seq); if (guess) unsure++;
        items.push({ id, fam: f.fam, item: f.item, spot, amt, days: daysFor(f, t), conf: guess ? 0.5 : 0.95, guess: guess || null }); fresh.push(id);
      });
      return { scanning: false, items, fresh, scans: { ...st.scans, [t]: n + 1 },
        note: 'Found ' + batch.length + ' foods' + (unsure ? '. Check the ' + (unsure === 1 ? 'one' : unsure) + ' with a ?' : '') };
    }), this.reduced() ? 0 : MS.scan);
  };
  addFood = key => this.setState(st => {
    const f = FOOD[key], t = st.tab, spot = spotFor(f, t), same = st.items.find(x => x.fam === f.fam && x.item === f.item && x.spot === spot);
    if (same) return { items: st.items.map(x => x === same ? { ...x, amt: x.amt + f.pack } : x), fresh: [same.id], q: '', note: 'Added another ' + f.name.toLowerCase() };
    const id = 'i' + (++seq);
    return { items: [...st.items, { id, fam: f.fam, item: f.item, spot, amt: f.pack, days: daysFor(f, t), conf: 1, guess: null }], fresh: [id], q: '', note: 'Added ' + f.name.toLowerCase() };
  });
  setItem = (id, fn) => this.setState(st => ({ items: st.items.map(x => x.id === id ? { ...x, ...fn(x) } : x), fresh: [] }));
  fixTo = (id, key) => { const f = FOOD[key]; this.setState(st => ({ fixId: null, fresh: [id], items: st.items.map(x => x.id === id
    ? { ...x, fam: f.fam, item: f.item, conf: 1, guess: null, spot: spotFor(f, tabOf(x.spot)), days: daysFor(f, tabOf(x.spot)), amt: x.fam === f.fam && x.item === f.item ? x.amt : f.pack } : x) })); };

  /* ---------- Recipes ---------- */
  hasName(st, name) { return st.saved.indexOf(name) >= 0 || st.imported.some(r => r.name === name); }
  freeName(st, first) { let name = first, k = 2; while (this.hasName(st, name)) name = first + ' ' + (k++); return name; }
  addLink = () => {
    const link = this.state.link.trim(); if (!link || this.state.importing) return;
    if (!/^https?:\/\/|tiktok|instagram/i.test(link)) { this.setState({ linkErr: 'bad' }); return; }
    this.setState({ importing: true, linkErr: '' });
    setTimeout(() => this.setState(st => {
      if (/private|broken/i.test(link)) return { importing: false, linkErr: 'unread' };
      const v = VIDEOS.find(x => !st.imported.some(r => r.base === x.name)) || VIDEOS[st.imported.length % VIDEOS.length];
      const ing = v.ing.map(([fam, item, g]) => { const f = FOOD[fam + '/' + item]; return { fam, item, g: g == null ? (f.u === 'unit' ? f.gpu : 100) : g }; });
      const r = { name: this.freeName(st, v.name), base: v.name, src: /instagram/i.test(link) ? 'Instagram' : 'TikTok', link, ing, info: { ...v.info, kit: v.info.kit.slice(), steps: v.info.steps.slice() } };
      return { importing: false, link: '', imported: [...st.imported, r] };
    }), this.reduced() ? 0 : MS.watch);
  };
  setTy = fn => this.setState(st => ({ ty: { ...st.ty, ...fn(st.ty) } }));
  saveTyped = () => this.setState(st => {
    const T = st.ty, name = T.name.trim(), steps = T.steps.split('\n').map(x => x.trim()).filter(Boolean);
    if (!name || !T.ing.length || !steps.length) return null;
    const ing = T.ing.map(k => { const f = FOOD[k]; return { fam: f.fam, item: f.item, g: f.u === 'unit' ? f.gpu : 100 }; });
    const r = { name: this.freeName(st, cap(name)), base: cap(name), src: null, ing, info: { time: '20 min', serves: 2, kit: [], steps } };
    return { imported: [...st.imported, r], ty: { name: '', q: '', ing: [], steps: '' }, typeOpen: false };
  });

  /* ---------- Finish ---------- */
  /* The setup object: the app's own state keys and shapes (see the top of this script) */
  setupOf(st) {
    return { introDone: true,
      stock: st.items.map((x, i) => ({ id: 'in' + (i + 1), fam: x.fam, item: x.item, spot: x.spot, amt: x.amt, days: x.days })),
      cookware: KIT.reduce((o, k) => { o[k] = !!st.kit[k]; return o; }, {}),
      macroOn: !!st.macroOn, goals: { ...st.goals },
      saved: [...st.imported.map(r => r.name), ...st.saved], imported: st.imported.map(r => ({ ...r })) };
  }
  finish = () => { const out = this.setupOf(this.state); if (typeof this.props.onDone === 'function') this.props.onDone(out); else this.setState({ sent: true }); };
  skipAll = () => { if (typeof this.props.onDone === 'function') this.props.onDone({ introDone: true }); else this.setState({ step: 'done', dir: 1, skipped: true, sent: false }); };
  again = () => this.setState({ ...START() });

  renderVals() {
    const s = this.state, P = this.props, red = this.reduced(), embedded = !!P.embedded, mockOn = P.mockOn !== false;
    const SE = String(P.device || '').indexOf('SE') >= 0, full = !embedded && s.vw > 0 && s.vw <= 520;
    const sh = embedded ? { pos: 'absolute', inset: '0', minH: '0', pad: '0', w: '100%', h: '100%', radius: '0px', outline: 'none', shadow: 'none' }
      : full ? { pos: 'relative', inset: 'auto', minH: '100vh', pad: '0', w: s.vw + 'px', h: s.vh + 'px', radius: '0px', outline: 'none', shadow: 'none' }
      : { pos: 'relative', inset: 'auto', minH: '100vh', pad: '32px 16px', w: (SE ? 375 : 390) + 'px', h: (SE ? 667 : 844) + 'px', radius: '36px', outline: '8px solid var(--brownie)', shadow: '0 30px 60px rgba(94,48,35,.25)' };
    const is = {}; ORDER.forEach(k => { is[k] = s.step === k; });
    const at = ['kitchen', 'macros', 'recipes'].indexOf(s.step);
    const prog = { a: at >= 0 ? 'true' : 'false', b: at >= 1 ? 'true' : 'false', c: at >= 2 ? 'true' : 'false', aria: 'Step ' + (at + 1) + ' of 3' };
    const anim = red ? 'none' : s.dir > 0 ? 'pp-step-in var(--duration-pop) var(--easing-glide) both' : 'pp-fade var(--duration-pop) ease both';
    const pop = red ? 'none' : 'pp-pop var(--duration-pop) var(--easing-pop) both';

    /* Kitchen */
    const tab = TABS.find(t => t.k === s.tab) || TABS[0], kitN = KIT.filter(k => s.kit[k]).length;
    const fixOf = id => this.setState(st => ({ fixId: st.fixId === id ? null : id }));
    const rows = s.items.filter(x => tabOf(x.spot) === s.tab).map(x => {
      const f = FOOD[x.fam + '/' + x.item], low = x.conf < 0.75, st = stepOf(f);
      return { icon: f.icon, name: f.name, low, sure: !low, rowCls: low ? 'pp-r-row is-low' : 'pp-r-row', anim: s.fresh.indexOf(x.id) >= 0 ? pop : 'none',
        fix: () => fixOf(x.id), fixOpen: s.fixId === x.id ? 'true' : 'false', fixAria: 'Not sure this is ' + f.name.toLowerCase() + '. Choose what it is',
        fixing: low && s.fixId === x.id,
        guesses: (x.guess || []).map(k => ({ icon: FOOD[k].icon, label: FOOD[k].name, aria: 'It’s ' + FOOD[k].name.toLowerCase(), pick: () => this.fixTo(x.id, k) })),
        amt: amtText(f, x.amt), qAria: 'How much ' + f.name.toLowerCase(), lessOff: x.amt <= st,
        less: () => this.setItem(x.id, y => ({ amt: Math.max(st, y.amt - st) })), more: () => this.setItem(x.id, y => ({ amt: y.amt + st })),
        date: shortDay(x.days), dateAria: 'Use by for ' + f.name.toLowerCase(), dLessOff: x.days <= 0,
        dLess: () => this.setItem(x.id, y => ({ days: Math.max(0, y.days - 1) })), dMore: () => this.setItem(x.id, y => ({ days: y.days + 1 })),
        remove: () => this.setState(st2 => ({ items: st2.items.filter(y => y.id !== x.id), fixId: null })), removeAria: 'Remove ' + f.name.toLowerCase() };
    });
    const ksug = s.addOpen ? matchFoods(s.q || '', 5) : [];
    const kt = { tabs: TABS.map(t => { const n = t.k === 'kit' ? kitN : s.items.filter(x => tabOf(x.spot) === t.k).length;
        return { label: t.label, icon: t.icon, on: t.k === s.tab ? 'true' : 'false', n, has: n > 0, pick: () => this.setState({ tab: t.k, fixId: null, note: '', addOpen: false, q: '', fresh: [] }) }; }),
      cam: !!tab.cam, kit: !tab.cam, hint: tab.hint || '', scan: this.scan, scanning: !!s.scanning, scanAria: 'Scan the ' + (tab.label || '').toLowerCase(),
      flash: !!s.scanning && !red, flashAnim: 'pp-fade-out ' + MS.scan + 'ms ease both', note: s.note || 'Tap the camera to scan',
      rows, hasRows: rows.length > 0, listAria: 'Found in the ' + (tab.label || '').toLowerCase(),
      addOpen: !!s.addOpen, addOpenStr: s.addOpen ? 'true' : 'false', toggleAdd: () => this.setState(st => ({ addOpen: !st.addOpen, q: '' })),
      searchProps: { value: s.q || '', placeholder: 'Search food', 'aria-label': 'Search food to add', autoComplete: 'off', enterKeyHint: 'done', autoFocus: true,
        onChange: e => { const v = e.target.value; this.setState({ q: v }); }, onKeyDown: e => { if (e.key === 'Enter' && ksug[0]) this.addFood(ksug[0].key); } },
      searching: (s.q || '').trim().length > 0,
      suggest: ksug.map((f, i) => ({ icon: f.icon, label: f.name, aria: 'Add ' + f.name.toLowerCase(), cls: i === 0 ? 'pp-suggest is-top' : 'pp-suggest', pick: () => this.addFood(f.key) })),
      kitItems: KIT.map(k => ({ icon: k, label: cap(k), on: s.kit[k] ? 'true' : 'false', cls: s.kit[k] ? 'pp-choice is-selected' : 'pp-choice',
        toggle: () => this.setState(st => ({ kit: { ...st.kit, [k]: !st.kit[k] } })) })) };

    /* Macros */
    const setGoal = (k, d) => this.setState(st => ({ aim: null, goals: { ...st.goals, [k]: Math.max(G_MIN[k], Math.min(G_MAX[k], st.goals[k] + d)) } }));
    const mm = { on: !!s.macroOn, off: !s.macroOn, onStr: s.macroOn ? 'true' : 'false', toggle: () => this.setState(st => ({ macroOn: !st.macroOn })),
      aims: AIMS.map(a => ({ label: a.label, icon: a.icon, kcal: a.goals.kcal + ' kcal', on: s.aim === a.k ? 'true' : 'false',
        cls: s.aim === a.k ? 'pp-choice is-selected' : 'pp-choice', pick: () => this.setState({ aim: a.k, goals: { ...a.goals } }) })),
      goals: [['kcal', 'Calories', 'kcal'], ['p', 'Protein', 'g'], ['c', 'Carbs', 'g'], ['f', 'Fat', 'g']].map(([k, label, u]) => ({ label, aria: label + ' each day',
        text: s.goals[k] + ' ' + u, lessOff: s.goals[k] <= G_MIN[k], moreOff: s.goals[k] >= G_MAX[k], less: () => setGoal(k, -G_STEP[k]), more: () => setGoal(k, G_STEP[k]) })) };

    /* Recipes */
    const T = s.ty, tysug = matchFoods(T.q || '', 5).filter(f => T.ing.indexOf(f.key) < 0);
    const addIng = k => this.setTy(t => ({ ing: t.ing.indexOf(k) >= 0 ? t.ing : [...t.ing, k], q: '' }));
    const tyOk = T.name.trim().length > 0 && T.ing.length > 0 && T.steps.split('\n').some(x => x.trim());
    const list = [...s.saved.map(name => { const st = STARTERS.find(x => x[0] === name);
        return { icon: famIcon(st ? st[1][0] : 'list'), name, sub: 'Recipe idea', aria: 'Remove ' + name, remove: () => this.setState(x => ({ saved: x.saved.filter(n => n !== name) })) }; }),
      ...s.imported.map(r => ({ icon: famIcon(r.ing[0] ? r.ing[0].fam : 'list'), name: r.name, sub: r.src ? 'From ' + r.src : 'Typed in', aria: 'Remove ' + r.name,
        remove: () => this.setState(x => ({ imported: x.imported.filter(y => y.name !== r.name) })) }))];
    const rc = { linkProps: { value: s.link, placeholder: 'Paste a TikTok or Instagram link', 'aria-label': 'Recipe video link', inputMode: 'url', autoComplete: 'off', enterKeyHint: 'go',
        onChange: e => { const v = e.target.value; this.setState({ link: v, linkErr: '' }); }, onKeyDown: e => { if (e.key === 'Enter') this.addLink(); } },
      addLink: this.addLink, addOff: !s.link.trim() || !!s.importing, importing: !!s.importing, blink: red ? 'none' : 'pp-blink 1s ease-in-out infinite',
      hasErr: !!s.linkErr, canType: s.linkErr === 'unread', errText: s.linkErr === 'unread' ? 'We couldn’t read that video.' : 'That doesn’t look like a video link.',
      typeItIn: () => this.setState({ typeOpen: true, linkErr: '' }),
      starters: STARTERS.map(([name, fams]) => { const on = s.saved.indexOf(name) >= 0;
        return { p: { name, ingredients: fams.map(famIcon), pressed: on, 'aria-pressed': on ? 'true' : 'false', 'aria-label': name + (on ? ', saved' : ''),
          onClick: () => this.setState(x => ({ saved: x.saved.indexOf(name) >= 0 ? x.saved.filter(n => n !== name) : [...x.saved, name] })) } }; }),
      typeOpen: !!s.typeOpen, typeOpenStr: s.typeOpen ? 'true' : 'false', typeBtn: s.typeOpen ? 'Close' : 'Open',
      typeToggle: () => this.setState(x => ({ typeOpen: !x.typeOpen })),
      tyName: { value: T.name, placeholder: 'Recipe name', 'aria-label': 'Recipe name', autoComplete: 'off', onChange: e => { const v = e.target.value; this.setTy(() => ({ name: v })); } },
      tySearch: { value: T.q, placeholder: 'Add an ingredient', 'aria-label': 'Search for an ingredient', autoComplete: 'off', enterKeyHint: 'done',
        onChange: e => { const v = e.target.value; this.setTy(() => ({ q: v })); }, onKeyDown: e => { if (e.key === 'Enter' && tysug[0]) addIng(tysug[0].key); } },
      tySearching: (T.q || '').trim().length > 0,
      tySuggest: tysug.map((f, i) => ({ icon: f.icon, label: f.name, aria: 'Add ' + f.name.toLowerCase(), cls: i === 0 ? 'pp-suggest is-top' : 'pp-suggest', pick: () => addIng(f.key) })),
      tyHasIng: T.ing.length > 0,
      tyIng: T.ing.map(k => ({ icon: FOOD[k].icon, label: FOOD[k].name, aria: 'Remove ' + FOOD[k].name.toLowerCase(), remove: () => this.setTy(t => ({ ing: t.ing.filter(y => y !== k) })) })),
      tySteps: T.steps, onSteps: e => { const v = e.target.value; this.setTy(() => ({ steps: v })); }, tyOff: !tyOk, tySave: this.saveTyped,
      list, n: list.length, empty: list.length === 0 };

    /* Done */
    const byTab = k => s.items.filter(x => tabOf(x.spot) === k).length, nFood = s.items.length;
    const where = TABS.filter(t => t.cam && byTab(t.k)).map(t => t.label + ' ' + byTab(t.k)).join(' · ');
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const out = this.setupOf(s);
    const dn = { title: s.skipped ? 'Skipped for now' : 'You’re all set', skipped: !!s.skipped, full: !s.skipped, pop,
      foods: plural(nFood, 'food'), where: where || 'Nothing scanned yet',
      kit: plural(kitN, 'piece') + ' of cookware', kitSub: KIT.filter(k => s.kit[k]).slice(0, 4).map(cap).join(', ') + (kitN > 4 ? '…' : ''),
      macro: s.macroOn ? s.goals.kcal + ' kcal a day' : 'Macros off', macroSub: s.macroOn ? 'Protein ' + s.goals.p + ' g · Carbs ' + s.goals.c + ' g · Fat ' + s.goals.f + ' g' : 'Turn them on any time in Settings',
      recipes: plural(list.length, 'recipe'), recipeSub: list.slice(0, 3).map(r => r.name).join(', ') + (list.length > 3 ? '…' : '') || 'None yet',
      sent: !!s.sent, canOpen: !s.sent, canChange: !s.sent && !s.skipped, open: s.skipped ? () => this.setState({ sent: true }) : this.finish, again: this.again,
      keys: s.skipped ? [{ k: 'introDone', v: 'true, and nothing else, so the app keeps what it has' }] : [['stock', plural(out.stock.length, 'food')], ['cookware', plural(kitN, 'piece') + ' ticked'], ['macroOn', String(out.macroOn)],
        ['goals', out.goals.kcal + ' kcal, P ' + out.goals.p + ' C ' + out.goals.c + ' F ' + out.goals.f], ['saved', plural(out.saved.length, 'name')], ['imported', plural(out.imported.length, 'recipe')]]
        .map(([k, v]) => ({ k, v })) };
    if (s.skipped) dn.canChange = false;

    const nav = s.step === 'hello' ? { next: this.next, nextText: 'Start' }
      : s.step === 'kitchen' ? { next: this.next, nextText: nFood ? 'Next · ' + plural(nFood, 'food') : 'Skip this step' }
      : s.step === 'macros' ? { next: this.next, nextText: 'Next' }
      : s.step === 'recipes' ? { next: this.next, nextText: list.length ? 'Finish · ' + plural(list.length, 'recipe') : 'Finish' }
      : { next: this.finish, nextText: 'Open my kitchen' };

    return { sh, is, prog, anim, nav, kt, mm, rc, dn, mockOn, back: this.back, skipAll: this.skipAll, keepFocus: e => e.preventDefault(),
      wide: { style: { width: '100%' } }, motionAttr: red ? 'reduced' : undefined };
  }
}
