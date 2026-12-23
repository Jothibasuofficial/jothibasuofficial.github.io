/* Messages: bubbles and the typing dots. */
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
