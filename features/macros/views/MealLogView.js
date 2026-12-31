/* MealLogView «V» · diagram V2 · feature: macros · status: built */
import { View } from '../../../core/base/View.js';
import { h } from '../../../core/dom.js';
import { PanPan } from '../../../design-system/components/index.js';
import { StepRow } from './parts/StepRow.js';
import { keepFocus } from './parts/keep-focus.js';

/** The Type card's numbers: [field, what follows it, its accessible name] */
const NUMBERS = [['energyKcal', 'kcal', 'Calories'], ['proteinGrams', 'g protein', 'Protein, grams'], ['carbohydrateGrams', 'g carbs', 'Carbs, grams'], ['fatGrams', 'g fat', 'Fat, grams']];

/** The longest name and number that can be typed */
const MOST_NAME = 60;
const MOST_DIGITS = 8;

/**
 * Links on the diagram:
 *   ───> MacroController (association) logs edits and deletes
 *
 * The middle of My Macros: Search, Type and Scan, the one card that is open under them, and what was eaten. MacroDashboardView makes it.
 * It keeps which of Search and Type is open; the food about to be added is the controller's.
 *
 * The extra argument is not on V4 (a change for the team to agree):
 *   showEntryEditor's scene            { addTo ('today'), rows, adding, actions }. rows: entryRow() and canLess, canMore. adding: a food is about to be added
 *   showPortionPicker, showMacroPreview   aboutScene()
 *   actions   search(text), pick(itemId), read(typed), type(food), scan(), lessOfIt(), moreOfIt(), drop(), add(), toggle(entryId), less(entryId),
 *             more(entryId), remove(entryId)
 */
export class MealLogView extends View {
  #scene = null;
  #buttons = null;
  #eaten = null;
  /** The open card: { kind: 'search' | 'type' | 'about', el, ... } */
  #card = null;

  render() {
    const pill = (icon, text, label, onClick, pressed) => h('button', { type: 'button', class: 'pp-pill-button', 'aria-label': label, 'aria-pressed': pressed, onClick },
      PanPan.Emoji({ name: icon, size: 24, alt: '' }), h('span', {}, text));
    this.#buttons = {
      search: pill('search', 'Search', 'Search for a food', () => this.#toggle('search'), false),
      type: pill('list', 'Type', 'Type in a food and its macros', () => this.#toggle('type'), false),
    };
    this.#eaten = h('div');
    this.el = h('div', { class: 'pp-meal-log' },
      h('div', { class: 'pp-add-row', role: 'group', 'aria-label': 'Add food' }, this.#buttons.search, this.#buttons.type,
        pill('camera', 'Scan', 'Scan a food label', () => {
          this.#close();
          this.#scene?.actions.scan();
        })),
      h('section', { class: 'pp-card pp-pad pp-eaten' }, h('div', { class: 'pp-shine-line' }), h('h2', { class: 'section-heading' }, 'Eaten'), this.#eaten));
    return this.el;
  }

  /** +showFoodSearch(List<FoodItem> results) void · the foods that match what was typed, best first and highlighted */
  showFoodSearch(results) {
    this.#card?.results?.replaceChildren(...results.map(({ itemId, icon, label }, i) => h('button', {
      type: 'button', class: ['pp-suggest', i === 0 && 'is-top'], 'aria-label': `Log ${label}`,
      onMousedown: (event) => event.preventDefault(), // keeps the phone's keyboard up until the food is picked
      onClick: () => this.#pick(itemId),
    }, PanPan.Emoji({ name: icon, size: 26, alt: '' }), h('span', {}, label))));
  }

  /** +showPortionPicker(String unit) void · the food about to be added, and how much of it */
  showPortionPicker(unit, { icon, name, per, mock, amount, canLess }) {
    if (!this.el) return;
    if (this.#card?.kind !== 'about' || this.#card.name !== name) {
      const parts = { per: h('span', { class: 'caption pp-muted' }), step: h('div'), total: h('div', { class: 'caption pp-log-total' }) };
      this.#open('about', `Log ${name}`, parts, [
        h('div', { class: 'pp-log-food' }, PanPan.Emoji({ name: icon, size: 44, alt: '' }),
          h('div', { class: 'pp-log-names' }, h('div', { class: 'section-heading pp-ellipsis' }, name),
            h('div', { class: 'pp-log-per' }, parts.per, mock ? h('span', { class: 'pp-mock' }, 'Mock') : null))),
        parts.step, parts.total,
        this.#choice(() => this.#scene.actions.drop(), () => this.#scene.actions.add()),
      ]);
      this.#card.name = name;
    }
    const { actions } = this.#scene;
    this.#card.per.textContent = per;
    keepFocus(this.#card.step, () => this.#card.step.replaceChildren(StepRow({
      label: 'How much', name: 'How much you had', text: amount, key: 'about',
      less: { label: 'Less', off: !canLess, onClick: actions.lessOfIt }, more: { label: 'More', onClick: actions.moreOfIt },
    })));
  }

  /** +showMacroPreview(MacroEstimate estimate) void · what that much of it holds */
  showMacroPreview(estimate, { total }) {
    if (this.#card?.kind === 'about') this.#card.total.textContent = total;
  }

  /** +showEntryEditor(MealLogEntry entry) void · everything eaten that day, with "How much" open under this entry (null: under none) */
  showEntryEditor(entry, scene) {
    if (!this.el) return;
    this.#scene = scene;
    const { rows, adding, addTo } = scene;
    if (!adding && this.#card?.kind === 'about') this.#close();
    if (this.#card?.add) this.#card.add.textContent = `Add to ${addTo}`;
    keepFocus(this.#eaten, () => this.#eaten.replaceChildren(...(rows.length
      ? rows.map((row) => this.#row(row, row.entryId === entry?.entryId))
      : [h('div', { class: 'body pp-muted pp-eaten-none' }, 'Nothing yet. Search, type or scan a food, drag one onto the plate, or finish a recipe.')])));
  }

  /** +showMissingNutritionPrompt(List<String> missingInputs) void · nobody knows what this food holds, or its label left something out */
  showMissingNutritionPrompt(missingInputs) {
    if (this.#card?.kind !== 'about') return;
    const left = NUMBERS.filter(([field]) => missingInputs.includes(field)).map(([, , label]) => label.split(',')[0].toLowerCase());
    this.#card.per.textContent = left.length ? `The label doesn’t say its ${left.join(', ')}` : 'PanPan doesn’t know its macros, so they won’t count';
  }

  #row({ entryId, icon, name, amount, meta, kcal, time, canLess, canMore }, open) {
    const { actions } = this.#scene;
    return h('div', { class: 'pp-meal-item' },
      h('div', { class: 'pp-meal-row' },
        h('button', {
          type: 'button', class: 'pp-meal-open', 'aria-expanded': open, 'aria-label': `${name}, ${amount}${open ? '. Close' : '. Change how much'}`,
          'data-key': `open-${entryId}`, onClick: () => actions.toggle(entryId),
        }, PanPan.Emoji({ name: icon, size: 32, alt: '' }),
        h('span', { class: 'pp-meal-names' }, h('span', { class: 'body pp-ellipsis' }, name), h('span', { class: 'caption pp-muted pp-ellipsis' }, meta)),
        h('span', { class: 'pp-meal-kcal' }, h('span', { class: 'caption' }, kcal), h('span', { class: 'caption pp-muted' }, time))),
        h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': `Remove ${name}`, 'data-key': `remove-${entryId}`, onClick: () => actions.remove(entryId) }, '✕')),
      open ? StepRow({
        label: 'How much', name: 'How much you had', text: amount, key: entryId,
        less: { label: 'Less', off: !canLess, onClick: () => actions.less(entryId) }, more: { label: 'More', off: !canMore, onClick: () => actions.more(entryId) },
      }) : null);
  }

  /** Search and Type open and close their own card, and close each other's. The food about to be added goes too */
  #toggle(kind) {
    const wasOpen = this.#card?.kind === kind;
    if (this.#card?.kind === 'about') this.#scene?.actions.drop();
    this.#close();
    if (wasOpen || !this.#scene) return;
    if (kind === 'search') this.#openSearch();
    else this.#openType();
    this.#buttons[kind].setAttribute('aria-pressed', 'true');
  }

  #openSearch() {
    const results = h('div', { class: 'pp-suggest-row', role: 'group', 'aria-label': 'Suggestions' });
    const input = PanPan.TextInput({
      placeholder: 'Search food', 'aria-label': 'Search food to log', autocomplete: 'off', enterkeyhint: 'done',
      onInput: () => this.showFoodSearch(this.#scene.actions.search(input.value)),
      onKeydown: (event) => {
        const [first] = this.#scene.actions.search(input.value);
        if (event.key === 'Enter' && first) this.#pick(first.itemId);
      },
    });
    this.#open('search', 'Search for a food', { results }, [input, results]);
    input.focus();
  }

  #openType() {
    const name = PanPan.TextInput({ placeholder: 'What did you eat?', 'aria-label': 'Food name', autocomplete: 'off', maxlength: MOST_NAME, onInput: () => check() });
    // Text, not type="number": that drops a number typed with a comma
    const numbers = NUMBERS.map(([field, unit, label]) => ({ field, unit, input: PanPan.TextInput({ inputmode: 'decimal', placeholder: '0', autocomplete: 'off', maxlength: MOST_DIGITS, 'aria-label': label, className: 'pp-num-input', onInput: () => check() }) }));
    const typed = () => this.#scene.actions.read({ name: name.value, ...Object.fromEntries(numbers.map(({ field, input }) => [field, input.value])) });
    let saving = false; // a second tap must not add it twice
    const choice = this.#choice(() => this.#close(), async () => {
      const food = typed();
      if (!food.ready || saving) return;
      const { el } = this.#card;
      saving = true;
      try {
        await this.#scene.actions.type(food);
      } finally {
        saving = false; // not saved: what was typed is still there, to try again
      }
      if (this.#card?.el === el) this.#close();
    });
    const check = () => { this.#card.add.disabled = !typed().ready; };
    this.#open('type', 'Type in a food', {}, [
      name, h('div', { class: 'pp-num-grid' }, numbers.map(({ unit, input }) => h('label', { class: 'pp-num' }, input, h('span', { class: 'caption pp-muted' }, unit)))), choice,
    ]);
    check();
    name.focus();
  }

  /** "Not now" and "Add to today" */
  #choice(onNo, onAdd) {
    return h('div', { class: 'pp-log-choice' },
      h('button', { type: 'button', class: 'pp-pill-button', onClick: onNo }, 'Not now'),
      h('button', { type: 'button', class: 'pp-pill-button pp-log-add', onClick: onAdd }, `Add to ${this.#scene.addTo}`));
  }

  /** Put a card under the three buttons, in place of the one that is open */
  #open(kind, label, parts, children) {
    this.#close();
    const el = h('section', { class: 'pp-card pp-pad pp-log-card', 'aria-label': label }, h('div', { class: 'pp-shine-line' }), children);
    this.#card = { ...parts, kind, el, add: el.querySelector('.pp-log-add') };
    this.el.firstElementChild.after(el);
  }

  #close() {
    this.#card?.el.remove();
    this.#card = null;
    for (const button of Object.values(this.#buttons)) button.setAttribute('aria-pressed', 'false');
  }

  #pick(itemId) {
    this.#close();
    this.#scene.actions.pick(itemId);
  }
}
