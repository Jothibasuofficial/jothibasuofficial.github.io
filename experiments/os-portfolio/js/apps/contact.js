// ===== CONTACT APP CONTROLLER =====
function getContactContent() {
  return '<div class="contact-scroll">' +
    '<div class="contact-title">Get In Touch</div>' +
    '<div class="contact-sub">I\'m always open to discussing new projects, creative ideas, or opportunities.</div>' +
    '<form id="contact-form" onsubmit="submitContactForm(event)">' +
      '<div class="form-field" id="ff-name">' +
        '<input class="form-input" id="cf-name" type="text" autocomplete="name" ' +
          'oninput="checkFieldValue(\'ff-name\',this)" onfocus="checkFieldValue(\'ff-name\',this)" onblur="checkFieldValue(\'ff-name\',this)">' +
        '<label class="form-label">Full Name</label>' +
      '</div>' +
      '<div class="form-field" id="ff-email">' +
        '<input class="form-input" id="cf-email" type="email" autocomplete="email" ' +
          'oninput="checkFieldValue(\'ff-email\',this)" onfocus="checkFieldValue(\'ff-email\',this)" onblur="checkFieldValue(\'ff-email\',this)">' +
        '<label class="form-label">Email Address</label>' +
      '</div>' +
      '<div class="form-field" id="ff-msg" style="position:relative;">' +
        '<textarea class="form-input" id="cf-msg" rows="4" ' +
          'oninput="checkFieldValue(\'ff-msg\',this)" onfocus="checkFieldValue(\'ff-msg\',this)" onblur="checkFieldValue(\'ff-msg\',this)"></textarea>' +
        '<label class="form-label" style="top:16px;transform:none;">Message</label>' +
      '</div>' +
      '<button type="submit" class="send-btn" id="send-btn">' +
        '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M14.5 1.5l-13 5.5 5.5 2 2 5.5 5.5-13z" fill="currentColor"/><path d="M7 9l4.5-4.5" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg>' +
        'Send Message' +
      '</button>' +
    '</form>' +
  '</div>';
}

function checkFieldValue(fieldId, input) {
  var field = document.getElementById(fieldId);
  if (!field) return;
  if (input.value.trim() || document.activeElement === input) {
    field.classList.add('has-value');
  } else {
    field.classList.remove('has-value');
  }
}

function initContactForm() {}

function submitContactForm(e) {
  e.preventDefault();
  var name = document.getElementById('cf-name');
  var email = document.getElementById('cf-email');
  var msg = document.getElementById('cf-msg');
  var btn = document.getElementById('send-btn');
  var valid = true;

  [name, email, msg].forEach(function (f) {
    if (!f || !f.value.trim()) {
      if (f) {
        f.classList.add('shake');
        setTimeout(function () { f.classList.remove('shake'); }, 500);
      }
      valid = false;
    }
  });

  if (email && email.value && !email.value.includes('@')) {
    email.classList.add('shake');
    setTimeout(function () { email.classList.remove('shake'); }, 500);
    valid = false;
  }

  if (!valid) return;

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div> Sending…';
    setTimeout(function () {
      btn.innerHTML = '✓ Sent!';
      btn.style.background = '#28C840';

      var toast = document.getElementById('success-toast');
      if (toast) {
        toast.classList.add('show');
        setTimeout(function () { toast.classList.remove('show'); }, 3000);
      }

      showNotification('✉️', 'Contact', 'Message Sent!', 'I\'ll get back to you soon.');

      setTimeout(function () {
        btn.disabled = false;
        btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M14.5 1.5l-13 5.5 5.5 2 2 5.5 5.5-13z" fill="currentColor"/><path d="M7 9l4.5-4.5" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg> Send Message';
        btn.style.background = '';
        if (name) name.value = '';
        if (email) email.value = '';
        if (msg) msg.value = '';
        ['ff-name', 'ff-email', 'ff-msg'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.classList.remove('has-value');
        });
      }, 2000);
    }, 1500);
  }
}
