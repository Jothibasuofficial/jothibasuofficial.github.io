
/**
 * Shared Theme Logic for Experiments
 */

(function() {
    const htmlEl = document.documentElement;
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const themeIcon = document.getElementById('theme-icon');

    const syncTheme = (mode) => {
        if (mode === 'dark') {
            htmlEl.classList.add('dark');
            htmlEl.classList.remove('light');
            if (themeIcon) themeIcon.className = 'fa-solid fa-moon text-indigo-400';
        } else {
            htmlEl.classList.add('light');
            htmlEl.classList.remove('dark');
            if (themeIcon) themeIcon.className = 'fa-solid fa-sun text-amber-500';
        }
        localStorage.setItem('jb-portfolio-theme', mode);
    };

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            syncTheme(htmlEl.classList.contains('dark') ? 'light' : 'dark');
        });
    }

    // Initialize theme
    const savedTheme = localStorage.getItem('jb-portfolio-theme') || 'light';
    syncTheme(savedTheme);

    // Magnetic effect for toggle button
    if (themeToggleBtn && themeToggleBtn.classList.contains('magnetic-wrap')) {
        window.addEventListener('mousemove', (e) => {
            const { clientX: mx, clientY: my } = e;
            const rect = themeToggleBtn.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const distanceX = mx - centerX;
            const distanceY = my - centerY;
            const distance = Math.sqrt(distanceX**2 + distanceY**2);

            if (distance < 100) {
                const pullX = distanceX * 0.3;
                const pullY = distanceY * 0.3;
                themeToggleBtn.style.transform = `translate(${pullX}px, ${pullY}px)`;
            } else {
                themeToggleBtn.style.transform = '';
            }
        });
    }
})();
