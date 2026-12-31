/* Helper, not on class diagram · draws Check recipe: where it is from, its name, people and time, ingredients, method, who can see it, and Save (the prototype's draft screen) */
import { h } from '../../../../../../core/dom.js';
import { PanPan } from '../../../../../../design-system/components/index.js';
import { NAME_MAX, STEP_MAX, TITLE_MAX } from '../../services/recipe-draft.js';

const icon = (name, size) => PanPan.Emoji({ name, size, alt: '' });
const card = (...children) => h('section', { class: 'pp-card pp-pad pp-draft-card' }, h('div', { class: 'pp-shine-line' }), ...children);

/**
 * RecipeEditor(scene) → { els, update(scene), missing(count), explain(), progress(stage), fail(reason), start() }
 * The scene is ReelImportController's. While its link is being read (scene.reading) only where it is from and the stage show. Text boxes are built once and keep what is typed in them.
 */
export function RecipeEditor(first) {
  let scene = first;
  const act = (name, ...args) => scene.actions[name](...args);

  /* Where it is from, its name, how many people and how long */
  const source = h('div', { class: 'pp-draft-source' }, icon(scene.from?.icon ?? 'list', 24), h('span', { class: 'caption pp-muted' }, scene.from ? `From ${scene.from.name}` : 'Typed in'),
    scene.link ? h('a', { class: 'pp-pill-button pp-link-button', href: scene.link, target: '_blank', rel: 'noopener noreferrer' }, 'Open it') : null);
  const note = h('p', { class: 'caption', role: 'status', hidden: true });
  const problem = h('div', { class: 'pp-warn', role: 'alert', hidden: true });
  const again = h('button', { type: 'button', class: 'pp-pill-button pp-draft-add', hidden: true, onClick: () => act('read') }, icon('search', 22), 'Read it for me');
  const stop = h('button', { type: 'button', class: 'pp-pill-button pp-draft-add', hidden: true, onClick: () => act('stopReading') }, 'Type it in myself');
  const title = PanPan.TextInput({ value: scene.title, placeholder: 'Recipe name', 'aria-label': 'Recipe name', maxlength: TITLE_MAX, autocomplete: 'off', onInput: () => act('setTitle', title.value) });
  const serves = stepRow('Serves', 'One person fewer', 'One person more', (by) => act('setServes', by));
  const minutes = stepRow('Time', 'Less time', 'More time', (by) => act('setMinutes', by));

  /* Ingredients */
  const count = h('span', { class: 'pp-chip pp-draft-missing', hidden: true });
  const rows = h('div', {});
  const suggestions = h('div', { class: 'pp-suggest-row', role: 'group', 'aria-label': 'Suggestions' });
  const search = PanPan.TextInput({
    placeholder: 'Add an ingredient', 'aria-label': 'Add an ingredient', autocomplete: 'off', enterkeyhint: 'done',
    onInput: () => suggest(), onKeydown: (e) => { if (e.key === 'Enter') suggestions.querySelector('button')?.click(); },
  });

  /* Method */
  const steps = h('div', {});
  const addStep = h('button', { type: 'button', class: 'pp-pill-button pp-draft-add', onClick: () => {
    act('addStep');
    steps.lastElementChild.querySelector('textarea').focus();
  } }, '+ Step');

  /* Who can see it */
  const seen = h('div', { class: 'caption pp-muted' });
  const toggle = h('button', { type: 'button', role: 'switch', class: 'pp-switch', 'aria-label': 'Public', onClick: () => {
    act('setPublic', !scene.isPublic);
    if (scene.isPublic && !scene.name) name.focus();
  } }, h('span', { class: 'pp-switch-knob' }));
  const name = PanPan.TextInput({ value: scene.name, placeholder: 'Your name', 'aria-label': 'Your name, shown on your public recipes', maxlength: NAME_MAX, autocomplete: 'nickname', onInput: () => act('setName', name.value) });
  const nameBox = h('div', { class: 'pp-draft-name' }, name, h('div', { class: 'caption pp-muted' }, 'Shown on all your public recipes'));

  const save = PanPan.PrimaryButton({ className: 'pp-draft-save', onClick: () => act('save'), children: [icon('done', 26), h('span', {}, 'Save recipe')] });
  const why = h('div', { class: 'caption pp-muted pp-draft-why', role: 'status' });
  const bin = h('button', { type: 'button', class: 'pp-pill-button pp-draft-bin', onClick: () => ask(bin, 'Delete this recipe for good?', 'Yes, delete', () => act('remove'), 'Keep it', () => {}) }, icon('bin', 22), 'Delete recipe');

  /** Back, or the title (home: true): what was changed is asked about first */
  const leave = (home) => {
    if (scene.changed) ask(body.firstElementChild, 'Keep your changes?', 'Keep', () => act('keep', home), 'Throw away', () => act('leave', home), true);
    else act('leave', home);
  };
  const back = PanPan.BackButton({ onClick: () => leave(false) });
  const times = h('div', {}, serves.el, minutes.el);
  const body = h('div', { class: 'pp-screen-body' },
    card(source, note, problem, again, stop, title, times),
    card(h('div', { class: 'pp-draft-head' }, h('h2', { class: 'section-heading' }, 'Ingredients'), count), rows, search, suggestions),
    card(h('h2', { class: 'section-heading' }, 'Method'), steps, addStep),
    card(h('div', { class: 'pp-draft-head' }, h('div', { class: 'pp-draft-seen' }, h('div', { class: 'body' }, 'Public'), seen), toggle), nameBox),
    save, why, bin);
  const els = [h('div', { class: 'pp-screen-head' }, back, h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ onClick: () => leave(true), children: scene.link ? 'Check recipe' : scene.stored ? 'Edit recipe' : 'New recipe' }))), body];

  /** One question at a time, beside what was tapped. Tapping outside changes nothing */
  function ask(beside, question, yes, onYes, no, onNo, before = false) {
    body.querySelector('[data-pp-popup]')?.remove();
    const answer = (run) => () => {
      box.remove();
      run();
    };
    const box = h('div', { class: 'pp-confirm pp-draft-ask is-new', role: 'dialog', 'aria-label': question, 'data-pp-popup': true },
      h('span', { class: 'caption' }, question),
      h('button', { type: 'button', class: 'pp-pill-button', onClick: answer(onYes) }, yes),
      h('button', { type: 'button', class: 'pp-pill-button', onClick: answer(onNo) }, no),
      h('button', { type: 'button', hidden: true, tabindex: -1, 'aria-hidden': true, 'data-pp-dismiss': true, onClick: () => box.remove() }));
    if (before) beside.before(box);
    else beside.after(box);
    box.scrollIntoView({ block: 'nearest' });
    box.querySelector('button').focus();
  }

  function suggest() {
    const text = search.value.trim();
    const pick = (label, name, className, run) => h('button', {
      type: 'button', class: ['pp-suggest', className], 'aria-label': `Add ${label}`,
      onMousedown: (e) => e.preventDefault(), // keeps the phone's keyboard up for the next one
      onClick: () => {
        run();
        search.value = '';
        suggest();
        search.focus();
      },
    }, name ? icon(name, 26) : null, h('span', {}, name ? label : `“${label}”`));
    suggestions.replaceChildren(...(text ? [
      ...act('search', text).map((food, i) => pick(food.label, food.icon, i === 0 && 'is-top', () => act('addFood', food.itemId))),
      pick(text, null, 'is-typed', () => act('addTyped', text)),
    ] : []));
  }

  function row({ id, icon: picture, label, counted, missing, atLeast, amount }) {
    const change = (text, sign, by, off) => h('button', { type: 'button', class: 'pp-step-btn', 'data-key': `${id}${sign}`, disabled: off, 'aria-label': `${text} ${label}`, onClick: () => act('changeAmount', id, by) }, sign);
    return h('div', { class: ['pp-draft-row', missing && 'is-missing'] }, icon(picture, 30), h('span', { class: ['body pp-draft-label', counted && 'pp-ellipsis'] }, label),
      counted ? h('span', { class: 'pp-qty', role: 'group', 'aria-label': `How much ${label}` }, change('Less', '−', -1, atLeast), h('span', { class: 'pp-step-val body', 'aria-live': 'polite' }, amount), change('More', '+', 1, false)) : null,
      h('button', { type: 'button', class: 'pp-confirm-btn pp-draft-x', 'aria-label': `Remove ${label}`, onClick: () => act('removeIngredient', id) }, '✕'));
  }

  function stepBox({ id, text }) {
    const box = h('textarea', { class: 'pp-input body pp-draft-text', rows: 2, placeholder: 'What to do', maxlength: STEP_MAX, onInput: () => act('setStep', id, box.value) }, text);
    return h('div', { class: 'pp-draft-step', 'data-step': id }, h('span', { class: 'pp-draft-n', 'aria-hidden': true }), box,
      h('button', { type: 'button', class: 'pp-confirm-btn pp-draft-x', onClick: () => act('moveStepUp', id) }, '↑'),
      h('button', { type: 'button', class: 'pp-confirm-btn pp-draft-x', onClick: () => act('removeStep', id) }, '✕'));
  }

  /** The boxes are moved, not made again, so what is typed stays */
  function showSteps() {
    const there = new Map([...steps.children].map((el) => [el.dataset.step, el]));
    const wanted = scene.steps.map((step) => there.get(step.id) ?? stepBox(step));
    if (wanted.length !== steps.children.length || wanted.some((el, i) => steps.children[i] !== el)) steps.replaceChildren(...wanted);
    wanted.forEach((el, i) => {
      const [up, remove] = el.querySelectorAll('button');
      el.querySelector('.pp-draft-n').textContent = i + 1;
      el.querySelector('textarea').setAttribute('aria-label', `Step ${i + 1}`);
      up.setAttribute('aria-label', `Move step ${i + 1} up`);
      up.disabled = i === 0;
      remove.setAttribute('aria-label', `Remove step ${i + 1}`);
    });
  }

  function update(next) {
    scene = next;
    if (title.value !== scene.title) title.value = scene.title;
    if (scene.note) say(scene.note);
    if (scene.reading) problem.hidden = true;
    again.hidden = !scene.canRead || scene.reading;
    stop.hidden = !scene.reading;
    title.hidden = scene.reading;
    times.hidden = scene.reading;
    [...body.children].slice(1).forEach((part) => { part.hidden = scene.reading; });
    serves.show(scene.serves);
    minutes.show(scene.minutes);
    const held = rows.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    rows.replaceChildren(...scene.rows.map(row));
    if (held) [...rows.querySelectorAll('[data-key]')].find((button) => button.dataset.key === held)?.focus();
    showSteps();
    toggle.setAttribute('aria-checked', String(scene.isPublic));
    seen.textContent = !scene.isPublic ? 'Only you can see it' : scene.demo ? 'With an account, everyone on PanPan could see it' : 'Everyone on PanPan can see it';
    nameBox.hidden = !scene.isPublic;
    save.disabled = scene.saving || Boolean(scene.problem);
    save.querySelector('span').textContent = scene.saving ? 'Saving…' : 'Save recipe';
    why.textContent = scene.problem ?? '';
    why.hidden = !scene.problem || scene.reading;
    bin.hidden = !scene.stored || scene.reading;
  }

  function say(text) {
    note.textContent = text;
    note.hidden = !text;
  }

  return {
    els, update,
    missing(n) {
      count.hidden = !n;
      count.textContent = `? ${n}`;
      count.setAttribute('aria-label', `${n} with no amount`);
    },
    explain() {
      const kept = scene.stored ? 'The link is kept under Mine. ' : '';
      say(`${kept}${scene.demo ? 'With an account, PanPan reads the recipe for you. ' : ''}Open it and type in what it says.`);
    },
    progress: say,
    fail(reason) {
      say(scene.stored && scene.link ? 'The link is kept under Mine. Open it and type in what it says.' : '');
      problem.textContent = reason;
      problem.hidden = false;
    },
    start: () => title.focus(),
  };
}

/** A line with −, the value and +. show({ text, atLeast, atMost }) */
function stepRow(label, less, more, onStep) {
  const button = (text, sign, by) => h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': text, onClick: () => onStep(by) }, sign);
  const [down, up] = [button(less, '−', -1), button(more, '+', 1)];
  const value = h('span', { class: 'pp-step-val body', 'aria-live': 'polite' });
  return {
    el: h('div', { class: 'pp-step-row', role: 'group', 'aria-label': label }, h('span', { class: 'pp-step-label body' }, label), down, value, up),
    show({ text, atLeast, atMost }) {
      value.textContent = text;
      down.disabled = atLeast;
      up.disabled = atMost;
    },
  };
}
