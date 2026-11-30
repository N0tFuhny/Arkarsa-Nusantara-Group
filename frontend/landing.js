document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.querySelector('.menu-toggle');
  const navigation = document.getElementById('primary-navigation');
  const menuLabel = menuToggle?.querySelector('.sr-only');
  if (!menuToggle || !navigation || !menuLabel) return;

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    navigation.classList.toggle('is-open', !isOpen);
    menuLabel.textContent = isOpen ? 'Buka menu' : 'Tutup menu';
  });

  navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
    menuLabel.textContent = 'Buka menu';
  }));
});
