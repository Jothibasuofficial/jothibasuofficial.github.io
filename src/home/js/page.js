function switchView(v) {
  try { localStorage.setItem('jb-view', v); } catch (e) {}
  if (v === 'os') window.location.href = JB.address.page('experiments/os-portfolio/');
}
const htmlEl = document.documentElement;
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const yearSpan = document.getElementById('year');
yearSpan.textContent = new Date().getFullYear();

// Work for parts further down the page waits its turn: each piece is its own small task, so the first screen
// is painted and answers a tap in between, also on a slow phone.
const waiting = [];
function soon(work) { waiting.push(work); if (waiting.length === 1) requestAnimationFrame(() => setTimeout(nextJob)); }
function nextJob() { waiting[0](); waiting.shift(); if (waiting.length) setTimeout(nextJob); }
