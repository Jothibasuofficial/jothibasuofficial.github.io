// ===== TEXTEDIT / ABOUT ME APP =====
function getTextEditContent() {
  var skills = (typeof SKILLS !== 'undefined' ? SKILLS : []).flat().map(function (s) {
    return '<span class="skill-chip">' + s + '</span>';
  }).join('');

  var exps = (typeof EXPERIENCE !== 'undefined' ? EXPERIENCE : []).map(function (e) {
    return '<div class="exp-item">' +
      '<div class="exp-role">' + e.role + '</div>' +
      '<div class="exp-company">' + e.company + '</div>' +
      '<div class="exp-period">' + e.period + '</div>' +
      '<div class="exp-desc">' + e.desc + '</div>' +
    '</div>';
  }).join('');

  return '<div class="about-scroll">' +
    '<div class="about-header">' +
      '<img class="about-avatar" src="../../2018/images/jb_new.jpg" alt="Jothibasu" onerror="this.style.background=\'linear-gradient(135deg,#007AFF,#5856D6)\';this.src=\'\'">' +
      '<div>' +
        '<div class="about-name">Jothibasu</div>' +
        '<div class="about-role">Full Stack Engineer &amp; CTO</div>' +
      '</div>' +
    '</div>' +
    '<div class="about-bio">With over a decade of multi-disciplinary experience, I bridge the gap between complex architectural requirements and high-performance execution. I specialize in designing scalable back-end infrastructures and intuitive front-end ecosystems that drive business value and technical excellence.</div>' +
    '<div><div class="about-section-title">Core Expertise</div><div class="skill-chips">' + skills + '</div></div>' +
    '<div><div class="about-section-title">Experience</div>' + exps + '</div>' +
    '<div><div class="about-section-title">Education</div>' +
      '<div class="exp-item"><div class="exp-role">B.E. Computer Science &amp; Engineering</div><div class="exp-company">Anna University</div><div class="exp-period">2012–2016</div></div>' +
    '</div>' +
    '<div><div class="about-section-title">Connect</div>' +
      '<div class="connect-row">' +
        '<button class="connect-btn" onclick="copyEmail(this)"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" style="vertical-align:-2px;margin-right:6px;"><rect x="1.5" y="3" width="13" height="10" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M2.5 4l5.5 4.5 5.5-4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Copy Email</button>' +
        '<a href="https://github.com/jothibasuofficial" target="_blank"><button class="connect-btn secondary">GitHub</button></a>' +
        '<a href="https://linkedin.com/in/jothibasuofficial" target="_blank"><button class="connect-btn secondary">LinkedIn</button></a>' +
        '<a href="../../2019/docs/Jothibasu_New.pdf" download><button class="connect-btn secondary">Download CV</button></a>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function copyEmail(btn) {
  var email = 'jothibasuofficial@gmail.com';
  if (navigator.clipboard) {
    navigator.clipboard.writeText(email).then(function () {
      var orig = btn.textContent;
      btn.textContent = '✓ Copied!';
      setTimeout(function () { btn.textContent = orig; }, 2000);
    });
  } else {
    btn.textContent = '✓ Copied!';
    setTimeout(function () { btn.textContent = '✉️ Copy Email'; }, 2000);
  }
}
