/* Helper, not on class diagram · Meal done: "Enjoy!", how much you ate with its macros, and once it is logged the way Home or to My Macros (the prototype's ml) */
import { h } from '../../../../../../core/dom.js';
import { router } from '../../../../../../core/router.js';
import { PanPan } from '../../../../../../design-system/components/index.js';
import { StepRow, keepFocus, macroLine, portionsText, showLogMessage } from '../../../../../macros/index.js';

const STEP = 0.5;

/**
 * MealDone({ session, macros, onSaved }) → { children, focus(), saved() }
 *   session    the finished CookingSession
 *   macros     a MacroController: it says what a portion holds (nothing while macro tracking is off) and logs what was eaten
 *   onSaved()  it is logged, or there was nothing to log. saved() then shows the card that says so
 */
export function MealDone({ session, macros, onSaved }) {
  let ate = Math.min(1, session.servings);
  let tracking = false;
  let saving = false;
  let logged = false;
  let turn = 0; // the macros of an amount you have already changed again aren't shown

  const step = h('div');
  const line = h('div', { class: 'caption pp-meal-line' });
  const notice = h('div', { class: 'caption pp-muted' });
  const saveText = h('span', {}, 'Done');
  const save = PanPan.PrimaryButton({ className: 'pp-meal-save', onClick: onSave, children: [PanPan.Emoji({ name: 'done', size: 26, alt: '' }), saveText] });
  const card = h('section', { class: 'pp-card pp-pad pp-meal-card' }, h('div', { class: 'pp-shine-line' }), h('h2', { class: 'section-heading' }, 'How much did you eat?'), step);
  const end = h('div', { class: 'pp-meal-end' }, save);

  function draw(locked = saving) {
    keepFocus(step, () => step.replaceChildren(StepRow({
      label: `You made ${portionsText(session.servings)}`, name: 'How much you ate', quiet: true, text: ate ? portionsText(ate) : 'None', key: 'ate',
      less: { label: 'Less', off: locked || ate <= 0, onClick: () => change(-STEP) }, more: { label: 'More', off: locked || ate >= session.servings, onClick: () => change(STEP) },
    })));
    saveText.textContent = tracking && ate ? 'Log it' : 'Done';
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
    line.remove();
    notice.remove();
    if (tracking && ate) {
      line.textContent = macroLine(estimate.getKnownValues());
      card.append(line);
      if (!estimate.isComplete()) {
        notice.textContent = 'Some values are missing, so the real total is higher.';
        card.append(notice);
      }
    }
    draw();
  }

  async function onSave() {
    if (saving) return;
    saving = true;
    draw();
    try {
      logged = ate > 0 && Boolean(await macros.logCookedPortion(session, ate));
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
        h('div', { class: 'body pp-muted pp-meal-words' }, 'What you used has come out of your kitchen.')),
      card, end,
    ],
    focus: () => save.focus(),
    saved() {
      const home = half('kitchen', 'Home', () => router.backTo('home'));
      end.replaceChildren(
        h('div', { role: 'status', class: 'pp-card pp-pad pp-meal-saved' }, h('div', { class: 'pp-shine-line' }), PanPan.Emoji({ name: 'macros', size: 40, alt: '' }),
          h('div', { class: 'body' }, logged ? `Logged ${portionsText(ate)} on today’s macros.` : 'All done.')),
        h('div', { class: 'pp-receipt-actions' }, home, tracking || logged ? half('macros', 'My Macros', () => router.go('macros', {}, { above: 'home' })) : null));
      home.querySelector('button').focus();
    },
  };
}
