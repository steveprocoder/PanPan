# Component catalogue

The 15 PanPan components, ported from the prototype's React components in `_reference/prototype/ds/bundle.js`. Each is a function `(props) → HTMLElement` that outputs the same elements, class names and attributes as the React version, so `panpan.css` styles it unchanged. `design-system/specimen.html` shows every one in every state.

**Import** only from `design-system/components/index.js`:

```js
import { PanPan } from '../../../design-system/components/index.js';
const button = PanPan.PrimaryButton({ onClick: () => controller.addFood(), children: 'Add food' });
```

**Props, as in React.** `children` takes text, a node, or an array of them. Props a component doesn't use go onto its main element, so `onClick`, `disabled`, `aria-label`, `style` (layout numbers or `var(--token)` only) and `data-*` work as you'd expect. `defaultChecked` and `defaultValue` still work. Components hold no app data: they show what they are given and call the callbacks they are given.

## Components

| Component | File | Props | Root element |
|---|---|---|---|
| PrimaryButton | `design-system/components/PrimaryButton.js` | `children`, `pressed`, `className`, any button prop | `button.pp-button.pp-press.pp-shine.pp-fit.button-label` (+ `is-pressed`) |
| TitlePill | `design-system/components/TitlePill.js` | `children`, `className`, `onClick` (instead of going Home) | `div.pp-title-row > h1.pp-title-heading > button.pp-title.pp-press.pp-shine.pp-fit.title` |
| BackButton | `design-system/components/BackButton.js` | `onClick`, `pressed`, `className`, any button prop | `button.pp-back.pp-press.pp-shine[aria-label="Back"]` |
| Panel | `design-system/components/Panel.js` | `heading`, `children`, `className` | `section.pp-panel.pp-shine` (+ `h2.pp-panel-heading`) |
| EmojiTile | `design-system/components/EmojiTile.js` | `name` or `code`, `label`, `state` (`default`, `selected`, `going-off`, `dragging`), `goingOff`, `count`, `size`, `dropping`, `className`, any button prop | `button.pp-tile` (+ `is-selected`, `is-going-off`, `is-dragging`, `is-dropping`) |
| NameLabel | `design-system/components/NameLabel.js` | `children`, `direction` (`down`, `up`), `className` | `span.pp-bubble.pp-fit.caption` (+ `is-up`) |
| ListRow | `design-system/components/ListRow.js` | `emoji` or `code`, `children`, `checked`, `onChange`, `qty` + `onMore` + `onLess` + `qtyLabel`, `tag` + `onTag` + `tagLabel`, `className`, any checkbox prop | `label.pp-row` |
| TextInput | `design-system/components/TextInput.js` | `placeholder`, `value`, `focused`, `onInput`, `className`, any input prop | `input.pp-input.body` (+ `is-focus`) |
| RecipeCard | `design-system/components/RecipeCard.js` | `name`, `ingredients` (icon names), `pressed`, `onClick`, `className` | `button.pp-panel.pp-press.pp-shine.pp-recipe` |
| Shelf | `design-system/components/Shelf.js` | `children` (tiles, first 5 shown), `className` | `div.pp-shelf` |
| Emoji | `design-system/components/Emoji.js` | `name` or `code`, `size` (36), `alt` (defaults to the name), `className` | `img.pp-emoji` |
| Plate | `design-system/components/Plate.js` | `tf` (transform) | `div.pp-plate[role="img"]` |
| Bin | `design-system/components/Bin.js` | `tf`, `lidTf`, `openOp` | `div.pp-bin[role="img"]` |
| PickBar | `design-system/components/PickBar.js` | `label`, `icons` (`{ name, aria, rm }`), `n`, `cookAria`, `onCook` | `div.pp-pickbar[role="group"]` |
| StepTimer | `design-system/components/StepTimer.js` | `state` (`idle`, `running`, `paused`, `done`), `time`, `pct`, `mock`, `label`, `onStart`, `onPause`, `onResume`, `onCancel` | `div.pp-timer.is-<state>[role="timer"]` |

## Other files

| File | What it is |
|---|---|
| `design-system/components/index.js` | the `PanPan` namespace and each component by name, plus `EMOJI`, `EMOJI_GROUPS`, `setEmojiSource` and `foodSvg`; starts the behaviours below |
| `design-system/components/behaviours.js` | `.pp-fit` shrinking and tap-away (below), and the `cx()` / `omit()` prop helpers the components share |
| `design-system/icons/icons.js` | the icon drawings (`ART`), `EMOJI`, `EMOJI_GROUPS`, `iconSrc()` for Emoji, `setEmojiSource()` and `foodSvg()` |
| `design-system/components/tests/components.test.js` | one test per component |
| `design-system/specimen.html` | every component in every state, to compare with the prototype by eye |

## Changing the icon artwork

Call `PanPan.setEmojiSource((code) => url)` once at start-up to draw every `PanPan.Emoji` from other artwork; nothing else changes. `PanPan.foodSvg('tomato')` returns one drawing as a complete SVG string.

## Behaviours (start when `index.js` is first imported)

- **Fit to one line.** Any element with `.pp-fit` (buttons, title pills, name labels, list rows, recipe names) keeps its text on one line and shrinks it to fit, down to `--fit-min-scale` (50%). A title pill that still doesn't fit wraps onto two lines (`.is-wrapped`). It re-fits whenever the page changes, resizes or the font loads.
- **Tap away.** Mark a pop-up's outer element `data-pp-popup` and its close control `data-pp-dismiss`. A press anywhere outside the pop-up presses that close control.

## Examples

```js
PanPan.PrimaryButton({ onClick: openKitchen, children: [PanPan.Emoji({ name: 'kitchen', size: 26, alt: '' }), h('span', {}, 'My Kitchen')] });
PanPan.TitlePill({ children: 'Fridge' });
PanPan.BackButton({ onClick: () => router.back() });
PanPan.Panel({ heading: 'Key ingredients', children: h('div', { class: 'pp-panel-emojis' }, PanPan.Emoji({ name: 'milk' })) });
PanPan.EmojiTile({ name: 'tomato', label: 'Tomato', state: 'going-off', count: 2, onClick: pick });
PanPan.NameLabel({ direction: 'up', children: 'Cheese' });
PanPan.ListRow({ emoji: 'milk', checked: true, onChange: tick, qty: 2, onMore: more, onLess: less, children: 'Milk' });
PanPan.TextInput({ placeholder: 'Add a food', onInput: (e) => controller.search(e.target.value) });
PanPan.RecipeCard({ name: 'Cheesy omelette', ingredients: ['eggs', 'cheese', 'butter'], onClick: open });
PanPan.Shelf({ children: ['bread', 'rice'].map((name) => PanPan.EmojiTile({ name })) });
PanPan.Emoji({ name: 'settings', size: 30, alt: '' });
const plate = PanPan.Plate({ tf: 'scale(1.1)' });               // keep the element to hit-test drops
const bin = PanPan.Bin({ lidTf: 'rotate(-30deg)', openOp: 1 });
PanPan.PickBar({ label: 'Picked to cook', icons: [{ name: 'eggs', aria: 'Unpick eggs', rm: unpick }], n: 1, cookAria: 'Cook with 1 food', onCook: cook });
PanPan.StepTimer({ state: 'running', time: '9:41', pct: 60, label: 'Timer for step 2', onPause: pause, onCancel: cancel });
```
