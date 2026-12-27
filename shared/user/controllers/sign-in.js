/* Helper, not on class diagram · signIn(phone, { load, explore, resetToken }): resolves when someone is logged in and their data is loaded, showing the login screen if it is needed. core/app.js calls it before any screen opens */
import { account as appAccount } from '../services/account.js';
import { SignInScreen } from '../views/sign-in-screen.js';

/** load() gets the account's data. explore() opens the demo instead, without an account. resetToken comes from the link in a forgotten password email: choosing the new password comes first. account is given by tests only */
export async function signIn(phone, { load, explore, resetToken = null, account = appAccount }) {
  let problem = null;
  try {
    if (!resetToken && await account.current()) {
      await load();
      return;
    }
  } catch (error) {
    problem = error.message; // the server couldn't be reached: say so, and logging in tries again
  }
  await new Promise((resolve) => {
    const screen = SignInScreen({
      problem,
      mode: resetToken ? 'reset' : 'login',
      onExplore: explore,
      /** Resolves with { problem } or { notice } to show, or null once in */
      onSubmit: async ({ mode, email, password }) => {
        try {
          if (mode === 'forgot') {
            await account.forgotPassword(email);
            return { notice: 'If that email has an account, a link is on its way. Check your spam too' };
          }
          if (mode === 'reset') await account.resetPassword(resetToken, password);
          else if (mode === 'new') await account.signUp(email, password);
          else await account.logIn(email, password);
          await load();
        } catch (error) {
          return { problem: error.message };
        }
        screen.remove();
        resolve();
        return null;
      },
    });
    phone.append(screen);
  });
}
