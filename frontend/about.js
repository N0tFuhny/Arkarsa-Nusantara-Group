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

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function loadAboutContact() {
  const response = await fetchWithTimeout('/api/settings', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json();
  const data = result.data;
  const content = data?.content;
  const number = content?.contact?.whatsappNumber;
  const pricePerKg = Number(data?.price_per_kg);
  const pricePerCrate = Number(data?.price_per_crate);
  if (
    !result.success ||
    !/^\d{8,15}$/.test(number) ||
    typeof data.is_stock_ready !== 'boolean' ||
    !Number.isSafeInteger(pricePerKg) ||
    pricePerKg < 0 ||
    !Number.isSafeInteger(pricePerCrate) ||
    pricePerCrate < 0
  ) {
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
  document.getElementById('about-utility-status').textContent = data.is_stock_ready
    ? (content.navigation?.utilityStockReady || `Pasokan tersedia. Tanyakan jadwal kirim ke ${areaServed}.`)
    : (content.navigation?.utilityStockCheck || `Tanyakan ketersediaan dan jadwal kirim ke ${areaServed}.`);

  const formatPrice = (value) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(value);
  const priceSummary = pricePerKg > 0 && pricePerCrate > 0
    ? `${formatPrice(pricePerKg)}/kg (${formatPrice(pricePerCrate)}/ikat 15 kg)`
    : 'dikonfirmasi tim sales';
  const message = `Halo Tim Arkarsa Nusantara Group, saya ingin menanyakan pasokan telur untuk usaha.\nHarga referensi: ${priceSummary}.\nMohon konfirmasi harga hari ini, ketersediaan, ongkir, dan jadwal kirim ke lokasi saya. Terima kasih.`;
  const link = document.getElementById('about-whatsapp-link');
  link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const profileImage = document.getElementById('about-profile-image');
  if (profileImage && typeof loadSiteImage === 'function') {
    loadSiteImage(profileImage, 'about-profile').catch((error) => {
      console.warn('Gagal memuat gambar profil:', error);
    });
  }
}

loadAboutContact().catch((error) => {
  console.warn('Data kontak live belum tersedia; mencoba konfigurasi publik:', error);
  loadFallbackAboutContact().catch((fallbackError) => {
    console.error('Kontak WhatsApp tidak dapat disiapkan:', fallbackError);
  });
});

async function loadFallbackAboutContact() {
  const response = await fetch('/site-content.json', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Konfigurasi kontak mengembalikan HTTP ${response.status}`);
  const result = await response.json();
  const content = result.defaults;
  const number = content?.contact?.whatsappNumber;
  if (!/^\d{8,15}$/.test(number)) throw new Error('Nomor WhatsApp fallback tidak valid');

  const message = content.contact.whatsappMessages?.header;
  if (typeof message !== 'string') throw new Error('Template kontak fallback tidak valid');
  document.getElementById('about-utility-status').textContent =
    content.navigation?.utilityStockCheck || 'Tanyakan ketersediaan dan jadwal kepada tim sales.';
  const link = document.getElementById('about-whatsapp-link');
  link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}