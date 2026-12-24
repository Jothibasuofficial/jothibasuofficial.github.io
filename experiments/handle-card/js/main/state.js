/** Elements and state. */
JB.module('pg.handleCard.main.state', (JB) => (app) => {
  const { qs, h } = JB.dom;
  const { link, client, siteList } = JB.pg.handleCard;

  app.client = new client.Client();
  app.small = matchMedia('(max-width: 640px)');
  app.upright = matchMedia('(orientation: portrait)'); // in full view the shape follows the screen
  app.form = qs('#hc-form');
  qs('#hc-site').append(...siteList.all.map((s) => h('option', { value: s.id }, s.name)));
  app.input = qs('#hc-handle');
  app.sitePick = qs('#hc-site');
  app.fieldError = qs('#hc-error');
  app.stage = qs('#hc-stage');
  app.plate = qs('#hc-plate');
  app.card = qs('#hc-card');
  app.notice = qs('#hc-notice');
  app.status = qs('#hc-status');
  app.result = qs('#hc-result');
  app.linkBox = qs('#hc-link');
  app.profileLink = qs('#hc-profile');
  app.websiteLink = qs('#hc-website');
  const copyBtn = app.copyBtn = qs('#hc-copy');
  const pngBtn = app.pngBtn = qs('#hc-png');
  const imageBtn = app.imageBtn = qs('#hc-image');
  app.buttons = [copyBtn, pngBtn, imageBtn];
  imageBtn.hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);

  app.state = link.parse(location.search);
  app.data = null;       // { model, at, from, problem } of the card on screen
  app.parts = {};        // calendar and overview of the chosen year, as they come
  app.waiting = [];      // the ones still on their way
  app.missed = [];       // the ones that did not come
  app.still = 0;         // until when the arriving card is left alone
  app.picture = '';      // its avatar as a data address
  app.running = null;    // AbortController of the request in flight
});
