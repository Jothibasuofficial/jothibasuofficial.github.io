/* Messages: suggested questions and their answers. */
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
