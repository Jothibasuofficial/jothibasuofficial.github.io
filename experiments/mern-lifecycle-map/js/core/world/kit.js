/** Shared by the parts of world.js. */
JB.module('pg.mernLifecycleMap.parts.WorldKit', () => {
  /** The tier that "handles" a step (transit steps are handled by their destination). */
  const nodeOf = (step) => step.node || step.to || null;

  return { nodeOf };
});
