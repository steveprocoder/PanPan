/* LabelReviewView «V» · diagram V3 · feature: ocr/nutrition-label · status: built */
import { View } from '../../../../../core/base/View.js';
import { h } from '../../../../../core/dom.js';
import { router } from '../../../../../core/router.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { StepRow, keepFocus } from '../../../../macros/index.js';

/**
 * Diagram: (new in V3)
 * Links on the diagram:
 *   ───> LabelScanController (association) reviews and confirms
 *
 * Food macros: a food, its portion and what it holds, each with − and +, then Use database values, Scan label and Save.
 * The second argument of showValues and showServingSize is not on V4 (a change for the team to agree): what food-numbers.js's numbersScene gives,
 * and actions { portion(by), value(field, by), reset(), scan(), save() }.
 */
export class LabelReviewView extends View {
  #parts = null;
  #actions = null;

  render() {
    const parts = {
      icon: h('span'), name: h('h2', { class: 'section-heading pp-ellipsis' }), mock: h('span', { class: 'pp-mock', hidden: true }, 'Mock'),
      sub: h('div', { class: 'caption pp-muted' }), missing: h('div', { class: 'pp-warn', role: 'status', hidden: true }),
      label: h('span', { role: 'status', class: 'pp-chip pp-from-label' }, PanPan.Emoji({ name: 'camera', size: 18, alt: '' }), 'Read from the label'),
      portion: h('div'), rows: h('div'),
    };
    this.#parts = parts;
    const button = (icon, label, action) => h('div', { class: 'pp-receipt-action' },
      PanPan.PrimaryButton({ onClick: () => this.#actions?.[action](), children: [PanPan.Emoji({ name: icon, size: 24, alt: '' }), h('span', {}, label)] }));
    this.el = h('div', { class: 'pp-screen', 'data-screen-label': 'Food macros' },
      h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: () => router.back() }),
        h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Food macros' }))),
      h('div', { class: 'pp-screen-body' },
        h('section', { class: 'pp-card pp-pad pp-food-form' }, h('div', { class: 'pp-shine-line' }),
          h('div', { class: 'pp-food-form-head' }, parts.icon, h('div', { class: 'pp-food-form-names' }, h('div', { class: 'pp-food-name' }, parts.name, parts.mock), parts.sub)),
          parts.label, parts.missing, h('div', { class: 'pp-food-numbers' }, parts.portion, parts.rows),
          h('button', { type: 'button', class: 'pp-pill-button pp-food-reset', onClick: () => this.#actions?.reset() }, 'Use database values')),
        h('div', { class: 'pp-receipt-actions' }, button('camera', 'Scan label', 'scan'), button('done', 'Save', 'save'))));
    return this.el;
  }

  /** +showValues(NutritionProfile profile) void · the food, where its numbers are from, and the four of them for one portion */
  showValues(profile, { icon, name, sub, mock, fromLabel, rows, actions }) {
    if (!this.el) return;
    this.#actions = actions;
    const { icon: picture, name: title, mock: chip, sub: from, label, rows: list } = this.#parts;
    if (title.textContent !== name) picture.replaceChildren(PanPan.Emoji({ name: icon, size: 48, alt: '' }));
    title.textContent = name;
    from.textContent = sub;
    chip.hidden = !mock;
    label.hidden = !fromLabel;
    keepFocus(list, () => list.replaceChildren(...rows.map((row) => StepRow({
      label: row.label, text: row.text, key: row.field,
      less: { label: `${row.label} down`, off: !row.canLess, onClick: () => actions.value(row.field, -1) }, more: { label: `${row.label} up`, onClick: () => actions.value(row.field, 1) },
    }))));
  }

  /** +showServingSize(float grams) void · the portion the numbers are for */
  showServingSize(grams, { text, canLess, canMore }) {
    if (!this.el) return;
    const { portion } = this.#parts;
    keepFocus(portion, () => portion.replaceChildren(StepRow({
      label: 'Portion', name: 'Portion size', text, key: 'portion',
      less: { label: 'Smaller portion', off: !canLess, onClick: () => this.#actions.portion(-1) }, more: { label: 'Bigger portion', off: !canMore, onClick: () => this.#actions.portion(1) },
    })));
  }

  /** +highlightMissingValues(List<String> fields) void · what the label or the food database doesn't say. Its row shows a dash */
  highlightMissingValues(fields) {
    if (!this.el) return;
    const { missing } = this.#parts;
    missing.hidden = !fields.length;
    missing.replaceChildren(h('span', { class: 'pp-badge', 'aria-hidden': true }, '!'), 'Some numbers are missing. Add them if you know them');
  }
}
