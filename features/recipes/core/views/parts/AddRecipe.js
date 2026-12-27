/* Helper, not on class diagram · "Add a recipe" on Saved: drops down the three ways to add one: write it, paste the link of a video or post, or paste the link of a website */
import { h } from '../../../../../core/dom.js';
import { PanPan } from '../../../../../design-system/components/index.js';
import { isInstalled, phoneKind } from '../../../../../shared/phone/services/install.js';
import { IPHONE_SHORTCUT } from '../../../../../shared/phone/services/share.js';

const LINKS = [
  { id: 'video', icon: 'video', label: 'Video or post', placeholder: 'Paste the link',
    words: 'From TikTok, Instagram Reels, YouTube Shorts, Facebook or anywhere else. It can be a video or a post.' },
  { id: 'website', icon: 'search', label: 'Website', placeholder: 'Paste the link',
    words: 'Any recipe page, like BBC Good Food.' },
];
const NOT_READ_YET = 'PanPan keeps the link, and you fill in the recipe. It can’t read it for you yet.';

/**
 * AddRecipe({ onWrite, onLink }) → { el }
 *   onWrite()      "Write my own"
 *   onLink(text)   returns what is wrong with the link, or null
 */
export function AddRecipe({ onWrite, onLink }) {
  const box = h('div', { class: 'pp-add-recipe-box' });
  const ways = LINKS.map((way) => h('button', { type: 'button', class: 'pp-pill-button', 'aria-expanded': false, onClick: () => open(way) }, PanPan.Emoji({ name: way.icon, size: 24, alt: '' }), way.label));
  const panel = h('section', { class: 'pp-card pp-pad pp-add-recipe', hidden: true }, h('div', { class: 'pp-shine-line' }),
    h('button', { type: 'button', class: 'pp-pill-button', onClick: onWrite }, PanPan.Emoji({ name: 'list', size: 24, alt: '' }), 'Write my own'), ways, box);
  const button = PanPan.PrimaryButton({
    'aria-expanded': false, children: [PanPan.Emoji({ name: 'cooking', size: 26, alt: '' }), h('span', {}, 'Add a recipe')],
    onClick: () => {
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', String(!panel.hidden));
      open(null);
    },
  });
  let way = null;

  /** Drops the link box down under the buttons. The way that is open closes again */
  function open(next) {
    way = way === next ? null : next;
    ways.forEach((other, i) => {
      other.setAttribute('aria-expanded', String(LINKS[i] === way));
      other.setAttribute('aria-pressed', String(LINKS[i] === way));
    });
    box.replaceChildren(...(way ? linkBox(way) : []));
    box.querySelector('input')?.focus();
  }

  function linkBox({ label, placeholder, words }) {
    const problem = h('div', { class: 'pp-warn', role: 'alert', hidden: true });
    const say = (text) => {
      problem.textContent = text ?? '';
      problem.hidden = !text;
    };
    const send = () => say(onLink(input.value));
    const input = PanPan.TextInput({
      type: 'url', inputmode: 'url', placeholder, 'aria-label': `Link to the ${label.toLowerCase()}`, autocomplete: 'off', enterkeyhint: 'go',
      onInput: () => say(null), onKeydown: (e) => { if (e.key === 'Enter') send(); },
    });
    const paste = async () => {
      const text = await navigator.clipboard.readText().catch(() => null);
      if (text === null) {
        input.focus(); // the phone said no: hold the box to paste
        return;
      }
      input.value = text.trim();
      say(null);
    };
    return [
      h('p', { class: 'caption' }, words), input, problem,
      h('div', { class: 'pp-add-recipe-send' },
        navigator.clipboard?.readText ? h('button', { type: 'button', class: 'pp-pill-button', onClick: paste }, 'Paste') : null,
        h('button', { type: 'button', class: 'pp-pill-button', onClick: send }, PanPan.Emoji({ name: 'done', size: 22, alt: '' }), 'Add')),
      h('p', { class: 'caption pp-muted' }, NOT_READ_YET), shareTip(),
    ].filter(Boolean);
  }

  return { el: h('div', { class: 'pp-add-recipe-spot' }, button, panel) };
}

/** The quicker way, on a phone that has it: PanPan in the other app's Share menu */
function shareTip() {
  const phone = phoneKind();
  if (phone === 'android') return h('p', { class: 'caption pp-muted' }, isInstalled() ? 'Quicker: tap Share in the other app and pick PanPan.' : 'Install PanPan and it shows in other apps’ Share menu too.');
  if (phone === 'ios' && IPHONE_SHORTCUT) return h('a', { class: 'pp-pill-button pp-link-button', href: IPHONE_SHORTCUT, target: '_blank', rel: 'noopener' }, PanPan.Emoji({ name: 'share', size: 22, alt: '' }), 'Add PanPan to your Share menu');
  return null;
}
