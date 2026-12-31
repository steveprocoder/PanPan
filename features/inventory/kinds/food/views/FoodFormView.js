/* FoodFormView «V» · diagram V4 · feature: inventory/food · status: stub */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { editMode } from './parts/edit-mode.js';
import { placeText } from './parts/kitchen-layout.js';

/**
 * Diagram: (V4: renamed from InventoryView)
 * Links on the diagram:
 *   ───> InventoryController (association) edits stock
 *
 * Add or edit food: search for a food (adding only), then its amount, use-by date and whether it is opened.
 * Built: showAddItemForm, showEditForm, showValidationErrors (Phase 2, Part B). No prototype screen uses showItems or confirmRemoval.
 *
 * form: the last argument of both show...Form methods, not on diagram V4 (a change for the team to agree). InventoryController
 * makes it (kinds/food/services/food-form.js). It holds what is being typed; the view draws form.state() after every tap.
 */
export class FoodFormView extends View {
  #form = null;
  #batch = null;
  #body = null;
  #fields = null;
  #errors = null;
  #save = null;
  #saving = false;

  render() {
    this.#body = h('div', { class: 'pp-screen-body' });
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Add or edit food' },
      h('div', { class: 'pp-screen-head' },
        PanPan.BackButton({ onClick: () => {
          editMode.stop(); // as the prototype: Back also leaves Edit mode; Save and Move stay in it
          router.back();
        } }),
        h('div', { class: 'pp-screen-title' })),
      this.#body);
    return this.el;
  }

  /** +showItems(List<FoodBatch> batches) void */
  showItems(batches) {
    throw new Error('Not built yet: FoodFormView.showItems');
  }

  /** +showAddItemForm() void · search first; the rest shows once a food is picked */
  showAddItemForm(form) {
    this.#start(form, null);
    const suggestions = h('div', { class: 'pp-suggest-row', role: 'group', 'aria-label': 'Suggestions' });
    const none = h('div', { class: 'caption pp-muted', role: 'status' });
    const pick = (itemId) => {
      form.pick(itemId);
      search.remove();
      this.#showErrors([]);
      this.#showFields();
      this.#fields.name.focus();
    };
    const input = PanPan.TextInput({
      placeholder: 'Search food', 'aria-label': 'Search food to add', autocomplete: 'off', enterkeyhint: 'done',
      onInput: () => {
        const found = form.search(input.value);
        suggestions.replaceChildren(...found.map(({ itemId, icon, label }, i) => h('button', {
          type: 'button', class: ['pp-suggest', i === 0 && 'is-top'], 'aria-label': 'Add ' + label,
          onMousedown: (e) => e.preventDefault(), // keeps the phone's keyboard up until the food is picked
          onClick: () => pick(itemId),
        }, PanPan.Emoji({ name: icon, size: 26, alt: '' }), h('span', {}, label))));
        none.textContent = input.value.trim() && !found.length ? 'PanPan doesn’t know that food. Try another word' : '';
      },
      onKeydown: (e) => {
        const [first] = form.search(input.value);
        if (e.key === 'Enter' && first) pick(first.itemId);
      },
    });
    const search = h('section', { class: 'pp-card pp-pad pp-food-form' }, h('div', { class: 'pp-shine-line' }), input, suggestions, none);
    this.#body.prepend(search);
  }

  /** +showEditForm(FoodBatch batch) void */
  showEditForm(batch, form) {
    this.#start(form, batch);
    this.#showFields();
  }

  /** +showValidationErrors(List<String> errors) void · what to put right before it can be saved */
  showValidationErrors(errors) {
    this.#showErrors(errors);
  }

  /** +confirmRemoval(FoodBatch batch) void */
  confirmRemoval(batch) {
    throw new Error('Not built yet: FoodFormView.confirmRemoval');
  }

  /** The title, the place for problems and the Add or Save button, which waits for a food */
  #start(form, batch) {
    this.#form = form;
    this.#batch = batch;
    this.#saving = false;
    const { title, saveText, chosen } = form.state();
    this.el.querySelector('.pp-screen-title').replaceChildren(PanPan.TitlePill({ children: title }));
    this.#errors = h('div', { class: 'pp-food-form-errors', role: 'alert' });
    this.#save = PanPan.PrimaryButton({
      className: 'pp-food-form-save', disabled: !chosen, onClick: () => this.#saveFood(),
      children: [PanPan.Emoji({ name: 'done', size: 26, alt: '' }), h('span', {}, saveText)],
    });
    this.#body.replaceChildren(this.#errors, this.#save);
  }

  #showErrors(errors) {
    this.#errors?.replaceChildren(...errors.map((error) => h('div', { class: 'pp-warn' }, h('span', { class: 'pp-badge', 'aria-hidden': true }, '!'), error)));
  }

  /** The chosen food: name and place, the two steppers, the Opened switch, and Move and Macros */
  #showFields() {
    const form = this.#form;
    const { icon, canMove, canMacros, packs = [] } = form.state();
    const act = (change) => () => {
      change();
      this.#refresh();
    };
    const stepper = (label, less, more, onLess, onMore) => {
      const value = h('span', { class: 'pp-step-val body', 'aria-live': 'polite' });
      const down = h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': less, onClick: act(onLess) }, '−');
      const up = h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': more, onClick: act(onMore) }, '+');
      return { value, down, row: h('div', { class: 'pp-step-row', role: 'group', 'aria-label': label }, h('span', { class: 'pp-step-label body' }, label), down, value, up) };
    };
    const amount = stepper('Amount', 'Less', 'More', form.less, form.more);
    const when = stepper('Use by', 'A day sooner', 'A day later', form.sooner, form.later);
    const opened = h('button', { type: 'button', role: 'switch', class: 'pp-switch', 'aria-label': 'Opened', onClick: act(form.toggleOpened) },
      h('span', { class: 'pp-switch-knob', 'aria-hidden': true }));
    const name = h('h2', { class: 'section-heading pp-ellipsis', tabindex: -1 });
    const where = h('div', { class: 'caption pp-muted' });
    const others = packs.map(({ batchId, label, isThis }) => h('button', {
      type: 'button', class: ['pp-chip pp-filter', isThis && 'is-on'], 'aria-pressed': isThis, onClick: () => { if (!isThis) form.openPack(batchId); },
    }, label));
    this.#fields = { amount, when, opened, name, where, others: others.filter((chip, i) => !packs[i].isThis) };
    this.#errors.before(h('section', { class: 'pp-card pp-pad pp-food-form' },
      h('div', { class: 'pp-shine-line' }),
      h('div', { class: 'pp-food-form-head' }, PanPan.Emoji({ name: icon, size: 48, alt: '' }), h('div', { class: 'pp-food-form-names' }, name, where)),
      others.length ? h('div', { class: 'pp-filter-row pp-food-packs', role: 'group', 'aria-label': 'Which pack' }, others) : null,
      h('div', {}, amount.row, when.row, h('div', { class: 'pp-step-row' }, h('span', { class: 'pp-step-label body' }, 'Opened'), opened)),
      canMove || canMacros ? h('div', { class: 'pp-food-form-more' },
        canMove ? h('button', { type: 'button', class: 'pp-pill-button', onClick: () => this.#move() }, 'Move') : null,
        canMacros ? h('button', { type: 'button', class: 'pp-pill-button', onClick: () => router.go('macroedit', { itemId: form.values().itemId }) }, PanPan.Emoji({ name: 'macros', size: 22, alt: '' }), 'Macros') : null) : null));
    this.#refresh();
  }

  #refresh() {
    const state = this.#form.state();
    const { amount, when, opened, name, where, others } = this.#fields;
    for (const chip of others) chip.disabled = state.changed; // Save this one first, so what was changed isn't lost
    name.textContent = state.name;
    where.textContent = placeText(state.locationId, state.places);
    amount.value.textContent = state.amount;
    amount.down.disabled = !state.canLess;
    this.#save.disabled = this.#saving || !state.canSave;
    this.#save.querySelector('span:last-child').textContent = state.saveText;
    when.value.textContent = state.when;
    when.down.disabled = !state.canSooner;
    opened.setAttribute('aria-checked', String(state.opened));
  }

  /** Back to the cupboard, in Edit mode, with this food picked to move. Nothing else typed here is saved (as the prototype) */
  #move() {
    editMode.startMoving(this.#form.state().tileId);
    router.back();
  }

  async #saveFood() {
    const { itemId, amount, bestBefore, locationId, opened } = this.#form.values();
    this.#saving = this.#save.disabled = true; // a second tap must not add it twice
    let saved = false;
    try {
      saved = this.#batch
        ? await this.controller.editBatch(Object.assign(this.#batch, { amount, bestBeforeDate: bestBefore, opened }))
        : await this.controller.addItem(itemId, amount, bestBefore, locationId, opened);
    } finally {
      this.#saving = this.#save.disabled = saved;
    }
    if (saved) await router.back();
  }
}
