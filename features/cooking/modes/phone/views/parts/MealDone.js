/* Helper, not on class diagram · Meal done: "Enjoy!", how much you ate with its macros, where the rest is kept as meal prep, and once it is logged the way Home or to My Macros (the prototype's ml) */
import { h } from '../../../../../../core/dom.js';
import { router } from '../../../../../../core/router.js';
import { PanPan } from '../../../../../../design-system/components/index.js';
import { StepRow, estimateText, keepFocus, portionsText, showLogMessage } from '../../../../../macros/index.js';

const STEP = 0.5;
/** Where the rest can go, and how long it keeps there */
const WHERE = [
  { place: 'fridge', icon: 'fridge', label: 'Fridge', keeps: '3 days' },
  { place: 'freezer', icon: 'freezer', label: 'Freezer', keeps: '1 month' },
  { place: 'none', icon: 'bin', label: 'Don’t keep', keeps: '' },
];

/**
 * MealDone({ session, tookFood, keepRest, macros, onSaved }) → { children, focus(), saved() }
 *   session    the finished CookingSession
 *   tookFood   false when nothing came out of the kitchen: none of it was there, or the recipe gives no amounts
 *   macros     a MacroController: it says what a portion holds (nothing while macro tracking is off) and logs what was eaten
 *   keepRest(portions, place)   makes the tubs in the 'fridge' or 'freezer' and gives how many
 *   onSaved()  it is logged and the rest is kept, or there was nothing to do. saved() then shows the card that says so
 */
export function MealDone({ session, tookFood = true, keepRest, macros, onSaved }) {
  let ate = Math.min(1, session.servings);
  let tracking = false;
  let saving = false;
  let logged = false;
  let place = 'fridge';
  let tubs = 0;
  let turn = 0; // the macros of an amount you have already changed again aren't shown

  const step = h('div');
  const line = h('div', { class: 'caption pp-meal-line' });
  const notice = h('div', { class: 'caption pp-muted' });
  const saveText = h('span', {}, 'Done');
  const save = PanPan.PrimaryButton({ className: 'pp-meal-save', onClick: onSave, children: [PanPan.Emoji({ name: 'done', size: 26, alt: '' }), saveText] });
  const card = h('section', { class: 'pp-card pp-pad pp-meal-card' }, h('div', { class: 'pp-shine-line' }), h('h2', { class: 'section-heading' }, 'How much did you eat?'), step);
  const choices = WHERE.map((where) => h('button', { type: 'button', role: 'radio', class: 'pp-choice', onClick: () => { place = where.place; draw(); } },
    PanPan.Emoji({ name: where.icon, size: 28, alt: '' }), h('span', { class: 'caption pp-meal-place' }, where.label), h('span', { class: 'caption pp-muted' }, where.keeps)));
  const leftText = h('div', { class: 'caption pp-muted' });
  const prep = h('section', { class: 'pp-card pp-pad pp-meal-prep' }, h('div', { class: 'pp-shine-line' }),
    h('div', { class: 'pp-meal-prep-head' }, PanPan.Emoji({ name: 'tub', size: 48, alt: '' }), h('div', {}, h('h2', { class: 'section-heading' }, 'Meal prep'), leftText)),
    h('div', { class: 'pp-meal-where', role: 'radiogroup', 'aria-label': 'Where the meal prep goes' }, choices));
  const end = h('div', { class: 'pp-meal-end' }, save);

  const left = () => session.servings - ate;

  function draw() {
    const locked = saving || logged; // once it is logged, only where the rest goes can still change
    keepFocus(step, () => step.replaceChildren(StepRow({
      label: `You made ${portionsText(session.servings)}`, name: 'How much you ate', quiet: true, text: ate ? portionsText(ate) : 'None', key: 'ate',
      less: { label: 'Less', off: locked || ate <= 0, onClick: () => change(-STEP) }, more: { label: 'More', off: locked || ate >= session.servings, onClick: () => change(STEP) },
    })));
    saveText.textContent = tracking && ate && !logged ? 'Log it' : 'Done';
    prep.hidden = !left();
    leftText.textContent = `${portionsText(left())} left. Keep ${left() <= 1 ? 'it' : 'them'} as meal prep?`;
    choices.forEach((choice, i) => {
      const on = WHERE[i].place === place;
      choice.classList.toggle('is-selected', on);
      choice.setAttribute('aria-checked', String(on));
      choice.disabled = saving;
    });
  }

  function change(by) {
    ate = Math.max(0, Math.min(session.servings, ate + by));
    draw();
    return showMacros();
  }

  /** What that much holds. Nothing for none of it, or while macro tracking is off */
  async function showMacros() {
    turn += 1;
    const mine = turn;
    const estimate = await macros.previewRecipePortion(session.recipe, ate);
    if (mine !== turn) return;
    tracking = Boolean(estimate);
    const text = tracking && ate ? estimateText(estimate) : {};
    for (const [el, says] of [[line, text.line], [notice, text.note]]) {
      el.textContent = says ?? '';
      if (says) card.append(el);
      else el.remove();
    }
    draw();
  }

  async function onSave() {
    if (saving) return;
    saving = true;
    draw();
    try {
      if (ate && !logged) logged = Boolean(await macros.logCookedPortion(session, ate));
      if (left() && place !== 'none') tubs = await keepRest(left(), place);
    } catch (error) {
      saving = false;
      draw();
      throw error;
    }
    if (logged) showLogMessage(card, macros.message);
    onSaved();
  }

  const half = (icon, label, onClick) => h('div', { class: 'pp-receipt-action' }, PanPan.PrimaryButton({ onClick, children: [PanPan.Emoji({ name: icon, size: 24, alt: '' }), h('span', {}, label)] }));

  draw();
  showMacros();
  return {
    children: [
      h('div', { class: 'pp-meal-enjoy' }, PanPan.Emoji({ name: 'done', size: 56, alt: '' }), h('div', { class: 'section-heading' }, 'Enjoy!'),
        h('div', { class: 'body pp-muted pp-meal-words' }, tookFood ? 'What you used has come out of your kitchen.' : 'Nothing came out of your kitchen.')),
      card, prep, end,
    ],
    focus: () => save.focus(),
    saved() {
      prep.remove();
      const says = [logged && `Logged ${portionsText(ate)} on today’s macros.`,
        tubs && `${tubs} ${tubs === 1 ? 'tub' : 'tubs'} of meal prep in the ${place}, good for ${place === 'freezer' ? 'a month' : '3 days'}.`].filter(Boolean);
      const home = half('kitchen', 'Home', () => router.backTo('home'));
      end.replaceChildren(
        h('div', { role: 'status', class: 'pp-card pp-pad pp-meal-saved' }, h('div', { class: 'pp-shine-line' }), PanPan.Emoji({ name: tubs ? 'tub' : 'macros', size: 40, alt: '' }),
          h('div', { class: 'body' }, says.join(' ') || 'All done.')),
        h('div', { class: 'pp-receipt-actions' }, home, tracking || logged ? half('macros', 'My Macros', () => router.go('macros', {}, { above: 'home' })) : null));
      home.querySelector('button').focus();
    },
  };
}
