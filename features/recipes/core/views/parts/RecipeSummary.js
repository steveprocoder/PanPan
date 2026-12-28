/* Helper, not on class diagram · the first card on the Recipe page: its pictures, the time, how many people, what is ready, the warning when there isn't enough, the cookware, and where the recipe is from */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';

/**
 * RecipeSummary({ onServings }) → { el, setServings(servings), recipe(scene), availability(match, servings), cookware(items) }
 *   onServings(servings)   −, + or "Make it for N"
 * The scene is RecipeController's (recipePage in core/services/recipe-scenes.js). The stepper stays the same buttons, so it keeps its focus.
 */
export function RecipeSummary({ onServings }) {
  let scene = null;
  let servings = 0;
  const hero = h('div', { class: 'pp-hero-icons', 'aria-hidden': true });
  const time = h('span', { class: 'pp-chip' });
  const step = (label, sign, by) => h('button', { type: 'button', class: 'pp-step-btn', 'aria-label': label, onClick: () => onServings(servings + by) }, sign);
  const fewer = step('One person fewer', '−', -1);
  const more = step('One person more', '+', 1);
  const people = h('span', { class: 'pp-step-val caption', 'aria-live': 'polite' });
  const ready = h('span', { class: 'pp-chip pp-recipe-ready' });
  const warning = h('span', { class: 'caption pp-recipe-warn-text' });
  const fit = h('button', { type: 'button', class: 'pp-pill-button' });
  const warn = h('div', { class: 'pp-recipe-warn', role: 'status' });
  const kit = h('div', { class: 'pp-recipe-chips' });
  const origin = h('div', { class: 'pp-recipe-chips' });
  let most = 0;
  fit.addEventListener('click', () => onServings(most));
  const el = h('section', { class: 'pp-card pp-recipe-top' },
    h('div', { class: 'pp-shine-line' }), hero,
    h('div', { class: 'pp-recipe-chips' }, time,
      h('span', { class: 'pp-chip pp-qty pp-recipe-serves', role: 'group', 'aria-label': 'How many people' }, h('span', { class: 'caption' }, 'Serves'), fewer, people, more),
      ready),
    warn, kit, origin);

  function setServings(next) {
    servings = next;
    people.textContent = servings;
    fewer.disabled = servings <= scene.minServings;
    more.disabled = servings >= scene.maxServings;
  }

  /** Who made it, who can see it, and the video or page it is from */
  function showOrigin({ by, seenBy, from, link }) {
    origin.replaceChildren(...[by, seenBy].filter(Boolean).map((text) => h('span', { class: 'pp-chip' }, text)),
      ...(link ? [h('a', { class: 'pp-pill-button pp-link-button', href: link, target: '_blank', rel: 'noopener noreferrer' }, PanPan.Emoji({ name: from.icon, size: 22, alt: '' }), `Open ${from.name}`)] : []));
  }

  return {
    el,
    setServings,
    recipe(next) {
      scene = next;
      hero.replaceChildren(...scene.hero.map((name) => PanPan.Emoji({ name, size: 44, alt: '' })));
      time.textContent = `⏱ ${scene.time}`;
      setServings(scene.servings);
      showOrigin(scene.origin);
    },
    availability(match) {
      const all = scene.ready === scene.total;
      ready.textContent = all ? 'You have everything' : `You have ${scene.ready} of ${scene.total} ingredients`;
      ready.classList.toggle('is-all', all);
      most = match.maxServings;
      if (!(most >= 1 && match.requestedServings > most)) {
        warn.replaceChildren();
        return;
      }
      warning.textContent = `Only enough for ${most} ${most === 1 ? 'person' : 'people'}`;
      fit.textContent = `Make it for ${most}`;
      if (!warn.childElementCount) warn.append(warning, fit); // already there: it doesn't pop in again
    },
    cookware(items) {
      kit.replaceChildren(...items.map(({ cookwareId, owned }) => {
        const { icon, label } = scene.cookware[cookwareId];
        const chip = { class: ['pp-chip pp-recipe-kit', !owned && 'is-missing'], ...(owned ? {} : { role: 'img', 'aria-label': `${label}, you don’t have it` }) };
        return h('span', chip, PanPan.Emoji({ name: icon, size: 22, alt: '' }), label);
      }));
    },
  };
}
