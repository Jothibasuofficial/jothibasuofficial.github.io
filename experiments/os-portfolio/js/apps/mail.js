// ===== MAIL (compose → opens the visitor's own mail client via mailto:) =====
// This is a static site with no backend, so "Send" hands the message to the visitor's mail app
// (and always offers Copy email as a fallback) rather than pretending to deliver it.
var mailDraft = { name: '', from: '', subject: '', body: '' };

function getMailContent() {
  return '<div class="ml-bar win-drag"><div class="ml-title">New Message</div>' +
      '<div class="ml-actions" data-nodrag><button class="tb-btn" aria-label="Discard draft" title="Discard" onclick="mailDiscard()">' + sym('xmark', 15) + '</button>' +
      '<button class="btn btn-primary btn-send" id="ml-send" onclick="mailSend()">' + sym('send', 14) + ' Send</button></div></div>' +
    '<div class="ml-body" id="ml-body">' +
      '<div class="ml-form" id="ml-form">' +
        '<div class="ml-field"><label>To:</label><span class="ml-chip"><img src="' + PERSON.avatar + '" alt="">' + PERSON.name + ' <i>&lt;' + PERSON.email + '&gt;</i></span></div>' +
        '<div class="ml-field"><label for="ml-name">Name:</label><input id="ml-name" placeholder="Your name" autocomplete="name" oninput="mailKeep()"></div>' +
        '<div class="ml-field"><label for="ml-from">From:</label><input id="ml-from" type="email" placeholder="you@example.com" autocomplete="email" oninput="mailKeep()"></div>' +
        '<div class="ml-field"><label for="ml-subject">Subject:</label><input id="ml-subject" placeholder="Let’s work together" oninput="mailKeep()"></div>' +
        '<textarea class="ml-text" id="ml-text" placeholder="Hi Jothibasu, …" oninput="mailKeep()"></textarea>' +
        '<div class="ml-foot"><span>Sending opens your mail app with this message ready to go.</span>' +
          '<div class="ml-alt"><button class="pill" onclick="copyText(PERSON.email,\'Email copied\')">Copy email</button><a class="pill" href="' + PERSON.links.linkedin + '" target="_blank" rel="noopener">LinkedIn</a></div></div>' +
      '</div>' +
      '<div class="ml-done" id="ml-done"><div class="ml-done-ico">' + sym('check', 34) + '</div><h2>Draft ready</h2><p>Your mail app should open with the message addressed to <b>' + PERSON.email + '</b>. If nothing opened, copy my address and send it from anywhere.</p>' +
        '<div class="row"><button class="btn btn-primary" onclick="copyText(PERSON.email,\'Email copied\')">Copy email</button><button class="btn" onclick="mailAgain()">Write another</button></div></div>' +
    '</div>';
}

function initMail(el, opts) {
  var o = opts || {};
  if (o.subject) mailDraft.subject = o.subject;
  if (o.body) mailDraft.body = o.body;
  mailRestore();
  var f = document.getElementById(mailDraft.name ? (mailDraft.from ? 'ml-subject' : 'ml-from') : 'ml-name');
  if (f) setTimeout(function () { f.focus(); }, 80);
}
function mailOpen(o) {
  if (!o) return;
  if (o.subject) mailDraft.subject = o.subject;
  if (o.body) mailDraft.body = o.body;
  mailRestore();
}

function mailRestore() {
  var set = function (id, v) { var n = document.getElementById(id); if (n) n.value = v || ''; };
  set('ml-name', mailDraft.name); set('ml-from', mailDraft.from); set('ml-subject', mailDraft.subject); set('ml-text', mailDraft.body);
}
function mailKeep() {
  var v = function (id) { var n = document.getElementById(id); return n ? n.value : ''; };
  mailDraft = { name: v('ml-name'), from: v('ml-from'), subject: v('ml-subject'), body: v('ml-text') };
}

function mailShake(id) {
  var n = document.getElementById(id);
  if (!n) return;
  n.classList.remove('shake'); void n.offsetWidth; n.classList.add('shake');
  n.focus();
  setTimeout(function () { n.classList.remove('shake'); }, 500);
}

function mailSend() {
  mailKeep();
  var d = mailDraft;
  if (!d.name.trim()) return mailShake('ml-name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.from.trim())) return mailShake('ml-from');
  if (!d.body.trim()) return mailShake('ml-text');
  var subject = d.subject.trim() || 'Hello from your portfolio';
  var body = d.body.trim() + '\n\n— ' + d.name.trim() + ' (' + d.from.trim() + ')';
  var url = 'mailto:' + PERSON.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  var form = document.getElementById('ml-form'), done = document.getElementById('ml-done'), body_ = document.getElementById('ml-body');
  if (body_) body_.classList.add('sent');
  if (form) form.classList.add('flying');
  setTimeout(function () { if (done) done.classList.add('show'); }, 380);
  showNotification(appIconSrc('mail'), 'Mail', 'Opening your mail app…', 'Message to ' + PERSON.name + ' is ready to send.');
  setTimeout(function () { window.location.href = url; }, 420);
}

function mailAgain() {
  mailDraft = { name: mailDraft.name, from: mailDraft.from, subject: '', body: '' };
  var form = document.getElementById('ml-form'), done = document.getElementById('ml-done'), body = document.getElementById('ml-body');
  if (body) body.classList.remove('sent');
  if (form) form.classList.remove('flying');
  if (done) done.classList.remove('show');
  mailRestore();
}

function mailDiscard() {
  mailDraft = { name: mailDraft.name, from: mailDraft.from, subject: '', body: '' };
  mailRestore();
  showToast('Draft discarded');
}
