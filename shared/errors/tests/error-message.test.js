/* Helper, not on class diagram · tests for the error message on a page (they need one): its words, when it has "Try again", one call for two taps, the focus, and that nothing is cut off */
import { errorText } from '../services/error-text.js';
import { clearError, showError } from '../views/error-message.js';
import { ApiError } from '../../../core/data/api.js';
import { h } from '../../../core/dom.js';
import { assert, deepEqual, equal } from '../../../tools/assert.js';

const FAILED = 'PanPan couldn’t do that just now.';

async function withPlace(test, width = 390) {
  const place = h('div', { role: 'status' });
  const phone = h('div', { class: 'pp-phone', style: { width: `${width}px` } }, place);
  document.body.append(phone);
  try {
    await test(place, () => place.querySelector('button'));
  } finally {
    phone.remove();
  }
}

export function onlyAFinalAnswerIsShownInItsOwnWords() {
  for (const status of [422, 429]) deepEqual(errorText(new ApiError('Try again tomorrow', status), FAILED), { text: 'Try again tomorrow', canRetry: false });
  for (const error of [new ApiError('x', 0), new ApiError('x', 500), new ApiError('x', 502), new ApiError('x', 503), new ApiError('', 422), new Error('x'), null, undefined]) {
    deepEqual(errorText(error, FAILED), { text: FAILED, canRetry: true });
  }
}

export async function tryAgainCallsBackOnceAndTakesTheMessageAway() {
  await withPlace((place, button) => {
    let calls = 0;
    showError(place, { text: FAILED, onRetry: () => { calls += 1; } });
    const retry = button();
    deepEqual([place.querySelector('.pp-warn').textContent, retry.textContent], [FAILED, 'Try again']);
    equal(document.activeElement, retry, 'it has the focus');
    retry.click();
    retry.click();
    deepEqual([calls, place.childElementCount], [1, 0]);
  });
}

export async function withoutARetryThereIsNoButtonAndANewMessageReplacesTheLast() {
  await withPlace((place, button) => {
    showError(place, { text: 'First', onRetry: () => {} });
    showError(place, { text: '<b>Second</b>' });
    deepEqual([place.childElementCount, place.textContent, button()], [1, '<b>Second</b>', null]);
    clearError(place);
    equal(place.childElementCount, 0);
  });
}

export async function nothingIsCutOffOnANarrowPhone() {
  for (const width of [320, 390, 430]) {
    await withPlace((place, button) => {
      showError(place, { text: `${FAILED} Try one of these instead.`, onRetry: () => {} });
      const [box, retry, edge] = [place.querySelector('.pp-warn'), button(), place].map((el) => el.getBoundingClientRect());
      assert(box.left >= edge.left && box.right <= edge.right && retry.left >= edge.left && retry.right <= edge.right, `${width}: inside its place`);
      assert(retry.top >= box.bottom, `${width}: the button is under the box, not in it`);
      assert(button().scrollWidth <= button().clientWidth, `${width}: the whole label shows`);
    }, width);
  }
}
