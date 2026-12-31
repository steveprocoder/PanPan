/* Helper, not on class diagram · tapping a screen's title goes Home */

/** followTitle(router, phone) · call it once. Every title is a button marked data-pp-home (PanPan.TitlePill), unless its screen handles the tap itself */
export function followTitle(router, phone) {
  phone.addEventListener('click', (event) => {
    if (event.target.closest('[data-pp-home]')) router.backTo('home');
  });
}
