/* Helper, not on class diagram · the browser's Back, and a phone's Back button or swipe, close the screen on top instead of leaving PanPan */

/**
 * followBrowserBack(router, phone, { page }) · call it once, before the first screen opens. page is the window (tests give their own).
 * The browser's history gets one entry for each screen above the first. Going back in it presses what is on top: a pop-up's close control, or
 * else the screen's own Back button, so a screen that asks something first (a recipe that isn't finished) still asks. The history then follows
 * the router again, whatever that did. From the first screen, Back leaves the app as it always did.
 */
export function followBrowserBack(router, phone, { page = window } = {}) {
  const { history } = page;
  let depth = 0; // the entry the browser is at
  let moving = false; // the browser is going to another entry because of follow()

  const follow = () => {
    if (moving || router.busy) return; // it is called again after
    const wanted = Math.max(0, router.stack.length - 1);
    if (wanted < depth) {
      moving = true;
      history.go(wanted - depth);
    }
    while (wanted > depth) {
      depth += 1;
      history.pushState({ ppDepth: depth }, '');
    }
  };

  const pressBack = () => {
    const top = [...phone.querySelectorAll('.pp-door:not([inert])')].at(-1);
    const button = [...(top?.querySelectorAll('[data-pp-popup] [data-pp-dismiss]') ?? [])].at(-1) ?? top?.querySelector('.pp-back');
    if (button) button.click();
    else router.back();
  };

  history.replaceState({ ppDepth: 0 }, '');
  router.onSettled = follow;
  page.addEventListener('popstate', ({ state }) => {
    if (!Number.isInteger(state?.ppDepth)) return;
    const back = state.ppDepth < depth;
    depth = state.ppDepth;
    if (moving) moving = false;
    else if (back && !router.busy) pressBack();
    follow();
  });
}
