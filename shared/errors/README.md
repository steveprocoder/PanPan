# Errors

**Purpose.** One gentle message for something that failed, with "Try again" when that can help. "Make something up" (Recipe ideas) uses it. The login, link import and scan screens still have their own messages.

## Files

| File | What it is |
|---|---|
| `services/error-text.js` | `errorText(error, failed)` → `{ text, canRetry }`: which words, and is there a point in trying again |
| `views/error-message.js` | `showError(place, { text, onRetry })` and `clearError(place)`: the message on a screen |
| `tests/error-message.test.js` | tests |

## How to use it

1. Keep an empty `role="status"` element on the screen.
2. When a request fails: `const { text, canRetry } = errorText(error, 'PanPan couldn’t do that just now.')`.
3. `showError(place, { text, onRetry: canRetry ? again : null })`. Call `clearError(place)` when a new try starts another way.

An `ApiError` with status 422 (nothing to work with) or 429 (the limit) shows the server's own words and no button, as the same request would fail again. Everything else shows your words, with the button.

Its look is `.pp-warn`, `.pp-pill-button` and `.pp-recipe-empty` in `panpan.css`. It has no styles of its own.
