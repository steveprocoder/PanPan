/* Helper, not on class diagram · keepFocus(root, draw): draws part of a screen again without losing the keyboard's place. A button that is drawn again has the same data-key */
export function keepFocus(root, draw) {
  const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  draw();
  if (key) root.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}
