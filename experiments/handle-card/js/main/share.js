/** Copying and downloading. */
JB.module('pg.handleCard.main.share', (JB) => (app) => {
  const { h } = JB.dom;
  const { profile, painter } = JB.pg.handleCard;
  Object.assign(app, { copyImage, savePNG });

  /* ---------- share and export ---------- */
  function confirm(btn, word) {
    const icon = btn.querySelector('i'), label = btn.querySelector('span');
    if (!btn.dataset.icon) { btn.dataset.icon = icon.className; btn.dataset.label = label.textContent; }
    icon.className = 'fa-solid fa-check'; label.textContent = word;
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { icon.className = btn.dataset.icon; label.textContent = btn.dataset.label; }, 2000);
  }
  async function copy(text, btn, done) {
    try { await navigator.clipboard.writeText(text); if (btn) confirm(btn, 'Copied'); JB.toast(done, { type: 'success' }); }
    catch (e) { app.linkBox.focus(); app.linkBox.select(); JB.toast('Your browser blocked copying. The link is selected, so copy it from there.', { type: 'error', duration: 4000 }); }
  }
  app.copyLink = () => { if (app.data) copy(app.shareUrl(), app.copyBtn, 'Link copied'); };
  app.copyText = () => copy(profile.summary(app.data.model, app.site(), app.shown()) + '\n' + app.shareUrl(), null, 'Text copied');
  const png = () => painter.toPNG(app.compose(app.data.model), app.picture);
  async function copyImage() {
    // handed over as a promise: Safari only allows it inside the click itself
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); confirm(app.imageBtn, 'Copied'); JB.toast('Image copied. Paste it into a post or message.', { type: 'success', duration: 3000 }); }
    catch (e) { JB.toast('Your browser blocked copying the image. Download it instead.', { type: 'error', duration: 4000 }); }
  }
  async function savePNG() {
    if (!app.data) return;
    try {
      const file = URL.createObjectURL(await png());
      h('a', { href: file, download: 'handle-card-' + app.data.model.login.replace(/[^\w.-]+/g, '-') + '.png' }).click();
      setTimeout(() => URL.revokeObjectURL(file), 10e3);
      confirm(app.pngBtn, 'Downloaded');
    } catch (e) { JB.toast('The image could not be made. Try again.', { type: 'error' }); }
  }
});
