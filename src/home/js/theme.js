
    // THEME TOGGLE
    const syncTheme = (mode) => {
      if (mode === 'dark') {
        htmlEl.classList.add('dark');
        themeIcon.className = 'fa-solid fa-moon text-indigo-400';
      } else {
        htmlEl.classList.remove('dark');
        themeIcon.className = 'fa-solid fa-sun text-amber-500';
      }
      localStorage.setItem('jb-portfolio-theme', mode);
    };

    themeToggleBtn.addEventListener('click', () => {
      syncTheme(htmlEl.classList.contains('dark') ? 'light' : 'dark');
    });

    syncTheme(localStorage.getItem('jb-portfolio-theme') || 'light');

    // SCROLL REVEAL ANIMATIONS
    const revealCallback = (entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal');
          // If it's a stagger container or has stagger items, handle children
          if (entry.target.classList.contains('stagger-container')) {
            const items = entry.target.querySelectorAll('.stagger-item');
            items.forEach((item, index) => {
              setTimeout(() => {
                item.classList.add('reveal');
              }, index * 100);
            });
          }
          observer.unobserve(entry.target);
        }
      });
    };

    const revealObserver = new IntersectionObserver(revealCallback, { threshold: 0.1 });

    document.querySelectorAll('.reveal-content, .reveal-slide-up, .reveal-slide-left, .reveal-slide-right, .reveal-zoom-in, .testimonial-card').forEach(el => {
      revealObserver.observe(el);
    });

    // Stagger items that are not in a container will be handled by their own observer or a parent
    document.querySelectorAll('.stagger-item').forEach((el, index) => {
      // Find the closest grid or flex container to use as a stagger group
      const container = el.parentElement;
      if (container && !container.dataset.observed) {
        container.classList.add('stagger-container');
        container.dataset.observed = "true";
        revealObserver.observe(container);
      }
    });
