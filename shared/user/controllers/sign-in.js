/* Helper, not on class diagram · signIn(phone, { load }): resolves when someone is logged in and their data is loaded, showing the login screen if it is needed. core/app.js calls it before any screen opens */
import { account as appAccount } from '../services/account.js';
import { SignInScreen } from '../views/sign-in-screen.js';

/** load() gets the account's data. account is given by tests only */
export async function signIn(phone, { load, account = appAccount }) {
  let problem = null;
  try {
    if (await account.current()) {
      await load();
      return;
    }
  } catch (error) {
    problem = error.message; // the server couldn't be reached: say so, and logging in tries again
  }
  await new Promise((resolve) => {
    const screen = SignInScreen({
      problem,
      /** Resolves with what went wrong, or null */
      onSubmit: async ({ isNew, email, password }) => {
        try {
          await (isNew ? account.signUp(email, password) : account.logIn(email, password));
          await load();
        } catch (error) {
          return error.message;
        }
        screen.remove();
        resolve();
        return null;
      },
    });
    phone.append(screen);
  });
}
