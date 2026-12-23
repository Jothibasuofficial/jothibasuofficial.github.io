/**
 * Session: owns one traced run (the timeline of steps) and the cursor into it.
 * AutoPlayer: advances a Session on a schedule (injected, so tests are deterministic).
 * Both are pure Emitters; views subscribe to 'load' | 'step' | 'clear' and
 * 'play' | 'pause' | 'end' | 'speed'.
 */
JB.module('pg.jsVisualize.session', (JB) => {
  const { Session } = JB.require('pg.jsVisualize.parts.SessionWalk');
  const { AutoPlayer } = JB.require('pg.jsVisualize.parts.SessionAutoPlayer');

  return { Session, AutoPlayer };
});
