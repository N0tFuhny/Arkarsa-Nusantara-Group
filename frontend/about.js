const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.getElementById('primary-navigation');

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  navigation.classList.toggle('is-open', !isOpen);
  menuToggle.querySelector('.sr-only').textContent = isOpen ? 'Buka menu' : 'Tutup menu';
});

navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
  menuToggle.querySelector('.sr-only').textContent = 'Buka menu';
}));

async function loadAboutContact() {
  const response = await fetch('/api/settings', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json();
  const content = result.data?.content;
  const number = content?.contact?.whatsappNumber;
  if (!result.success || !/^\d{8,15}$/.test(number)) {
    throw new Error('Kontak sales tidak valid');
  }

  document.querySelectorAll('[data-content]').forEach((element) => {
    const value = element.dataset.content.split('.').reduce((item, key) => item && item[key], content);
    if (typeof value !== 'string') return;
    if (element.dataset.contentAttribute) element.setAttribute(element.dataset.contentAttribute, value);
    else element.textContent = value;
  });

  const areaServed = content.seo?.areaServed || 'Jabodetabek';
  document.getElementById('about-service-area').textContent = areaServed;
  document.getElementById('about-utility-status').textContent = `Mitra pasokan telur untuk bisnis di ${areaServed}`;

  const message = 'Halo Tim Arkarsa Nusantara Group, saya ingin mengenal layanan pasokan telur untuk usaha saya. Mohon informasi harga, ketersediaan, dan cakupan pengiriman. Terima kasih.';
  const link = document.getElementById('about-whatsapp-link');
  link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  link.target = '_blank';

  const profileImage = document.getElementById('about-profile-image');
  const uploadedProfileImage = new Image();
  uploadedProfileImage.onload = () => { profileImage.src = uploadedProfileImage.src; };
  uploadedProfileImage.src = `/api/media/about-profile?v=${Date.now()}`;
}

loadAboutContact().catch((error) => {
  console.warn('Data kontak sales belum tersedia:', error);
});
