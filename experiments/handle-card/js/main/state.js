/** Elements and state. */
JB.module('pg.handleCard.main.state', (JB) => (app) => {
  const { qs } = JB.dom;
  const { link, github } = JB.pg.handleCard;

  app.client = new github.GitHub();
  app.small = matchMedia('(max-width: 640px)');
  app.form = qs('#hc-form');
  app.input = qs('#hc-handle');
  app.fieldError = qs('#hc-error');
  app.stage = qs('#hc-stage');
  app.plate = qs('#hc-plate');
  app.card = qs('#hc-card');
  app.notice = qs('#hc-notice');
  app.status = qs('#hc-status');
  app.result = qs('#hc-result');
  app.linkBox = qs('#hc-link');
  const copyBtn = app.copyBtn = qs('#hc-copy');
  const pngBtn = app.pngBtn = qs('#hc-png');
  const imageBtn = app.imageBtn = qs('#hc-image');
  app.buttons = [copyBtn, pngBtn, imageBtn];
  imageBtn.hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);

  app.state = link.parse(location.search);
  app.data = null;       // { model, at, from, problem } of the card on screen
  app.picture = '';      // its avatar as a data address
  app.running = null;    // AbortController of the request in flight
});
