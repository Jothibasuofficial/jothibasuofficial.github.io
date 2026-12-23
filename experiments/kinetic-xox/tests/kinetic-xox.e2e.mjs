/**
 * E2E: Kinetic XOX Arena. Run from experiments/:  node tests/e2e/run.mjs kinetic-xox --shots
 * Plays real games through pointer events on the canvas (hit-testing included),
 * then drives the keyboard, AI mode, audio controls, persistence and reduced motion.
 */
import arena from './e2e/arena.mjs';
import play from './e2e/play.mjs';
import sound from './e2e/sound.mjs';

export default async function (t) {
  for (const part of [arena, play, sound]) await part(t);
}
