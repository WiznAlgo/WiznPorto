(() => {
  const root = document.documentElement;
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = (() => { try { return localStorage.getItem('wiznalgo-theme'); } catch { return null; } })();
  if (savedTheme === 'dark') root.classList.add('dark');
  themeToggle?.addEventListener('click', () => {
    const change = () => {
      root.classList.toggle('dark');
      try { localStorage.setItem('wiznalgo-theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch {}
    };
    if (document.startViewTransition) document.startViewTransition(change); else change();
  });

  const languageToggle = document.getElementById('languageToggle');
  let language = 'en';
  languageToggle?.addEventListener('click', () => {
    language = language === 'en' ? 'id' : 'en';
    document.documentElement.lang = language;
    document.querySelectorAll('[data-en][data-id]').forEach((el) => {
      const value = el.dataset[language];
      if (value == null) return;
      // These copy fields intentionally allow only the authored inline emphasis markup.
      el.innerHTML = value;
    });
    languageToggle.innerHTML = language === 'en' ? 'EN <span>/</span> ID' : 'ID <span>/</span> EN';
  });

  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mainNav');
  menuToggle?.addEventListener('click', () => {
    const isOpen = nav?.classList.toggle('open') ?? false;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });
  nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
    nav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }));

  const filterButtons = document.querySelectorAll('.filter-button');
  const cards = document.querySelectorAll('.work-card, .featured-project');
  filterButtons.forEach((button) => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((b) => b.classList.toggle('is-active', b === button));
    cards.forEach((card) => {
      const categories = (card.dataset.category || '').split(' ');
      const show = filter === 'all' || categories.includes(filter);
      card.classList.toggle('is-hidden', !show);
    });
  }));

  const progress = document.getElementById('readingProgress');
  const backTop = document.getElementById('backTop');
  const updateScroll = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const amount = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    if (progress) progress.style.width = `${amount}%`;
    backTop?.classList.toggle('visible', window.scrollY > 520);
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();
  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    revealItems.forEach((el) => observer.observe(el));
  } else revealItems.forEach((el) => el.classList.add('is-visible'));
})();
