/* Status items and their popovers. */
/* ---------- Wi-Fi & Battery popovers (real values where the browser exposes them) ---------- */
var battRef = null, statusKind = null;

function closeStatusPop() {
  var pop = document.getElementById('status-pop');
  if (pop) pop.classList.remove('open');
  document.querySelectorAll('[data-pop].active').forEach(function (b) { b.classList.remove('active'); });
  statusKind = null;
}

function toggleStatusPop(kind) {
  if (statusKind === kind) { closeStatusPop(); return; }
  closeAllMenus();
  if (typeof closeControlCenter === 'function') closeControlCenter();
  statusKind = kind;
  var btn = document.querySelector('[data-pop="' + kind + '"]');
  if (btn) btn.classList.add('active');
  renderStatusPop();
  var pop = document.getElementById('status-pop');
  if (pop && btn) {
    var r = btn.getBoundingClientRect();
    pop.style.right = Math.max(8, window.innerWidth - r.right - 4) + 'px';
    pop.classList.add('open');
  }
}

function fmtDuration(s) {
  if (!isFinite(s) || s <= 0) return '';
  var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  if (m === 60) { h += 1; m = 0; }
  return (h ? h + ' h ' : '') + m + ' min';
}

function renderStatusPop() {
  var pop = document.getElementById('status-pop');
  if (!pop || !statusKind) return;
  var open = function (code) { return 'onclick="closeStatusPop();' + code + '"'; };
  if (statusKind === 'wifi') {
    var on = navigator.onLine, c = navigator.connection || {};
    var detail = [c.effectiveType ? String(c.effectiveType).toUpperCase() : '', c.downlink ? c.downlink + ' Mbps' : '', c.rtt ? c.rtt + ' ms latency' : ''].filter(Boolean).join(' · ');
    pop.innerHTML = '<div class="sp-head"><b>Wi-Fi</b><span class="sp-badge ' + (on ? 'ok' : 'off') + '">' + (on ? 'Connected' : 'Not connected') + '</span></div>' +
      '<div class="sp-row"><span class="sp-ico ' + (on ? 'on' : '') + '">' + sym('map', 15) + '</span><div><b>' + (on ? 'Internet reachable' : 'No internet connection') + '</b><i>' + (detail || (on ? 'Your browser reports an active connection' : 'Reconnect to load live content')) + '</i></div></div>' +
      '<div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Network Settings…</button>';
  } else {
    var b = battRef;
    if (!b) {
      pop.innerHTML = '<div class="sp-head"><b>Battery</b></div><div class="sp-row"><div><b>Not available</b><i>This browser doesn’t share battery information with web pages.</i></div></div><div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Battery Settings…</button>';
    } else {
      var pct = Math.round(b.level * 100), left = b.charging ? fmtDuration(b.chargingTime) : fmtDuration(b.dischargingTime);
      pop.innerHTML = '<div class="sp-head"><b>Battery</b><span class="sp-pct">' + pct + '%</span></div>' +
        '<div class="sp-bar"><i class="' + (b.charging ? 'chg' : pct <= 20 ? 'low' : '') + '" style="width:' + pct + '%"></i></div>' +
        '<div class="sp-kv"><span>Power Source</span><b>' + (b.charging ? 'Power Adapter' : 'Battery') + '</b></div>' +
        '<div class="sp-kv"><span>' + (b.charging ? 'Until full' : 'Time remaining') + '</span><b>' + (left || (b.charging && pct === 100 ? 'Fully charged' : 'Calculating…')) + '</b></div>' +
        '<div class="sp-sep"></div><button class="sp-link" ' + open("openOrFocusWindow('settings')") + '>Battery Settings…</button>';
    }
  }
}

/* ---------- Battery & network (real values where the browser exposes them) ---------- */
function initStatusItems() {
  var apply = function (b) {
    battRef = b;
    if (statusKind === 'battery') renderStatusPop();
    var fill = document.getElementById('battery-fill');
    var wrap = document.getElementById('mb-battery');
    var pct = Math.round(b.level * 100);
    if (fill) fill.setAttribute('width', Math.max(1.5, 14 * b.level).toFixed(1));
    if (wrap) {
      wrap.title = 'Battery: ' + pct + '%' + (b.charging ? ' · Charging' : '');
      wrap.classList.toggle('charging', !!b.charging);
      wrap.classList.toggle('low', pct <= 20 && !b.charging);
    }
  };
  if (navigator.getBattery) {
    navigator.getBattery().then(function (b) {
      apply(b);
      ['levelchange', 'chargingchange'].forEach(function (ev) { b.addEventListener(ev, function () { apply(b); }); });
    }).catch(function () {});
  }
  var wifi = document.getElementById('mb-wifi');
  var net = function () {
    if (statusKind === 'wifi') renderStatusPop();
    if (!wifi) return;
    wifi.classList.toggle('offline', !navigator.onLine);
    wifi.title = navigator.onLine ? 'Wi-Fi: Connected' : 'Wi-Fi: Not Connected';
  };
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  net();
}
