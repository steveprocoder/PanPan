/* Helper, not on class diagram · the Recipe ideas screen ("Try these"): the time chips, the best few recipes or the closest ones, "Make something up" with the three it gives, and PanPan tossing your food while they are made */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { errorText } from '../../../../../shared/errors/services/error-text.js';
import { clearError, showError } from '../../../../../shared/errors/views/error-message.js';
import { MakingUp } from './MakingUp.js';
import { MatchCard } from './MatchCard.js';

/** The time chips, in minutes. The prototype's meal and diet chips need a meal type and diet tags on Recipe (not on V4) */
const LIMITS = [15, 30];
const MAKE = 'Make something up';
const OTHERS = 'Show me 3 others';
const FAILED = 'PanPan couldn’t make one up just now.';

/** "What put you off?": the words, and the reason the controller gets */
const REASONS = [['Odd mix', 'mix'], ['Too long', 'long'], ['Not my taste', 'taste'], ['Just show me others', null]];

/**
 * RecipeIdeas({ onBack, onOpen }) → { el, filters(filter, scene), cards(matches, scene, { closest }), fail(why) }
 *   filters   the chips; the one that is on turns off again when tapped
 *   cards     a card per match; closest adds the line saying that nothing is ready to cook. Nothing left: "Clear filters".
 *             With scene.picks they are the three that were made up, and the button asks for 3 others: first it opens "What put you off?"
 *             With scene.busy they are being made: MakingUp lies over the cards (scene.making), which can't be used until it goes
 *   fail      making something up failed: says why, with "Try again" in the button's place when that can help
 */
export function RecipeIdeas({ onBack, onOpen }) {
  let actions = null;
  let limit = null;
  let ask = null; // what "Try again" asks again
  let hadFocus = false;
  let hasPicks = false;
  const chips = LIMITS.map((minutes) => h('button', { type: 'button', class: 'pp-chip pp-filter', 'data-minutes': minutes, 'aria-pressed': false,
    onClick: () => actions?.limitTime(limit === minutes ? null : minutes) }, `≤ ${minutes} min`));
  const row = h('div', { class: 'pp-filter-row', role: 'group', 'aria-label': 'Filters' }, chips);
  const note = h('div', { class: 'caption pp-muted pp-ideas-note', role: 'status' });
  const list = h('div', { class: 'pp-recipe-list' });

  // The same elements all the time, so the button keeps its focus when the kitchen changes
  const label = h('span', {}, MAKE);
  const make = h('button', { type: 'button', class: 'pp-pill-button', onClick: () => (hasPicks ? askWhy() : start(() => actions?.makeUp())) }, PanPan.Emoji({ name: 'cooking', size: 22, alt: '' }), label);
  const mock = h('span', { class: 'pp-mock' }, 'Mock');
  const toIdeas = h('button', { type: 'button', class: 'pp-pill-button', onClick: () => actions?.backToIdeas() }, 'PanPan’s recipes');
  const why = h('div', { class: 'caption pp-muted pp-ideas-why', role: 'status' });
  const off = h('div', { class: 'pp-ideas-off', role: 'group', 'aria-label': 'What put you off?', hidden: true },
    h('p', { class: 'caption' }, 'What put you off?'),
    REASONS.map(([words, reason]) => h('button', { type: 'button', class: 'pp-chip pp-filter', onClick: () => start(() => actions?.others(reason)) }, words)));
  const making = h('div', { class: 'pp-ideas-make' }, make, off, why);

  const body = h('div', { class: 'pp-screen-body' }, row, note, list, making);
  const picture = MakingUp();
  const el = h('div', { class: 'pp-screen', 'data-screen-label': 'Recipe ideas' },
    h('div', { class: 'pp-screen-head' }, PanPan.BackButton({ onClick: onBack }),
      h('div', { class: 'pp-screen-title' }, PanPan.TitlePill({ children: 'Try these' }))),
    h('div', { class: 'pp-making-stage' }, body, picture.el));

  /** Shown or not, without touching what is beside it */
  function show(part, on, before) {
    if (on === (part.parentNode === making)) return;
    if (on) making.insertBefore(part, before);
    else part.remove();
  }

  function showReasons(on) {
    off.hidden = !on;
    if (hasPicks) make.setAttribute('aria-expanded', String(on));
    else make.removeAttribute('aria-expanded');
  }

  /** A second tap closes it again */
  function askWhy() {
    showReasons(off.hidden);
    if (!off.hidden) off.querySelector('button').focus();
  }

  function start(question) {
    if (make.disabled) return;
    ask = question;
    showReasons(false);
    clearError(why);
    show(make, true, making.firstChild);
    hadFocus = true;
    working(true);
    ask();
  }

  function working(on) {
    make.disabled = on;
    label.textContent = hasPicks ? OTHERS : MAKE;
    toIdeas.disabled = on;
    // A disabled button loses the focus, and so do the screen under the picture and a reason when its row closes: the button gets it, unless something else has it by now
    if (!on && hadFocus) {
      hadFocus = false;
      const now = document.activeElement;
      if (!now || now === document.body || off.contains(now)) make.focus();
    }
  }

  function filters(filter, scene) {
    actions = scene.actions;
    limit = filter.maxPreparationMinutes;
    for (const chip of chips) {
      const on = Number(chip.dataset.minutes) === limit;
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-pressed', String(on));
    }
  }

  function cards(matches, scene, { closest = false } = {}) {
    if (scene.busy) {
      body.inert = true;
      picture.start(scene.making, { mock: scene.mock });
      return;
    }
    body.inert = false;
    picture.stop({ done: Boolean(scene.picks) }); // the cards are drawn under it while it goes
    const lines = scene.picks ? ['Pick one'] : [scene.onlySaved && 'Showing your saved recipes', closest && 'Nothing you have everything for. These are closest.'].filter(Boolean);
    note.replaceChildren(...lines.map((line) => h('div', {}, line)));
    list.replaceChildren(...matches.map((match) => MatchCard({ card: scene.cards[match.matchId], onOpen })));
    show(mock, Boolean(scene.mock), toIdeas.parentNode === making ? toIdeas : off);
    hasPicks = Boolean(scene.picks);
    show(toIdeas, hasPicks, off);
    showReasons(hasPicks && !off.hidden);
    working(false);
    if (matches.length) return;
    list.append(h('div', { class: 'pp-recipe-empty' }, PanPan.Emoji({ name: 'cooking', size: 44, alt: '' }),
      limit ? h('button', { type: 'button', class: 'pp-pill-button', onClick: () => actions?.clearFilters() }, 'Clear filters') : null));
  }

  function fail(error) {
    const { text, canRetry } = errorText(error, list.querySelector('.pp-recipe-spot') ? `${FAILED} Try one of these instead.` : FAILED);
    show(make, !canRetry, making.firstChild);
    showError(why, { text, onRetry: canRetry ? () => start(ask ?? (() => actions?.makeUp())) : null });
  }

  return { el, filters, cards, fail };
}
