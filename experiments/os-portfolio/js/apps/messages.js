// ===== MESSAGES =====
// Conversation 0 is a rule-based auto-reply chat that answers only from the portfolio data.
// The rest are the endorsements, rendered as incoming iMessage threads.
var msgState = { cur: 'me', seen: {}, me: [], busy: false, filter: '' };

function msgInitials(n) { return n.split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase(); }

function msgConvos() {
  var list = [{ id: 'me', name: PERSON.name, sub: 'Auto-reply · Ask me anything', avatar: PERSON.avatar, me: true }];
  TESTIMONIALS.forEach(function (t, i) { list.push({ id: 't' + i, name: t.name, sub: t.role + ', ' + t.org, avatar: t.logo, preview: t.text, t: t, idx: i }); });
  return list;
}

function msgAvatar(c, cls) {
  return '<span class="' + (cls || 'm-av') + (c.me ? ' me' : '') + '">' + (c.avatar ? '<img src="' + c.avatar + '" alt="" onerror="this.remove()">' : '') + '<i>' + msgInitials(c.name) + '</i></span>';
}

function getMessagesContent() {
  return '<div class="ms-side">' +
      '<div class="ms-side-top win-drag"><label class="search-field" data-nodrag>' + sym('search', 13) + '<input placeholder="Search" oninput="msgFilter(this.value)" autocomplete="off" spellcheck="false"></label></div>' +
      '<div class="ms-list" id="ms-list"></div>' +
    '</div>' +
    '<div class="ms-main">' +
      '<div class="ms-head win-drag" id="ms-head"></div>' +
      '<div class="ms-thread" id="ms-thread"></div>' +
      '<div class="ms-chips" id="ms-chips"></div>' +
      '<form class="ms-compose" id="ms-compose" onsubmit="msgSend(event)">' +
        '<input id="ms-input" placeholder="iMessage" autocomplete="off" spellcheck="false">' +
        '<button type="submit" class="ms-send" id="ms-send" aria-label="Send">' + sym('send', 14) + '</button>' +
      '</form>' +
    '</div>';
}

function initMessages(el, opts) {
  msgRenderList();
  var o = opts || {};
  var id = typeof o.chat === 'number' ? 't' + o.chat : (o.chat || msgState.cur || 'me');
  msgSelect(id);
}
function messagesOpen(o) { if (o && o.chat !== undefined) msgSelect(typeof o.chat === 'number' ? 't' + o.chat : o.chat); }

function msgFilter(q) { msgState.filter = (q || '').toLowerCase(); msgRenderList(); }

function msgRenderList() {
  var list = document.getElementById('ms-list');
  if (!list) return;
  var q = msgState.filter;
  list.innerHTML = msgConvos().filter(function (c) { return !q || (c.name + ' ' + c.sub).toLowerCase().indexOf(q) > -1; }).map(function (c) {
    var prev = c.me ? (msgState.me.length ? msgState.me[msgState.me.length - 1].text : c.sub) : c.preview;
    return '<button class="ms-row' + (c.id === msgState.cur ? ' selected' : '') + '" data-id="' + c.id + '" onclick="msgSelect(\'' + c.id + '\')">' + msgAvatar(c) +
      '<span class="ms-row-txt"><span class="ms-row-top"><b>' + esc(c.name) + '</b>' + (c.me ? '<em>Pinned</em>' : '<em>' + esc(c.t.org) + '</em>') + '</span><span class="ms-row-prev">' + esc(prev) + '</span></span></button>';
  }).join('');
}
