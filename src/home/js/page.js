    function switchView(v) {
      try { localStorage.setItem('jb-view', v); } catch (e) {}
      if (v === 'os') window.location.href = 'experiments/os-portfolio/index.html';
    }
    const htmlEl = document.documentElement;
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const themeIcon = document.getElementById('theme-icon');
    const yearSpan = document.getElementById('year');
    yearSpan.textContent = new Date().getFullYear();
