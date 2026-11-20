// ===== SAFARI BROWSER APP =====
function getSafariContent() {
  return '<div style="display:flex;flex-direction:column;width:100%;height:100%;">' +
    '<div class="safari-toolbar">' +
      '<button class="safari-nav-btn" onclick="safariGoBack()" title="Back"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 12L6 8l4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' +
      '<button class="safari-nav-btn" onclick="safariGoForward()" title="Forward"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 12l4-4-4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' +
      '<button class="safari-nav-btn" onclick="safariReload()" title="Reload"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M13 8A5 5 0 112 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M13 4v4h-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' +
      '<div class="safari-url-wrap">' +
        '<span class="safari-lock"><svg width="10" height="12" viewBox="0 0 10 12" fill="none"><rect x="1" y="5" width="8" height="7" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M3 5V3.5a2 2 0 014 0V5" stroke="currentColor" stroke-width="1.3"/></svg></span>' +
        '<input class="safari-url" id="safari-url" value="jothibasuofficial.github.io" onkeydown="safariNavigate(event)">' +
      '</div>' +
      '<button class="safari-nav-btn" title="Share"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1v8M5 4L8 1l3 3M4 7H2v8h12V7h-2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>' +
      '<button class="safari-nav-btn" title="New Tab"><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><line x1="8" y1="3" x2="8" y2="13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' +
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
