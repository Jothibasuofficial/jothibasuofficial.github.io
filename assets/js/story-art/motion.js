/** Keyframes of the scenes. */
JB.module('caseArt.parts.StoryArtMotion', () => {
  /** One set of keyframes serves every scene. */
  function addMotionStyles() {
    var css = '';
    for (var n = 0; n <= 80; n += 2) {
      css += '@keyframes sa-s' + n + '{0%,' + n + '%{opacity:0;transform:translateY(10px)}' + (n + 6) + '%{opacity:1;transform:none}91%{opacity:1;transform:none}96%,100%{opacity:0;transform:translateY(-4px)}}';
      css += '@keyframes sa-d' + n + '{0%,' + n + '%{stroke-dashoffset:1;opacity:1}' + (n + 14) + '%{stroke-dashoffset:0}91%{stroke-dashoffset:0;opacity:1}96%,100%{stroke-dashoffset:0;opacity:0}}';
      css += '@keyframes sa-w' + n + '{0%,' + n + '%{transform:scaleX(0);opacity:1}' + (n + 8) + '%{transform:scaleX(1)}91%{transform:scaleX(1);opacity:1}96%,100%{transform:scaleX(1);opacity:0}}';
    }
    [0, 25, 50, 75].forEach(function (k) {
      css += '@keyframes sa-h' + k + '{0%,' + k + '%{opacity:.38}' + (k + 3) + '%,' + (k + 22) + '%{opacity:1}' + (k + 25) + '%,100%{opacity:.38}}';
    });
    css += '@keyframes sa-pulse{0%{transform:scale(1);opacity:.5}100%{transform:scale(1.9);opacity:0}}' +
      '@keyframes sa-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}' +
      '@keyframes sa-blink{0%,100%{opacity:1}50%{opacity:.25}}' +
      '.sa-steps{list-style:none;margin:0;padding:.1rem .9rem 1rem;display:grid;grid-template-columns:1fr 1fr;gap:.45rem}.sa-steps li{display:flex;align-items:center;gap:.5rem;font:600 .78rem/1.2 Inter,ui-sans-serif,system-ui,sans-serif;color:var(--sa-text,var(--text-main));background:var(--sa-card,var(--bg-card));border:1px solid var(--sa-line,var(--border-color));border-radius:999px;padding:.4rem .7rem .4rem .45rem}.sa-steps b{flex:none;width:1.35rem;height:1.35rem;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font-size:.66rem}.sa{width:100%;height:100%;display:block}.sa *{transform-box:fill-box}.sa text{font-family:Inter,ui-sans-serif,system-ui,sans-serif}' +
      '.sa .pulse{transform-origin:center;animation:sa-pulse 2.2s ease-out infinite}.sa .float{animation:sa-float 4s ease-in-out infinite}.sa .blink{animation:sa-blink 1.2s ease-in-out infinite}' +
      '@media (prefers-reduced-motion:reduce){.sa *{animation:none!important}}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }

  return { addMotionStyles };
});
