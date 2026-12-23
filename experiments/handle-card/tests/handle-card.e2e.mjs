/** E2E: Handle Card. GitHub is replaced by a stub, so runs are repeatable and use none of the hourly limit. */
import setup from './e2e/setup.mjs';
import links from './e2e/links.mjs';
import form from './e2e/form.mjs';
import sharing from './e2e/sharing.mjs';
import states from './e2e/states.mjs';
import motion from './e2e/motion.mjs';

/** E2E: Handle Card. GitHub is replaced by a stub, so runs are repeatable and use none of the hourly limit. */
export const ignoreErrors = [/api\.github\.com|avatars\.githubusercontent\.com/]; // the smoke check before this spec asks the real GitHub

export default async function (t) {
  for (const part of [setup, links, form, sharing, states, motion]) await part(t);
}
