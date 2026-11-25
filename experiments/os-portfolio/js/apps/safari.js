// ===== SAFARI BROWSER APP =====
function getSafariContent() {
  return '<div style="display:flex;flex-direction:column;width:100%;height:100%;">' +
    '<div class="safari-toolbar">' +
      '<button class="safari-nav-btn" onclick="safariGoBack()" title="Back"><svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M10.5 3.5L6 8l4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<button class="safari-nav-btn" onclick="safariGoForward()" title="Forward"><svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M5.5 3.5L10 8l-4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<button class="safari-nav-btn" onclick="safariReload()" title="Reload"><svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M13.5 8A5.5 5.5 0 113.8 4.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M3.8 1.5v3h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<div class="safari-url-wrap">' +
        '<span class="safari-lock"><svg width="10" height="12" viewBox="0 0 12 14" fill="none"><rect x="1" y="5.5" width="10" height="8" rx="2" fill="currentColor"/><path d="M3.5 5.5V3.75a2.5 2.5 0 015 0V5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>' +
        '<input class="safari-url" id="safari-url" value="jothibasuofficial.github.io" onkeydown="safariNavigate(event)">' +
      '</div>' +
      '<button class="safari-nav-btn" title="Share"><svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M8 1.5v8.5M5 4.5l3-3 3 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 7.5v6a1 1 0 001 1h8a1 1 0 001-1v-6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>' +
      '<button class="safari-nav-btn" title="New Tab"><svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' +
    '</div>' +
    '<iframe id="safari-iframe" class="safari-iframe" src="https://jothibasuofficial.github.io" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>' +
  '</div>';
}

function initSafari() {}

function safariGoBack() {
  showNotification('🧭', 'Safari', 'Navigation', 'No previous page');
}

function safariGoForward() {
  showNotification('🧭', 'Safari', 'Navigation', 'No next page');
}

function safariReload() {
  var iframe = document.getElementById('safari-iframe');
  if (iframe) {
    var src = iframe.src;
    iframe.src = '';
    iframe.src = src;
  }
}

function safariNavigate(e) {
  if (e.key !== 'Enter') return;
  var val = document.getElementById('safari-url').value;
  var url = val.startsWith('http') ? val : 'https://' + val;
  var iframe = document.getElementById('safari-iframe');
  if (iframe) iframe.src = url;
}
