/** E2E: catalogue page (experiments/index.html). Run via `npm run test:e2e -- home`. */
import catalogue from './e2e/catalogue.mjs';
import navigation from './e2e/navigation.mjs';
import progress from './e2e/progress.mjs';

export default async function (t) {
  for (const part of [catalogue, navigation, progress]) await part(t);
}
