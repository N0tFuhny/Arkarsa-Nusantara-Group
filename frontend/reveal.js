(() => {
  const revealTargets = {
    home: [
      '.hero-copy',
      '.operations-card',
      '.proof-intro',
      '.proof-item',
      '.capability-card',
      '.sector-card',
      '.delivery-copy',
      '.delivery-details',
      '.about-layout > *',
      '.contact-panel > *'
    ],
    product: [
      '.product-intro > *',
      '.product-photo',
      '.product-facts',
      '.product-details-heading',
      '.product-description',
      '.request-intro',
      '.request-form'
    ],
    about: [
      '.about-cover-copy',
      '.about-cover-index',
      '.about-story-layout > *',
      '.about-method-heading > *',
      '.about-steps li',
      '.about-principles-layout > *',
      '.about-contact-panel > *'
    ]
  };

  function initializeScrollReveal() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;

    const pageType = document.body.classList.contains('product-page')
      ? 'product'
      : document.body.classList.contains('about-page')
        ? 'about'
        : 'home';
    const elements = revealTargets[pageType]
      .flatMap((selector) => [...document.querySelectorAll(selector)]);
    if (!elements.length) return;

    elements.forEach((element, index) => {
      element.dataset.scrollReveal = '';
      element.style.setProperty('--scroll-reveal-delay', String((index % 5) * 55) + 'ms');
    });
    document.documentElement.classList.add('scroll-reveal-ready');

    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -36px 0px'
    });

    elements.forEach((element) => observer.observe(element));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeScrollReveal, { once: true });
  } else {
    initializeScrollReveal();
  }
})();
