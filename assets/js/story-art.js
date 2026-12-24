/* Story art: one looping, inline-SVG animation per project that tells its story in four beats.
 * Pure SVG + CSS keyframes, no dependencies, ~no network cost. Respects prefers-reduced-motion.
 * API: storyArt(project) -> SVG markup string (viewBox 800x450). Colours follow the page theme. */
JB.module('caseArt.storyArt', (JB) => {
  const { addMotionStyles } = JB.require('caseArt.parts.StoryArtMotion');
  const { ink } = JB.require('caseArt.parts.StoryArtPen');

  addMotionStyles();

  var ART = {
    ...JB.require('caseArt.parts.StoryArtScenesProducts'),
    ...JB.require('caseArt.parts.StoryArtScenesHealth'),
    ...JB.require('caseArt.parts.StoryArtScenesEducation'),
    ...JB.require('caseArt.parts.StoryArtScenesPlatforms'),
  };

  function storyArt(p) {
    ink.C = p.color || '#1447e6';
    var f = ART[p.id];
    return f ? f() : '';
  }

  return storyArt;
});
window.storyArt = JB.require('caseArt.storyArt');
