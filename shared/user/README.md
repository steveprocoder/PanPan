# User (shared)

**Purpose.** Who is using PanPan: their settings (UserProfile), and logging in when the Flask backend serves the app.

## Diagram classes

UserProfile «M». The account files below are helpers: V4 has no classes for accounts or logging in (a change for the team to agree).

## Files

| File | What it is |
|---|---|
| `models/UserProfile.js` | «M» diagram class: the settings |
| `services/account.js` | `account`: who is logged in; `signUp`, `logIn`, `logOut`, `forgotPassword`, `resetPassword`, `current` |
| `controllers/sign-in.js` | `signIn(phone, { load, explore, resetToken })`: `core/app.js` waits for it before Home opens |
| `views/sign-in-screen.js` | the login screen: log in, new account, forgot password and new password |

## How it works

- Only with the database (`core/data/config.js`). The demo (Live Server) has no accounts and no login screen.
- **Explore without an account** opens the demo kitchen in this tab (`setExploring` in `core/data/config.js`, kept in `sessionStorage`). Nothing is sent to the database, changes go on a reload, and Settings offers Log in.
- The login is a cookie that lasts 60 days and that the page can't read. Settings shows the email and Log out.
- **The test account:** `test`, password `test`, in every database (`backend/README.md`). Logging in takes a name that isn't an email for that; signing up doesn't.
- **Forgot password?** emails a link to `/#reset=<token>` (`backend/passwords.py`). It works once, for 30 minutes. `core/app.js` passes the token to `signIn`, which asks for the new password, logs in and logs out everywhere else.
- Every account's profile has the id `user-1`, as in the demo. The backend keeps each account's records apart, so controllers need no user id of their own.
- When a login runs out, the next save opens the app again at the login screen.

## Collections owned

`userProfiles`, registered in `shared/collections.js`.

## Events

None. `core/data/sources/DatabaseDataSource.js` emits `data:logged-out` and `data:not-saved`; `core/app.js` listens.

## Not built

Checking that an email is really yours when you sign up, changing a password or email while logged in, and deleting an account.

## How to add a datapoint

One line in `schema/user-profile.schema.js`, then `node tools/export-seeds.mjs`.
