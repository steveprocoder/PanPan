/* Helper, not on class diagram · opens the app (core/app.js), and says so when one of its files couldn't be loaded, instead of leaving the page blank */

/** It imports nothing itself, not even h(): any file may be the one that is missing */
function element(tag, className, ...children) {
  const el = document.createElement(tag);
  el.className = className;
  el.append(...children);
  return el;
}

import('./app.js').catch((error) => {
  console.error(error);
  const phone = document.querySelector('.pp-phone');
  if (phone.querySelector('.pp-door')) return; // the app is open: only something after that went wrong
  const again = element('button', 'pp-button pp-press pp-shine button-label', 'Try again');
  again.type = 'button';
  again.addEventListener('click', () => location.reload());
  const message = element('div', 'pp-screen pp-start-failed', element('h1', 'section-heading', 'PanPan couldn’t open'), element('p', 'body', 'Check your connection and try again.'), again);
  message.setAttribute('role', 'alert');
  phone.replaceChildren(message);
});
