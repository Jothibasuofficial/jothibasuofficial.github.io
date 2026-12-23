/** Copying the matrix. */
JB.module('pg.attentionSandbox.main.copy', (JB) => (app) => {
  const NS = JB.pg.attentionSandbox;
  Object.assign(app, { copyCSV });

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  async function copyCSV() {
    const n = app.model.result.tokens.length;
    if (!n) { JB.toast('Nothing to copy yet', { type: 'error' }); return false; }
    const csv = app.model.toCSV();
    let ok = false;
    try {
      if (!navigator.clipboard) throw new Error('no clipboard');
      // Some browsers leave the promise pending while a permission prompt is open; do not hang the UI on it.
      await Promise.race([navigator.clipboard.writeText(csv), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1200))]);
      ok = true;
    } catch (e) { ok = legacyCopy(csv); }
    NS.app.lastCopy = csv;
    app.log.add(ok ? 'SUCCESS' : 'WARN', ok ? 'Copied the ' + n + '×' + n + ' weight matrix as CSV' : 'Clipboard unavailable; CSV kept in JB.pg.attentionSandbox.app.lastCopy');
    JB.toast(ok ? 'Copied ' + n + '×' + n + ' matrix as CSV' : 'Clipboard blocked by the browser', { type: ok ? 'success' : 'error' });
    return ok;
  }
});
