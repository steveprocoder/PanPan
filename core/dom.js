/* Helper, not on class diagram · the only way views build DOM: h(tag, attrs, ...children), svg(tag, attrs, ...children) and clear(el) */

/**
 * Build one element.
 * attrs:
 *   class      a string, or an array of strings (empty ones are dropped)
 *   style      an object; only layout numbers or var(--token) values (design-system/CLAUDE.md); null and undefined values are skipped
 *   dataset    an object copied onto el.dataset
 *   onClick    any on<Event> function becomes an event listener ('click')
 *   aria-*     always written as a string, so false becomes "false"
 *   true       a boolean attribute (disabled: true); null, undefined and false are skipped
 * children: strings, numbers, nodes, or arrays of them; null, undefined, true and false are skipped.
 */
export function h(tag, attrs = {}, ...children) {
  return build(document.createElement(tag), attrs, children);
}

/** The same as h(), for SVG elements (they need the SVG namespace): svg('path', { d: 'M3 9.8 7.2 14' }). */
export function svg(tag, attrs = {}, ...children) {
  return build(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, children);
}

function build(el, attrs, children) {
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (key === 'class' || key === 'className') {
      const names = Array.isArray(value) ? value.filter(Boolean).join(' ') : (value ?? '');
      if (names) el.setAttribute('class', names);
    } else if (key === 'style') {
      for (const [prop, v] of Object.entries(value ?? {})) {
        if (v == null) continue;
        if (prop.startsWith('--')) el.style.setProperty(prop, v);
        else el.style[prop] = v;
      }
    } else if (key === 'dataset') {
      Object.assign(el.dataset, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key.startsWith('aria-')) {
      if (value != null) el.setAttribute(key, String(value));
    } else if (value === true) {
      el.setAttribute(key, '');
    } else if (value != null && value !== false) {
      el.setAttribute(key, String(value));
    }
  }
  appendChildren(el, children);
  return el;
}

/** Remove every child of el and return el. */
export function clear(el) {
  el.replaceChildren();
  return el;
}

function appendChildren(el, children) {
  for (const child of children) {
    if (Array.isArray(child)) appendChildren(el, child);
    else if (child == null || typeof child === 'boolean') continue;
    else if (child instanceof Node) el.append(child);
    else el.append(document.createTextNode(String(child)));
  }
}
