function getContentValue(content, path) {
  return path.split('.').reduce((value, key) => value && value[key], content);
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(value);
}

function applyContent(content, formattedPrice) {
  const updates = [...document.querySelectorAll('[data-content]')].map((element) => {
    const value = getContentValue(content, element.dataset.content);
    if (typeof value !== 'string') {
      throw new Error(`Konten website tidak valid: ${element.dataset.content}`);
    }
    return { element, value: value.replaceAll('{price}', formattedPrice) };
  });

  updates.forEach(({ element, value }) => {
    const attribute = element.dataset.contentAttribute;
    if (attribute) {
      element.setAttribute(attribute, value);
    } else {
      element.textContent = value;
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const heroPhoto = document.getElementById('home-hero-image');
  loadSiteImage(heroPhoto, 'home-hero').catch((error) => {
    console.warn('Gagal memuat gambar utama situs:', error);
  });

  const menuToggle = document.querySelector('.menu-toggle');
  const navigation = document.getElementById('primary-navigation');
  const menuLabel = menuToggle.querySelector('.sr-only');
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

  const gradeDialog = document.getElementById('grade-guide-dialog');
  const gradeDialogButton = document.querySelector('[aria-controls="grade-guide-dialog"]');
  gradeDialogButton.addEventListener('click', () => gradeDialog.showModal());
  gradeDialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    gradeDialog.close();
  });
  gradeDialog.addEventListener('click', (event) => {
    if (event.target === gradeDialog) gradeDialog.close();
  });

  const date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  document.getElementById('operations-date').textContent = date.toUpperCase();
  document.getElementById('price-update-date').textContent = 'KONFIRMASI HARGA HARI INI';

  try {
    const response = await fetch('/api/settings');
    if (!response.ok) {
      throw new Error(`API settings mengembalikan HTTP ${response.status}`);
    }

    const result = await response.json();
    const data = result.data;
    if (
      !result.success ||
      !data ||
      !Number.isSafeInteger(Number(data.price_per_kg)) ||
      Number(data.price_per_kg) <= 0 ||
      !Number.isSafeInteger(Number(data.price_per_crate)) ||
      Number(data.price_per_crate) <= 0 ||
      typeof data.is_stock_ready !== 'boolean' ||
      !data.content ||
      !/^\d{8,15}$/.test(data.content.contact && data.content.contact.whatsappNumber) ||
      !data.content.contact.whatsappMessages ||
      ['header', 'hero', 'quote', 'mobile'].some(
        (key) => typeof data.content.contact.whatsappMessages[key] !== 'string'
      )
    ) {
      throw new Error('Respons API settings tidak valid');
    }

    const content = data.content;
    const pricePerKg = Number(data.price_per_kg);
    const pricePerCrate = Number(data.price_per_crate);
    const formattedPrice = formatRupiah(pricePerKg);
    applyContent(content, formattedPrice);
    document.getElementById('price-kg').textContent = formattedPrice;
    document.getElementById('price-crate').textContent =
      `(${formatRupiah(pricePerCrate)} / ${content.hero.crateUnit})`;
    document.getElementById('advantage-price').textContent =
      `${formattedPrice}/${content.hero.priceUnit.replace(/^\s*\/\s*/, '')}`;
    document.getElementById('price-kg')
      .closest('.price-amount')
      .classList.add('is-settled');

    document.getElementById('utility-stock').textContent = data.is_stock_ready
      ? content.navigation.utilityStockReady
      : content.navigation.utilityStockCheck;

    const stockBadge = document.getElementById('stock-badge');
    const stockDot = stockBadge.querySelector('.pulse-dot, .pulse-dot-amber');
    const stockLabel = document.getElementById('stock-label');
    stockLabel.textContent = data.is_stock_ready
      ? content.stock.readyLabel
      : content.stock.unavailableLabel;
    if (stockDot) {
      stockDot.className = data.is_stock_ready ? 'pulse-dot' : 'pulse-dot-amber';
    }
    stockBadge.classList.toggle('stock-status-unavailable', !data.is_stock_ready);

    document.querySelectorAll('.wa-link').forEach((link) => {
      const messageTemplate = content.contact.whatsappMessages[link.dataset.waMessage];
      if (!messageTemplate) {
        throw new Error(`Template WhatsApp tidak ditemukan: ${link.dataset.waMessage}`);
      }
      const message = messageTemplate
        .replaceAll('{price}', formattedPrice)
        .replaceAll('{cratePrice}', formatRupiah(pricePerCrate));
      link.href = `https://wa.me/${content.contact.whatsappNumber}?text=${encodeURIComponent(message)}`;
    });

    const schemaElement = document.getElementById('business-schema');
    const businessSchema = JSON.parse(schemaElement.textContent);
    businessSchema.name = `${content.brand.name} ${content.brand.sub}`.trim();
    businessSchema.description = content.seo.businessDescription;
    businessSchema.areaServed = content.seo.areaServed;
    businessSchema.telephone = `+${content.contact.whatsappNumber}`;
    businessSchema.priceRange = `${formattedPrice}/${content.hero.priceUnit.replace(/^\s*\/\s*/, '')}`;
    businessSchema.address.addressLocality = content.seo.addressLocality;
    businessSchema.address.addressRegion = content.seo.addressRegion;
    businessSchema.address.addressCountry = content.seo.addressCountry;
    schemaElement.textContent = JSON.stringify(businessSchema);

    document.querySelectorAll('.brand-link img, .footer-inner img').forEach((logo) => {
      logo.alt = `${businessSchema.name} Logo`;
    });
  } catch (error) {
    const status = document.getElementById('stock-badge');
    status.classList.add('stock-status-unavailable');
    document.getElementById('stock-label').textContent = 'KONFIRMASI STOK KE TIM SALES';
    status.querySelector('.pulse-dot')?.classList.remove('pulse-dot');
    document.getElementById('price-kg').textContent = 'Hubungi sales';
    document.getElementById('price-crate').textContent = 'Harga dan ketersediaan dikonfirmasi sebelum pemesanan';
    document.getElementById('advantage-price').textContent = 'Hubungi sales';

    const fallbackNumber = readFallbackWhatsappNumber();
    if (fallbackNumber) {
      const fallbackMessage = encodeURIComponent(
        'Halo Tim Arkarsa Nusantara Group, saya ingin menanyakan pasokan telur untuk usaha saya. Mohon informasi harga, ketersediaan, dan jadwal pengiriman. Terima kasih.'
      );
      document.querySelectorAll('.wa-link').forEach((link) => {
        link.href = `https://wa.me/${fallbackNumber}?text=${fallbackMessage}`;
      });
    }
    console.warn('API tidak tersedia atau konten tidak valid; menampilkan informasi konfirmasi sales:', error);
  }
});

function readFallbackWhatsappNumber() {
  const schemaElement = document.getElementById('business-schema');
  if (!schemaElement) return '';
  try {
    const schema = JSON.parse(schemaElement.textContent);
    return typeof schema.telephone === 'string' ? schema.telephone.replace(/^\+/, '') : '';
  } catch (schemaError) {
    return '';
  }
}
