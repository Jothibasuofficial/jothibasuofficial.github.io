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

function msgBubble(dir, text, chip, instant) {
  var thread = document.getElementById('ms-thread');
  if (!thread) return null;
  var b = document.createElement('div');
  b.className = 'bubble ' + dir + (instant ? '' : ' pop');
  b.innerHTML = esc(text).replace(/\n/g, '<br>');
  thread.appendChild(b);
  if (chip) {
    var a = document.createElement('div');
    a.className = 'bubble-actions ' + dir;
    a.innerHTML = chip.map(function (c) { return '<button class="pill act" onclick="' + c.run + '">' + esc(c.label) + '</button>'; }).join('');
    thread.appendChild(a);
  }
  thread.scrollTop = thread.scrollHeight;
  return b;
}

function msgTyping(on) {
  var thread = document.getElementById('ms-thread');
  if (!thread) return;
  var t = document.getElementById('ms-typing');
  if (on && !t) {
    t = document.createElement('div');
    t.id = 'ms-typing'; t.className = 'bubble in typing';
    t.innerHTML = '<i></i><i></i><i></i>';
    thread.appendChild(t);
    thread.scrollTop = thread.scrollHeight;
  } else if (!on && t) t.remove();
}

function msgPushMe(dir, text, instant, chip) {
  msgState.me.push({ dir: dir, text: text, chip: chip });
  if (msgState.cur === 'me') msgBubble(dir, text, chip, instant);
  msgRenderList();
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

/* ---------- Auto-reply (chat with "me") ---------- */
var MSG_SUGGEST = ['What do you build?', 'Show me your projects', 'What’s your tech stack?', 'Are you available?'];

function msgChips() {
  var chips = document.getElementById('ms-chips');
  if (!chips) return;
  chips.innerHTML = MSG_SUGGEST.map(function (s) { return '<button class="pill" onclick="msgAsk(this.textContent)">' + esc(s) + '</button>'; }).join('');
}

function msgAsk(text) { var i = document.getElementById('ms-input'); if (i && !i.disabled) { i.value = text; msgSend(); } }

function msgSend(e) {
  if (e) e.preventDefault();
  var input = document.getElementById('ms-input');
  if (!input || input.disabled || msgState.busy) return;
  var text = input.value.trim();
  if (!text) return;
  input.value = '';
  msgPushMe('out', text, false);
  var reply = msgAnswer(text);
  msgState.busy = true;
  var token = msgState.token;
  msgTyping(true);
  setTimeout(function () {
    msgTyping(false);
    msgState.busy = false;
    if (token !== msgState.token && msgState.cur !== 'me') { msgState.me.push({ dir: 'in', text: reply.text, chip: reply.chip }); msgRenderList(); return; }
    msgPushMe('in', reply.text, false, reply.chip);
  }, 650 + Math.min(900, reply.text.length * 6));
}

function msgAnswer(q) {
  var s = q.toLowerCase();
  var has = function (re) { return re.test(s); };
  var cur = EXPERIENCE[0];
  if (has(/\b(hi|hello|hey|hola|yo|sup)\b/)) return { text: 'Hey there! 👋 Great to meet you. Want a quick tour of my work, my stack, or how to reach me?' };
  if (has(/project|build|built|ship|product|portfolio|work on|case stud/)) return {
    text: 'I’ve shipped ' + PROJECTS.length + ' production ecosystems — ' + PROJECTS.slice(0, 4).map(function (p) { return p.name; }).join(', ') + ' and more — across audit, compliance, fintech, healthcare and event-tech. I’ve also built ' + LABS.length + ' interactive playgrounds.',
    chip: [{ label: 'Open Projects', run: "openOrFocusWindow('finder',{loc:'projects'})" }, { label: 'Open Playgrounds', run: "openOrFocusWindow('finder',{loc:'playgrounds'})" }] };
  if (has(/stack|tech|skill|language|framework|tool|cloud|react|node|angular|mongo|docker/)) return {
    text: 'Day to day: React / React Native / Angular on the front, Node.js + MongoDB / MySQL / Redis behind it, deployed on Docker & Kubernetes across GCP, AWS and DigitalOcean. I also design in Sketch and Adobe XD.',
    chip: [{ label: 'See all tools', run: "openOrFocusWindow('notes',{note:'skills'})" }] };
  if (has(/experience|career|job|role|cto|work history|background|company|smart audit|strakin/)) return {
    text: 'I’m currently Co-Founder & ' + cur.role + ' at ' + cur.company + ' (' + cur.period + '). At Smart Audit I was CTO for five years and started as a Full Stack Engineer. Before that: Founding Engineer at Strakin and Founder & CEO of Search Anything.',
    chip: [{ label: 'View experience', run: "openOrFocusWindow('notes',{note:'experience'})" }] };
  if (has(/educat|degree|college|study|university|school/)) return { text: 'I hold a B.E. in Computer Science Engineering from Chennai Institute of Technology (2014–2018, 8/10 CGPA).', chip: [{ label: 'Education', run: "openOrFocusWindow('notes',{note:'education'})" }] };
  if (has(/resume|cv\b|curriculum/)) return { text: 'Here you go — my latest resume as a PDF.', chip: [{ label: 'Download Resume', run: "handleAction('resume')" }] };
  if (has(/hire|available|availability|contact|email|reach|talk|connect|collab|freelance|opportunit/)) return {
    text: 'I’m open to interesting conversations. Email is the fastest way to reach me — ' + PERSON.email + '. I’ll open a draft for you.',
    chip: [{ label: 'Write an email', run: "openOrFocusWindow('mail')" }, { label: 'LinkedIn', run: "window.open(PERSON.links.linkedin,'_blank')" }] };
  if (has(/write|blog|article|medium|read/)) return { text: 'I write about engineering careers, algorithms and how things work. Have a look at my library.', chip: [{ label: 'Open Books', run: "openOrFocusWindow('books')" }] };
  if (has(/who|about|yourself|introduce/)) return { text: PERSON.bio, chip: [{ label: 'About me', run: "openOrFocusWindow('notes',{note:'about'})" }] };
  if (has(/thank|thanks|cool|great|nice|awesome|wow/)) return { text: 'Thank you! 🙌 If you’d like to chat properly, drop me an email.', chip: [{ label: 'Write an email', run: "openOrFocusWindow('mail')" }] };
  return { text: 'I’m a simple auto-responder, so I might have missed that. Try asking about my projects, tech stack, experience or resume — or email me directly and I’ll reply myself.', chip: [{ label: 'Write an email', run: "openOrFocusWindow('mail')" }] };
}
