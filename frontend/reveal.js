(() => {
  const motionTargets = {
    home: [
      '.utility-bar',
      '.site-header',
      '.hero-copy',
      '.operations-card',
      '.hero-bottom',
      '.proof-grid > *',
      '.grade-guide-layout > *',
      '.section-heading > *',
      '.capability-card',
      '.sector-card',
      '.delivery-layout > *',
      '.about-layout > *',
      '.contact-panel > *',
      '.site-footer > *'
    ],
    product: [
      '.utility-bar',
      '.site-header',
      '.product-breadcrumb',
      '.product-intro > *',
      '.product-overview > *',
      '.product-details-layout > *',
      '.request-layout > *',
      '.site-footer > *'
    ],
    about: [
      '.utility-bar',
      '.site-header',
      '.about-cover-copy',
      '.about-cover-index',
      '.about-cover-bottom',
      '.about-story-layout > *',
      '.about-method-heading > *',
      '.about-steps li',
      '.about-principles-layout > *',
      '.about-contact-panel > *',
      '.site-footer > *'
    ],
    admin: [
      '.admin-utility',
      '.admin-header',
      '.login-layout > *',
      '.login-panel',
      '.dashboard-toolbar > *',
      '.pricing-section',
      '.media-section',
      '.content-editor-heading',
      '.editor-sidebar',
      '.admin-category-section',
      '.form-actions',
      '.admin-footer'
    ]
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let revealObserver = null;
  let scrollFrame = 0;

  function getPageType() {
    if (document.body.classList.contains('admin-page')) return 'admin';
    if (document.body.classList.contains('product-page')) return 'product';
    if (document.body.classList.contains('about-page')) return 'about';
    return 'home';
  }

  function getRevealVariant(element) {
    if (element.matches('.product-photo, .about-story-photo, .operations-photo')) return 'wipe';
    return '';
  }

  function revealElement(element, delay) {
    if (prefersReducedMotion.matches || element.hasAttribute('data-scroll-reveal')) return;
    element.dataset.scrollReveal = '';
    const variant = getRevealVariant(element);
    if (variant) element.dataset.revealVariant = variant;
    element.style.setProperty('--scroll-reveal-delay', `${delay}ms`);
    revealObserver.observe(element);
  }

  function initializeReveals() {
    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) return;

    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -28px 0px' });

    const targets = motionTargets[getPageType()];
    targets.forEach((selector) => {
      const elements = [...document.querySelectorAll(selector)];
      elements.forEach((element, index) => {
        revealElement(element, Math.min(index, 4) * 60);
      });
    });
    if (document.querySelector('[data-scroll-reveal]')) {
      document.documentElement.classList.add('scroll-reveal-ready');
    }

    const editor = document.getElementById('content-fields');
    if (editor) {
      new MutationObserver((records) => {
        records.forEach((record) => {
          record.addedNodes.forEach((node) => {
            if (!(node instanceof Element)) return;
            if (node.matches('.admin-category-section')) revealElement(node, 0);
            node.querySelectorAll('.admin-category-section').forEach((item) => revealElement(item, 0));
          });
        });
      }).observe(editor, { childList: true, subtree: true });
    }
  }

  function updateScrollState() {
    const scrollableDistance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableDistance > 0 ? window.scrollY / scrollableDistance : 0;
    const bar = document.querySelector('.site-scroll-progress > span');
    if (bar) bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;

    document.querySelectorAll('.site-header, .admin-header').forEach((header) => {
      header.classList.toggle('is-scrolled', window.scrollY > 20);
    });
    scrollFrame = 0;
  }

  function initializeScrollFeedback() {
    const progress = document.createElement('div');
    progress.className = 'site-scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<span></span>';
    document.body.prepend(progress);

    const requestUpdate = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(updateScrollState);
    };
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    if ('ResizeObserver' in window) {
      new ResizeObserver(requestUpdate).observe(document.documentElement);
    }
    updateScrollState();
  }

  function initializeSectionNavigation() {
    const navigation = document.getElementById('primary-navigation');
    if (!navigation || !('IntersectionObserver' in window)) return;

    const links = [...navigation.querySelectorAll('a[href^="#"]:not(.button)')];
    const sections = links
      .map((link) => {
        const section = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        return section ? { link, section } : null;
      })
      .filter(Boolean);
    if (!sections.length) return;

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((first, second) => second.intersectionRatio - first.intersectionRatio)[0];
      if (!visible) return;

      sections.forEach(({ link, section }) => {
        if (section === visible.target) link.setAttribute('aria-current', 'location');
        else if (link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
      });
    }, { threshold: [0.12, 0.35, 0.6], rootMargin: '-18% 0px -58% 0px' });

    sections.forEach(({ section }) => observer.observe(section));
  }

  function initializeMenuDismissal() {
    const navigation = document.getElementById('primary-navigation');
    const toggle = document.querySelector('.menu-toggle');
    if (!navigation || !toggle) return;

    function closeMenu({ restoreFocus } = {}) {
      if (!navigation.classList.contains('is-open')) return;
      navigation.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      const label = toggle.querySelector('.sr-only');
      if (label) label.textContent = 'Buka menu';
      if (restoreFocus) toggle.focus();
    }

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      closeMenu({ restoreFocus: true });
    });

    document.addEventListener('click', (event) => {
      if (navigation.contains(event.target) || toggle.contains(event.target)) return;
      closeMenu();
    });
  }

  function initializeMotion() {
    initializeScrollFeedback();
    initializeReveals();
    initializeSectionNavigation();
    initializeMenuDismissal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeMotion, { once: true });
  } else {
    initializeMotion();
  }
})();
