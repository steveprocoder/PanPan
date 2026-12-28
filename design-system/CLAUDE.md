# PanPan design system: rules for every session

This folder is LOCKED. It is the only place PanPan's look is defined. Every screen gets its colours, type, shapes, shadows and motion from here, so the app stays consistent no matter who or what edits it.

## The CSS contract

The rules for CSS are at the top of `panpan.css` (M1 to M10, N1 to N8, the checklist) and of `screens.css`. Read them before any change and obey them exactly. In short:

- Only two style files exist: `panpan.css` (everything shared, every token) and `screens.css` (styles one screen alone uses).
- Every colour, font, font size, shadow, border, radius and spacing is a token, `var(--name)`, defined in section 1 of `panpan.css`.
- A value with no token: add the token first, with a one-line comment, then use it.
- Never rename, delete or repurpose a token or class.

## Rules for JavaScript

1. **Components only.** Views build UI from `PanPan.*` components (imported from `design-system/components/index.js`) and plain elements, which `panpan.css` already styles (`<button>`, `<section>`, `<h1>` to `<h3>`, `<p>`, `<small>`, `<input>`, `<hr>`, `<a>`).
2. **No new components in features.** A feature never defines its own component. A new component is added here first: its file in `components/`, its entry in `components/CATALOGUE.md` and its example in `specimen.html`. Then features may use it.
3. **No styling outside this folder.** No CSS files, no `<style>` blocks, no colour, font, font size, shadow or radius values in any feature. `style=` (or `el.style`) only for layout numbers (a width, a position, a flex value) or `var(--token)`.
4. **One-screen styles** go in `screens.css` under a one-line comment naming the screen, in the screen order its header gives. When a second screen needs the style, move it to `panpan.css` in the same change.
5. **Icons** only through `PanPan.Emoji({ name, size })`. The drawings live in `icons/icons.js`. No system emoji, no image files as icons. Missing one? Add its drawing to `icons/icons.js` in the same style. To draw every icon from other artwork, call `PanPan.setEmojiSource(code => url)` once at start-up; `PanPan.foodSvg(name)` returns a drawing as SVG.
6. **Wordless first.** Picture, colour and number before words. Short labels only where a picture can't carry the meaning. Colour always means the same thing: tomato = expired or within 2 days, amber = 3 to 5 days, leaf = fresh or active, mint = you have everything, caramel = wood and the selected step.
7. **Build DOM with `h()`** from `core/dom.js`. No `innerHTML`, no HTML in template strings.
8. **Motion** uses the keyframes and easings in `panpan.css` section 8, and must respect reduced motion (`[data-motion="reduced"]` and `prefers-reduced-motion`).
9. **Tap targets** are at least `var(--tap-min)` (44px).
10. **Pop-ups** mark the outer element `data-pp-popup` and its close control `data-pp-dismiss`.
11. **Porting a screen.** The prototype styles its screens inline. Those styles become classes, always using tokens: a style one screen uses goes in `screens.css`, a style two screens use goes in `panpan.css`. Only numbers worked out while the app runs (a height from the phone size, a position) stay as `style` layout numbers.
12. **Icon drawings.** `icons/icons.js` is the one place SVG markup is built as strings, to make `data:` URLs for `PanPan.Emoji`, as the prototype does. Nowhere else builds markup in strings.

13. **Nothing static overlaps.** Buttons, bars, tiles, text and inputs that are part of a screen never cover each other, at any phone size or in any state (a bar that appears, a long name, many foods). Only pop-ups, messages that go away, badges and ticks on their own tile may cover something. Prefer the normal flow (flex, grid) to `position: absolute`; where a scene needs absolute positions, leave room for everything that can appear, and check 360 x 640, 375 x 667, 390 x 844 and 430 x 740 with it all showing.
14. **A tap does it.** Never make a hold, hover, double tap, swipe or drag the only way to see or do something: a plain tap must do it too. A tap on a food opens its food card (`foodCards` from `features/inventory/index.js`), and the card's buttons say in words what can be done with it. Everything that looks like a button does something when tapped.

## Brand rules

From the PanPan design system's guidelines. They still apply on top of the CSS.

**Logo**
- Use `design-system/assets/panpan-logo.png`, on `milk` or `beige` only, between 96px and 240px wide.
- Never redraw, recolour or crop it, and never give it a border or a raised base.
- With the name: logo centred above the wordmark, `space-8` between them (`.pp-logo-lockup`).

**Words**
- Sentence case and short, friendly nouns: "Run out", "Coming soon".
- Name food the way people say it: "Milk", "Eggs", "Tins".
- Every food is a picture first and a word second.
- Warnings are gentle. Food going off is a nudge, not an alarm.

**Drawing a new icon** (in `icons/icons.js`, using the drawing helpers already there)
- 64 by 64 grid. Outline every shape in `brownie`, 3.5 wide, with round joins.
- A bright, soft fill with a darker crescent along the bottom right, and a white gloss mark at the top left.
- Food gets a face: two round `brownie` eyes with a white glint, pink cheeks and a small mouth, low and centred. Interface icons get no face, so they read at small sizes.
- Food shows at `--emoji-min` to `--emoji-max` (32 to 40px), `--emoji-md` on a shelf, `--emoji-small` or `--emoji-badge` inside small controls.

**Accessibility**
- Text is `brownie` or `coffee` only. Never set text in `caramel`.
- Every interactive element shows the 3px `brownie` focus ring (already in `panpan.css`).
- Going off is never shown by colour or movement alone: the tile also carries the `tomato` "!" badge, and its accessible name says "going off".
- Respect reduced motion everywhere.

## The components

The 15 components are plain-JS versions of the prototype's React components in `_reference/prototype/ds/bundle.js`. Port each one so it:

- keeps the same name (`PanPan.PrimaryButton`),
- is a function `(props) → HTMLElement`,
- outputs the same elements, class names and attributes as the React version, so `panpan.css` styles it unchanged,
- keeps its behaviour (for example `.pp-fit` shrinking text to fit, down to `--fit-min-scale`, and adding `.is-wrapped` to long title pills).

| Component | What it is |
|---|---|
| `PrimaryButton` | the pill button with the sticker shadow |
| `TitlePill` | the screen title |
| `BackButton` | the round back button |
| `Panel` | a card panel |
| `EmojiTile` | a food tile with its icon, badge and ring |
| `NameLabel` | the small name pill under tiles |
| `ListRow` | a row in a list (shopping list, receipt lines) |
| `TextInput` | the pill text field |
| `RecipeCard` | a recipe idea card with its badge |
| `Shelf` | a cupboard or fridge shelf |
| `Plate`, `Bin` | the drag targets in the kitchen |
| `PickBar` | the bar of picked foods with the Cook button |
| `StepTimer` | the timer on a cooking step |
| `Emoji` | every icon, drawn from `icons/icons.js` |

`specimen.html` renders every component in every state, using only `index.js`, so it can be compared with the prototype by eye.

## What `tools/design-check.html` flags

Starting from `index.html` and `core/app.js`, it follows every import and lists:

- a hex or `rgb()`/`rgba()` colour, font name, `px` font size, `box-shadow` or `border-radius` value outside `design-system/`
- a `var(--name)` that does not exist in section 1 of `panpan.css`
- a `<style>` block, a `.css` file outside `design-system/`, or a stylesheet link other than the two
- `style=` or `.style` setting anything other than layout numbers or `var(--token)`
- `innerHTML`, `insertAdjacentHTML` or `outerHTML`
- an import into another feature's internals, a plug-in importing another plug-in, or any import from `_reference/`

It must show "0 problems" before any task is done.
