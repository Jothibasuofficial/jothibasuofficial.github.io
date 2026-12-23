/* Messages: one conversation. */
function msgSelect(id) {
  var c = msgConvos().find(function (x) { return x.id === id; });
  if (!c) c = msgConvos()[0];
  msgState.cur = c.id;
  msgState.token = (msgState.token || 0) + 1; // cancels in-flight animations of the previous thread
  msgRenderList();
  var head = document.getElementById('ms-head');
  if (head) head.innerHTML = msgAvatar(c, 'm-av lg') + '<div class="ms-head-name">' + esc(c.name) + '<small>' + esc(c.me ? 'Auto-reply · replies come from my portfolio data' : c.sub) + '</small></div>';
  var thread = document.getElementById('ms-thread');
  var input = document.getElementById('ms-input'), send = document.getElementById('ms-send');
  var chips = document.getElementById('ms-chips');
  if (!thread) return;
  thread.innerHTML = '';
  if (c.me) {
    input.disabled = false; send.disabled = false; input.placeholder = 'iMessage';
    chips.style.display = '';
    msgChips();
    if (!msgState.me.length) {
      msgState.me = [];
      msgPushMe('in', 'Hey! 👋 I’m Jothibasu — ' + PERSON.role + '.', true);
      msgPushMe('in', 'Ask me about my projects, stack or experience — or tap a suggestion below.', true);
    } else {
      msgState.me.forEach(function (m) { msgBubble(m.dir, m.text, m.chip, true); });
    }
  } else {
    input.disabled = true; send.disabled = true; input.value = ''; input.placeholder = 'Endorsement · read-only';
    chips.style.display = 'none';
    msgEndorsement(c);
  }
  thread.scrollTop = thread.scrollHeight;
}

function msgEndorsement(c) {
  var t = c.t, token = msgState.token;
  var sentences = t.text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [t.text];
  var chunks = [], cur = '';
  sentences.forEach(function (s) { if ((cur + s).length > 150 && cur) { chunks.push(cur.trim()); cur = s; } else cur += s; });
  if (cur.trim()) chunks.push(cur.trim());
  var thread = document.getElementById('ms-thread');
  var day = document.createElement('div');
  day.className = 'ms-day';
  day.innerHTML = '<b>Recommendation</b> · ' + esc(t.role) + ', ' + esc(t.org);
  thread.appendChild(day);
  var done = function () {
    if (token !== msgState.token) return;
    var cap = document.createElement('div');
    cap.className = 'ms-attrib';
    cap.innerHTML = 'Read · Endorsed by <b>' + esc(t.name) + '</b>';
    thread.appendChild(cap);
    thread.scrollTop = thread.scrollHeight;
  };
  if (msgState.seen[c.id]) { chunks.forEach(function (x) { msgBubble('in', x, null, true); }); done(); return; }
  msgState.seen[c.id] = true;
  var i = 0;
  var step = function () {
    if (token !== msgState.token) return;
    if (i >= chunks.length) { msgTyping(false); done(); return; }
    msgTyping(true);
    setTimeout(function () {
      if (token !== msgState.token) return;
      msgTyping(false);
      msgBubble('in', chunks[i++], null, false);
      setTimeout(step, 260);
    }, Math.min(1100, 380 + chunks[i].length * 7));
  };
  step();
}
